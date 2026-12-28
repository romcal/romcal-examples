import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

import { defineConfig } from 'cypress';
import { getVitePrebuilder } from 'cypress-vite';
import { Romcal } from 'romcal';

const port = Number.parseInt(process.env.ROMCAL_APP_PORT ?? '3000', 10);
const { vitePrebuild, vitePreprocessor } = getVitePrebuilder({ configFile: false });

// Check the installed packages independently of Vite's output, including hoisted dependencies.
const resolve = createRequire(import.meta.url).resolve;
const installedPackages = Romcal.CALENDAR_PKG_NAMES.filter((pkg) => {
  const root = resolve.paths(pkg)?.find((dir) => existsSync(join(dir, pkg, 'package.json')));
  return root && Romcal.LOCALE_IDS.every((locale) => existsSync(join(root, pkg, 'esm', `${locale}.js`)));
});

export default defineConfig({
  reporter: 'junit',
  reporterOptions: {
    mochaFile: 'react-app-cypress-report.xml',
    toConsole: false,
  },
  e2e: {
    supportFile: false,
    baseUrl: `http://localhost:${port}`,
    setupNodeEvents(on, config) {
      on('before:run', (details) => vitePrebuild(details, config));
      on('file:preprocessor', vitePreprocessor);
    },
    env: {
      ROMCAL_APP_PORT: port,
      installedPackages,
      requireFullInstall: process.env.CI === 'true',
    },
  },
});
