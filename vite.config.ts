/// <reference types="vitest/config" />
import { defineConfig, loadEnv, type Plugin } from 'vite';

/** Social previews need absolute image URLs: set VITE_SITE_URL (e.g. https://nominal.example) at build time. */
function siteUrl(url: string): Plugin {
  const base = url.replace(/\/+$/, '');
  return {
    name: 'nominal:site-url',
    transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', base),
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  // On Vercel, fall back to the project's production domain so previews work even without VITE_SITE_URL.
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const site = env.VITE_SITE_URL ?? (vercelHost ? `https://${vercelHost}` : '');
  return {
    plugins: [siteUrl(site)],
    test: {
      include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
      environment: 'node',
      coverage: {
        provider: 'v8',
        include: ['src/lib/**/*.ts', 'scripts/prepare-data/**/*.ts'],
        exclude: ['**/*.test.ts', 'scripts/prepare-data/main.ts', 'src/lib/types.ts'],
        thresholds: { lines: 80, functions: 80, statements: 80, branches: 80 },
      },
    },
  };
});
