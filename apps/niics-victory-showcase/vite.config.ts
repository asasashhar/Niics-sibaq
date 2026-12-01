import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { zite } from 'zitejs/start/plugin/vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [
    zite({ cloudflare: false }),
    {
      name: 'fix-node-dev-ssr-externals',
      apply: 'serve',
      configResolved(config) {
        const noExternal = ['zitejs', /^@tanstack\//];
        config.ssr.noExternal = noExternal;
        const ssrEnv = config.environments?.ssr;
        if (ssrEnv?.resolve) {
          ssrEnv.resolve.noExternal = noExternal;
        }
      },
    },
    {
      name: 'stub-zitejs-server-only-in-client',
      enforce: 'pre',
      load(id) {
        if (this.environment?.config.consumer !== 'client') return undefined;
        const cleanId = id.split('?')[0].replace(/\\/g, '/');
        if (cleanId.endsWith('/zitejs/dist/esm/start/failures.js')) {
          return `
export const setFailedStatus = () => {};
export const withStatus = async (_isServerFn, fn) => fn();
`;
        }
        if (cleanId.endsWith('/zitejs/dist/esm/start/serve/scope.js')) {
          return `
export class NoAccessDecisionError extends Error {
  constructor(what) { super(String(what)); this.name = 'NoAccessDecisionError'; }
}
export const runInScope = (_scope, fn) => fn();
export const inScope = () => false;
export const requireRequest = () => { throw new NoAccessDecisionError('client'); };
export const runWithHost = (_host, fn) => fn();
export const runInsidePlatformCall = (fn) => fn();
export const insidePlatformCall = () => false;
export const getHost = () => undefined;
`;
        }
        return undefined;
      },
    },
  ],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    fs: {
      allow: [path.resolve(__dirname, '../..')],
    },
  },
  resolve: {
    alias: [
      {
        find: /^@project\/components\/(.*)$/,
        replacement: `${path.resolve(__dirname, '../../packages/components')}/$1`,
      },
      {
        find: /^zitejs\/upload$/,
        replacement: path.resolve(__dirname, 'src/lib/upload.ts'),
      },
    ],
  },
});

