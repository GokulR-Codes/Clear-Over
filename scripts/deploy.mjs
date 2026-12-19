import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const infra = join(root, 'infra');
const read = (path) => readFileSync(join(root, path), 'utf8');
const aws = (...args) =>
  spawnSync('aws', [...args, '--no-cli-pager'], {
    cwd: root,
    encoding: 'utf8',
    windowsHide: true,
  });

function run(command, args, cwd = root) {
  const child = spawnSync(command, args, { cwd, stdio: 'inherit', windowsHide: true });
  if (child.error) throw child.error;
  if (child.status !== 0) throw new Error(command + ' exited with status ' + child.status);
}

function npm(...args) {
  if (process.env.npm_execpath) run(process.execPath, [process.env.npm_execpath, ...args]);
  else if (process.platform === 'win32') run('cmd.exe', ['/d', '/c', 'npm', ...args]);
  else run('npm', args);
}

function build() {
  npm('run', 'build');
  if (!existsSync(join(root, 'apps/web/dist/index.html')))
    throw new Error('Web build did not produce index.html.');
}

function deploy() {
  const identity = aws('sts', 'get-caller-identity', '--query', 'Account', '--output', 'text');
  const account = identity.stdout?.trim();
  if (identity.status !== 0 || !account || !/^\d{12}$/.test(account)) {
    process.stderr.write(
      [
        'AWS identity check failed. No resources were deployed.',
        '1. Install AWS CLI v2 with msiexec.exe /i https://awscli.amazonaws.com/AWSCLIV2.msi',
        '2. Choose an AWS account with permission to bootstrap and deploy CDK.',
        '3. Run aws configure sso --profile cleanair and choose ap-south-1 as the default region.',
        "4. In PowerShell, set $env:AWS_PROFILE = 'cleanair' and run aws sso login --profile cleanair",
        '5. Run aws sts get-caller-identity then npm run deploy. Keep credentials out of chat.',
      ].join('\n') + '\n',
    );
    process.exitCode = 1;
    return;
  }
  const region =
    process.env.CDK_DEFAULT_REGION ||
    process.env.AWS_REGION ||
    process.env.AWS_DEFAULT_REGION ||
    aws('configure', 'get', 'region').stdout?.trim() ||
    'ap-south-1';
  Object.assign(process.env, {
    CDK_DEFAULT_ACCOUNT: account,
    CDK_DEFAULT_REGION: region,
    AWS_REGION: region,
    AWS_DEFAULT_REGION: region,
  });
  const context = process.argv.slice(2);
  for (let i = 0; i < context.length; i += 2) {
    if (context[i] !== '-c' || !/^(bedrockModelId|alertEmail|protectData)=.+$/.test(context[i + 1] ?? '')) {
      throw new Error('Use npm run deploy -- -c bedrockModelId=MODEL_ID -c alertEmail=EMAIL -c protectData=true');
    }
  }
  build();
  const cdk = (...args) =>
    run(process.execPath, [join(root, 'node_modules/aws-cdk/bin/cdk'), ...args], infra);
  const toolkit = aws('cloudformation', 'describe-stacks', '--stack-name', 'CDKToolkit', '--region', region);
  if (toolkit.status !== 0) {
    if (!/ValidationError/.test(toolkit.stderr) || !/CDKToolkit.*does not exist/i.test(toolkit.stderr)) {
      throw new Error('Cannot inspect CDKToolkit. Check CloudFormation permissions and the target region.');
    }
    cdk('bootstrap', 'aws://' + account + '/' + region);
  }
  cdk(
    'deploy',
    'CleanAirStack',
    '--require-approval',
    'never',
    '--outputs-file',
    'deploy-output.json',
    ...context,
  );
  const site = JSON.parse(read('infra/deploy-output.json')).CleanAirStack?.SiteUrl;
  if (!site) throw new Error('Missing SiteUrl in infra/deploy-output.json.');
  process.stdout.write('Clean Air Window is deployed at ' + site + '\n');
  run(process.execPath, [join(root, 'scripts/smoke.mjs'), site]);
}

try {
  deploy();
} catch (error) {
  process.stderr.write('Deployment failed. ' + error.message + '\n');
  process.exitCode = 1;
}
