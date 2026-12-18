import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { env: { STORE: 'memory', BEDROCK_MODEL_ID: '' }, silent: true, restoreMocks: true },
});
