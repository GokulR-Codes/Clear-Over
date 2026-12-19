import { runInNewContext } from 'node:vm';
import { App } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { expect, it } from 'vitest';
import { CleanAirStack } from '../lib/cleanair-stack';

it('provisions the two app handlers, storage, throttle, schedule and isolated SPA routing', () => {
  const app = new App();
  const stack = new CleanAirStack(app, 'CleanAirStack', {
    env: { account: '1'.repeat(12), region: 'ap-south-1' },
  });
  const template = Template.fromStack(stack);
  template.hasResourceProperties('AWS::DynamoDB::Table', {
    BillingMode: 'PAY_PER_REQUEST', TimeToLiveSpecification: { AttributeName: 'ttl', Enabled: true },
    KeySchema: [{ AttributeName: 'PK', KeyType: 'HASH' }, { AttributeName: 'SK', KeyType: 'RANGE' }],
  });
  // CDK also synthesizes providers for bucket cleanup and static asset uploads.
  template.resourcePropertiesCountIs('AWS::Lambda::Function', {
    Runtime: 'nodejs24.x', Architectures: ['arm64'], Timeout: 10, MemorySize: 256,
    Environment: { Variables: Match.objectLike({ TABLE_NAME: Match.anyValue() }) },
  }, 2);
  template.resourcePropertiesCountIs('AWS::Logs::LogGroup', { RetentionInDays: 7 }, 2);
  template.hasResourceProperties('AWS::ApiGatewayV2::Stage', {
    StageName: '$default', AutoDeploy: true,
    DefaultRouteSettings: { ThrottlingRateLimit: 20, ThrottlingBurstLimit: 40 },
  });
  template.hasResourceProperties('AWS::ApiGatewayV2::Route', { RouteKey: 'ANY /api/{proxy+}' });
  template.hasResourceProperties('AWS::Events::Rule', { ScheduleExpression: 'rate(30 minutes)' });
  template.resourceCountIs('AWS::CloudFront::OriginAccessControl', 1);
  template.hasResourceProperties('AWS::CloudFront::Distribution', {
    DistributionConfig: {
      CustomErrorResponses: Match.absent(),
      DefaultCacheBehavior: {
        ViewerProtocolPolicy: 'redirect-to-https',
        FunctionAssociations: [Match.objectLike({ EventType: 'viewer-request' })],
      },
      CacheBehaviors: [Match.objectLike({
        PathPattern: '/api/*', FunctionAssociations: Match.absent(), ViewerProtocolPolicy: 'https-only',
        CachePolicyId: '4135ea2d-6df8-44a3-9df3-4b5a84be39ad',
        OriginRequestPolicyId: 'b689b0a8-53d0-40ab-baf2-68738e2966ac',
      })],
    },
  });
  const functions = template.findResources('AWS::CloudFront::Function');
  expect(Object.keys(functions)).toHaveLength(1);
  const code = Object.values(functions)[0]!.Properties.FunctionCode;
  for (const [uri, expected] of Object.entries({
    '/': '/index.html', '/p/Ab3dEf9hJk': '/index.html', '/assets/app.js': '/assets/app.js',
    '/api/v1/nope': '/api/v1/nope',
  })) {
    expect(runInNewContext(code + '\nhandler({request:{uri:uri}}).uri', { uri })).toBe(expected);
  }
  template.resourceCountIs('AWS::Budgets::Budget', 0);
  template.hasResourceProperties('AWS::CloudFront::ResponseHeadersPolicy', {
    ResponseHeadersPolicyConfig: {
      CustomHeadersConfig: {
        Items: Match.arrayWith([
          Match.objectLike({
            Header: 'Content-Security-Policy',
            Override: true,
          }),
        ]),
      },
    },
  });
  expect(JSON.stringify(template.toJSON())).not.toContain('bedrock:InvokeModel');
  for (const name of ['SiteUrl','ApiBaseUrl','TableName','Region']) template.hasOutput(name, {});
}, 120000);

it('enables retention and PITR when protectData=true and validates alertEmail', () => {
  const app = new App({ context: { protectData: 'true', alertEmail: 'ops@example.com' } });
  const stack = new CleanAirStack(app, 'CleanAirProdStack', {
    env: { account: '1'.repeat(12), region: 'ap-south-1' },
  });
  const template = Template.fromStack(stack);
  template.hasResourceProperties('AWS::DynamoDB::Table', {
    PointInTimeRecoverySpecification: { PointInTimeRecoveryEnabled: true },
  });
  template.hasResource('AWS::DynamoDB::Table', {
    DeletionPolicy: 'Retain',
    UpdateReplacePolicy: 'Retain',
  });
  template.hasResource('AWS::S3::Bucket', {
    DeletionPolicy: 'Retain',
    UpdateReplacePolicy: 'Retain',
  });
  template.resourceCountIs('AWS::Budgets::Budget', 1);

  const badApp = new App({ context: { alertEmail: 'not-an-email' } });
  expect(() => new CleanAirStack(badApp, 'BadEmailStack', {
    env: { account: '1'.repeat(12), region: 'ap-south-1' },
  })).toThrow(/alertEmail/);
}, 120000);
