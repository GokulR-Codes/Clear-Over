# @cleanair/core

Run `npm test -w @cleanair/core` from the repository root. Type check with `npm run build -w @cleanair/core`.

The engine multiplies concentration in µg/m³ by ventilation in litres per minute and by minutes, then divides by 1,000. Quick mode holds the start concentration fixed. Hourly mode interpolates between bins at one-minute midpoints. Rounding is half-up at the display boundary. Schedule optimization preserves activity minutes.

Legacy arithmetic fixtures live only under test and fixtures. Neither the production app nor the training pipeline imports those profiles.
