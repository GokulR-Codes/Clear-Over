import { existsSync } from 'node:fs';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  Stack, Tags, Duration, RemovalPolicy, CfnOutput, type StackProps,
  aws_apigatewayv2 as apigw, aws_apigatewayv2_integrations as integrations, aws_budgets as budgets,
  aws_cloudfront as cf, aws_cloudfront_origins as origins, aws_dynamodb as dynamo,
  aws_events as events, aws_events_targets as targets, aws_iam as iam, aws_lambda as lambda,
  aws_lambda_nodejs as nodejs, aws_logs as logs, aws_s3 as s3, aws_s3_deployment as deploy,
} from 'aws-cdk-lib';
import type { Construct } from 'constructs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const destroy = RemovalPolicy.DESTROY;
const spaCode = `function handler(event) {
  var request = event.request;
  var uri = request.uri;
  if (uri !== '/api' && uri.indexOf('/api/') !== 0 && uri.split('/').pop().indexOf('.') === -1) {
    request.uri = '/index.html';
  }
  return request;
}`;

export class CleanAirStack extends Stack {
  constructor(scope: Construct, id: string, props: StackProps = {}) {
    super(scope, id, props);
    Tags.of(this).add('project', 'cleanair');

    const protectCtx = this.node.tryGetContext('protectData');
    const protectData = protectCtx === true || protectCtx === 'true';
    const dataPolicy = protectData ? RemovalPolicy.RETAIN : destroy;
    const table = new dynamo.Table(this, 'Data', {
      partitionKey: { name: 'PK', type: dynamo.AttributeType.STRING },
      sortKey: { name: 'SK', type: dynamo.AttributeType.STRING },
      timeToLiveAttribute: 'ttl', billingMode: dynamo.BillingMode.PAY_PER_REQUEST,
      pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: protectData }, removalPolicy: dataPolicy,
    });
    const makeFunction = (name: string, entry: string) => {
      const fn = new nodejs.NodejsFunction(this, name, {
        projectRoot: root, depsLockFilePath: join(root, 'package-lock.json'),
        entry: join(root, 'services/api/src', entry), handler: 'handler',
        architecture: lambda.Architecture.ARM_64, runtime: lambda.Runtime.NODEJS_24_X,
        memorySize: 256, timeout: Duration.seconds(10),
        environment: { TABLE_NAME: table.tableName },
        logGroup: new logs.LogGroup(this, name + 'Logs', {
          retention: logs.RetentionDays.ONE_WEEK, removalPolicy: destroy,
        }),
        bundling: { minify: true, sourceMap: false, target: 'node24', externalModules: ['@aws-sdk/*'] },
      });
      table.grantReadWriteData(fn);
      return fn;
    };
    const apiFn = makeFunction('Api', 'handler.ts');
    const parameter = this.node.tryGetContext('openAQParameter') as string | undefined;
    if (parameter) {
      if (!/^\/[a-zA-Z0-9_.\/-]+$/.test(parameter)) throw Error('Expected an SSM parameter path.');
      const asset = join(root, '.cache/lambda');
      const size = (path: string): number => statSync(path).isDirectory()
        ? readdirSync(path).reduce((n, f) => n + size(join(path, f)), 0) : statSync(path).size;
      if (!existsSync(join(asset, 'config/venues.json')) || size(asset) >= 262144000)
        throw Error('Build a valid inference bundle with python -m src.lambda.package');
      const config = JSON.parse(readFileSync(join(asset, 'config/city.yaml'), 'utf8'));
      const poll = new lambda.Function(this, 'IndiaPoll', {
        runtime: lambda.Runtime.PYTHON_3_12, architecture: lambda.Architecture.X86_64,
        handler: 'src.lambda.handler.handler', code: lambda.Code.fromAsset(asset),
        memorySize: 1536, timeout: Duration.minutes(10), reservedConcurrentExecutions: 1,
        environment: {
          TABLE_NAME: table.tableName, OPENAQ_PARAMETER: parameter,
          AIR_CACHE: '/tmp/india', OPENBLAS_NUM_THREADS: '1',
        },
      });
      table.grantReadWriteData(poll);
      poll.addToRolePolicy(new iam.PolicyStatement({
        actions: ['ssm:GetParameter'],
        resources: [this.formatArn({ service: 'ssm', resource: 'parameter' + parameter })],
      }));
      new events.Rule(this, 'IndiaSchedule', {
        schedule: events.Schedule.rate(Duration.minutes(config.poll_minutes)),
        targets: [new targets.LambdaFunction(poll, { retryAttempts: 0 })],
      });
    }
    const refreshFn = makeFunction('Refresh', 'refresh.ts');
    new events.Rule(this, 'RefreshSchedule', {
      schedule: events.Schedule.rate(Duration.minutes(30)), targets: [new targets.LambdaFunction(refreshFn)],
    });

    const rawModel = this.node.tryGetContext('bedrockModelId') as string | undefined;
    const model = typeof rawModel === 'string' && rawModel.trim() ? rawModel.trim() : undefined;
    if (model && !/^[A-Za-z0-9._:/-]+$/.test(model)) {
      throw new Error('Invalid bedrockModelId context parameter.');
    }
    if (model) {
      if (!/^[a-zA-Z0-9._:-]+$/.test(model)) throw new Error('Use a regional Bedrock foundation model ID.');
      apiFn.addEnvironment('BEDROCK_MODEL_ID', model);
      apiFn.addEnvironment('BEDROCK_REGION', this.region);
      // Converse uses the InvokeModel IAM action.
      apiFn.addToRolePolicy(new iam.PolicyStatement({
        actions: ['bedrock:InvokeModel'],
        resources: [this.formatArn({ service: 'bedrock', account: '', resource: 'foundation-model', resourceName: model })],
      }));
    }

