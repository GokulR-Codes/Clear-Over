import { App } from 'aws-cdk-lib';
import { CleanAirStack } from '../lib/cleanair-stack';

const app = new App();
new CleanAirStack(app, 'CleanAirStack', {
  env: { account: process.env.CDK_DEFAULT_ACCOUNT, region: process.env.CDK_DEFAULT_REGION || 'ap-south-1' },
});
