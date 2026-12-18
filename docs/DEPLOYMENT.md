# Deployment

## Local

Use Node.js 24 and `npm ci`, then `npm run dev`. Only the server makes external requests. For a repeatable offline run set `$env:REFRESH_FORECAST='off'` in the terminal first. The shipped snapshots and model run without credentials.

## AWS

This checkout is prepared for CDK. No AWS environment was deployed. Confirm data redistribution rights and service terms before making any site public. Cloud resources incur charges.

1. Install AWS CLI v2, sign into an authorized profile with CDK deployment permissions and select the target region.
2. Run the following in PowerShell at the repository root. Use the profile name configured for that account.

```powershell
$env:AWS_PROFILE = 'cleanair'
$env:AWS_REGION = 'ap-south-1'
aws sso login --profile cleanair
aws sts get-caller-identity
npm ci
npm run build
npm test
npm run synth -w @cleanair/infra
npm run deploy
```

The script checks identity, builds, bootstraps the target if needed, deploys CleanAirStack and runs smoke against the resulting site. The script uses noninteractive deployment. Review the synthesized changes first. Outputs stay in ignored `infra/deploy-output.json`. To rerun validation use `npm run smoke -- https://your-cloudfront-domain`.

- Private S3 uses origin access control. Hashed assets are immutable. The entry page is revalidated. The static origin alone rewrites extensionless routes for direct shared links.
- API responses are uncached. API Gateway throttles requests. ARM64 Node.js 24 Lambdas use seven-day log retention.
- EventBridge refreshes every 30 minutes. Only the last successful revision is replaced. Cached forecasts and alerts expire after seven days. Plans expire after 90 days.
- Add `-c alertEmail=YOUR_ADDRESS` after `npm run deploy --` to configure a monthly USD 20 budget with notification at 80%. A notification is not a spending limit. Bedrock stays disabled unless a compatible regional model ID is supplied as `-c bedrockModelId=MODEL_ID`.
- The API is public if deployed. Keep labels non-sensitive. Review abuse controls, backup policy and data retention for a production launch. The current stack deletes the table and site on destruction.

To remove the stack after backing up any needed records, run `npx cdk destroy CleanAirStack` from `infra` and review its confirmation.
