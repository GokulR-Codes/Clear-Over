# Clean Air Window

A cricket captain can compare practice times while keeping the same training minutes. Clear Over combines a real Bengaluru monitoring archive with regional forecasts, activity-specific breathing assumptions and a deterministic scheduling engine.

On 8 November 2026 the Silk Board station recorded a substantial rise during a two-hour practice window. The quick estimate at St. John's Grounds is 260.0 µg. Following the hourly curve raises that estimate to 589.3 µg. This is one recorded example. Of 251 complete station-days screened, 39 passed the rise criteria.

The React dashboard runs calculations locally. The API uses the same engine to verify plans and store shareable snapshots. A separate historical check compares LightGBM quantiles with held-out observations. The model improved average error over persistence but missed some large peaks. The planner uses CAMS for forward estimates.

The AWS CDK stack defines CloudFront, private S3 hosting, API Gateway, Lambda, DynamoDB and an EventBridge refresh schedule. Bedrock rewriting and budget alerts are optional. Local verification does not establish a live deployment.

The three monitors supply geographic proxies. The breathing rates are illustrative. No medical recommendation or exposure guarantee is made.
