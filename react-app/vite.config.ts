import { execSync } from 'node:child_process';
import { existsSync, readFile, readFileSync } from 'node:fs';

import { Romcal } from 'romcal';
import { defineConfig, type Plugin, type PluginOption } from 'vite';
import react from '@vitejs/plugin-react';
import viteTsconfigPaths from 'vite-tsconfig-paths';
import eslint from 'vite-plugin-eslint';

const port = Number.parseInt(process.env.ROMCAL_APP_PORT ?? '3000', 10);

function getCommitHash() {
  try {
    const hash = execSync('git rev-parse --short HEAD').toString().trim();
    return /^[\da-f]{7}$/.test(hash) ? hash : 'unknown';
  } catch (/* eslint-disable-line @typescript-eslint/no-unused-vars */ error) {
    return 'unknown';
  }
}

// Each locale is already a standalone ES module. Serve it directly in development
// and copy it unchanged on build to avoid parsing every calendar with Rollup.
function calendarAssets(): Plugin {
  const unavailable: string[] = [];
  const urls: Record<string, string> = {};
  const files = new Map<string, URL>();
  Romcal.CALENDAR_VAR_NAMES.forEach((name, index) => {
    const pkg = Romcal.CALENDAR_PKG_NAMES[index];
    let directory: URL;
    try {
      directory = new URL('.', import.meta.resolve(pkg));
    } catch (error) {
      if (!(error instanceof Error && 'code' in error && error.code === 'ERR_MODULE_NOT_FOUND')) throw error;
      unavailable.push(pkg);
      return;
    }

    // The locale picker offers every locale for every listed calendar.
    const locales = Romcal.LOCALE_IDS.map((locale) => new URL(`${locale}.js`, directory));
    if (!locales.every((file) => existsSync(file))) {
      unavailable.push(pkg);
      return;
    }

    urls[name] = `calendars/${Romcal.getVersion()}/${name}/`;
    locales.forEach((file, i) => files.set(`${urls[name]}${Romcal.LOCALE_IDS[i]}.js`, file));
  });

  return {
    name: 'romcal-calendars',
    configResolved({ logger }) {
      if (!unavailable.length) return;
      const summary = unavailable.length > 5 ? `${unavailable.length} packages` : unavailable.join(', ');
      logger.warn(`Skipping missing or incomplete calendars: ${summary}`);
    },
    config() {
      return { define: { CALENDAR_URLS: JSON.stringify(urls) } };
    },
    configureServer({ config, middlewares }) {
      // Linked packages can live outside Vite's workspace. Only serve the exact files in the build.
      middlewares.use(config.base, (req, res, next) => {
        const file = files.get(req.url?.split('?')[0].slice(1) ?? '');
        if (!file || (req.method !== 'GET' && req.method !== 'HEAD')) return next();
        readFile(file, (error, contents) => {
          if (error) return next(error);
          res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
          res.end(contents);
        });
      });
    },
    generateBundle() {
      for (const [fileName, file] of files) {
        this.emitFile({ type: 'asset', fileName, source: readFileSync(file) });
      }
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    calendarAssets(),
    viteTsconfigPaths() as PluginOption,
    eslint({
      fix: true,
      lintOnStart: false,
      exclude: ['/virtual:/', '/node_modules/**'],
    }) as PluginOption,
  ],
  server: {
    port,
  },
  build: {
    outDir: 'build',
  },
  optimizeDeps: {
    force: true,
  },
  define: {
    COMMIT_HASH: JSON.stringify(getCommitHash()),
  },
});
