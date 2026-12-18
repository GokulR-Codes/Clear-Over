import { rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Only derived outputs. Retain downloaded data, trained weights, plans and dependencies.
for (const path of ['apps/web/dist', 'infra/cdk.out', 'apps/web/node_modules/.vite', 'coverage']) {
  rmSync(fileURLToPath(new URL('../' + path, import.meta.url)), {
    recursive: true,
    force: true,
    maxRetries: 2,
  });
}