    const http = new apigw.HttpApi(this, 'HttpApi', { createDefaultStage: false });
    const stage = new apigw.HttpStage(this, 'DefaultStage', {
      httpApi: http, stageName: '$default', autoDeploy: true,
      throttle: { rateLimit: 20, burstLimit: 40 },
    });
    http.addRoutes({
      path: '/api/{proxy+}', methods: [apigw.HttpMethod.ANY],
      integration: new integrations.HttpLambdaIntegration('ApiIntegration', apiFn, {
        payloadFormatVersion: apigw.PayloadFormatVersion.VERSION_2_0,
      }),
    });

    const bucket = new s3.Bucket(this, 'Site', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL, enforceSSL: true,
      autoDeleteObjects: !protectData, removalPolicy: dataPolicy,
    });
    const rewrite = new cf.Function(this, 'SpaRewrite', {
      runtime: cf.FunctionRuntime.JS_2_0, code: cf.FunctionCode.fromInline(spaCode),
    });
    const headers = new cf.ResponseHeadersPolicy(this, 'Headers', {
      securityHeadersBehavior: {
        strictTransportSecurity: { accessControlMaxAge: Duration.days(365), override: true },
        contentTypeOptions: { override: true },
        frameOptions: { frameOption: cf.HeadersFrameOption.DENY, override: true },
        referrerPolicy: { referrerPolicy: cf.HeadersReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN, override: true },
      },
      customHeadersBehavior: { customHeaders: [{
        header: 'Content-Security-Policy', override: true,
        value: "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; " +
          "script-src 'self'; connect-src 'self'; font-src 'self' data:; media-src 'self'; " +
          "object-src 'none'; form-action 'self'; base-uri 'self'; frame-ancestors 'none'",
      }] },
    });
    const distribution = new cf.Distribution(this, 'Distribution', {
      httpVersion: cf.HttpVersion.HTTP2_AND_3, priceClass: cf.PriceClass.PRICE_CLASS_100,
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(bucket),
        viewerProtocolPolicy: cf.ViewerProtocolPolicy.REDIRECT_TO_HTTPS, compress: true,
        responseHeadersPolicy: headers,
        cachePolicy: new cf.CachePolicy(this, 'StaticCache', {
          minTtl: Duration.seconds(0), defaultTtl: Duration.seconds(0), maxTtl: Duration.days(365),
          enableAcceptEncodingBrotli: true, enableAcceptEncodingGzip: true,
        }),
        functionAssociations: [{ eventType: cf.FunctionEventType.VIEWER_REQUEST, function: rewrite }],
      },
      additionalBehaviors: {
        '/api/*': {
          origin: new origins.HttpOrigin(http.apiId + '.execute-api.' + this.region + '.' + this.urlSuffix, {
            protocolPolicy: cf.OriginProtocolPolicy.HTTPS_ONLY,
          }),
          allowedMethods: cf.AllowedMethods.ALLOW_ALL, cachePolicy: cf.CachePolicy.CACHING_DISABLED,
          originRequestPolicy: cf.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
          viewerProtocolPolicy: cf.ViewerProtocolPolicy.HTTPS_ONLY, responseHeadersPolicy: headers, compress: true,
        },
      },
    });
    distribution.node.addDependency(stage);

    const dist = join(root, 'apps/web/dist');
    const hasWeb = existsSync(join(dist, 'index.html'));
    const assetsDir = join(dist, 'assets');
    const assets = hasWeb && existsSync(assetsDir) ? new deploy.BucketDeployment(this, 'Assets', {
      sources: [deploy.Source.asset(assetsDir)], destinationBucket: bucket, destinationKeyPrefix: 'assets',
      cacheControl: [deploy.CacheControl.fromString('public,max-age=31536000,immutable')], prune: false,
    }) : undefined;
    const pages = new deploy.BucketDeployment(this, 'Pages', {
      sources: [hasWeb ? deploy.Source.asset(dist, { exclude: ['assets', 'assets/**'] })
        : deploy.Source.data('index.html', '<h1>Clean Air Window — build the web app first</h1>')],
      destinationBucket: bucket, prune: false, cacheControl: [deploy.CacheControl.noCache()],
      distribution, distributionPaths: ['/index.html', '/'],
    });
    if (assets) pages.node.addDependency(assets);

    const rawEmail = this.node.tryGetContext('alertEmail') as string | undefined;
    const email = typeof rawEmail === 'string' && rawEmail.trim() ? rawEmail.trim() : undefined;
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('Invalid alertEmail context parameter; expected a valid email address.');
    }
    if (email) new budgets.CfnBudget(this, 'MonthlyCost', {
      budget: { budgetType: 'COST', timeUnit: 'MONTHLY', budgetLimit: { amount: 20, unit: 'USD' } },
      notificationsWithSubscribers: [{
        notification: { comparisonOperator: 'GREATER_THAN', notificationType: 'ACTUAL',
          threshold: 80, thresholdType: 'PERCENTAGE' },
        subscribers: [{ subscriptionType: 'EMAIL', address: email }],
      }],
    });
    new CfnOutput(this, 'SiteUrl', { value: 'https://' + distribution.distributionDomainName });
    new CfnOutput(this, 'ApiBaseUrl', { value: http.apiEndpoint + '/api/v1' });
    new CfnOutput(this, 'TableName', { value: table.tableName });
    new CfnOutput(this, 'Region', { value: this.region });
  }
}
