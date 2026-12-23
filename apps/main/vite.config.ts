import { defineConfig } from 'vite'
import { resolve } from 'path'
import react from '@vitejs/plugin-react'
import svgr from 'vite-plugin-svgr'
import { vercel } from 'vite-plugin-vercel/vite'
import { sentryVitePlugin } from '@sentry/vite-plugin'
import { reactCompiler } from '../../react-compiler.config.mts'

const {
  API_PROXY_TARGET,
  ROUTER_API_PROXY_TARGET = API_PROXY_TARGET || 'http://localhost:3010',
  MERKL_API_PROXY_TARGET = 'http://localhost:3011',
  SENTRY_AUTH_TOKEN,
  SENTRY_ORG,
  SENTRY_PROJECT,
  GITHUB_SHA,
  SENTRY_APPLICATION_KEY = 'curve-frontend',
} = process.env
const isVercelDeployment = process.env.VERCEL === '1'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  // the local server starts on port 3000 by default, with hot module reload enabled and /api proxying
  server: {
    port: 3000,
    hmr: true,
    proxy: {
      '/api/router': { target: ROUTER_API_PROXY_TARGET, changeOrigin: true },
      '/api/merkl': { target: MERKL_API_PROXY_TARGET, changeOrigin: true },
    },
    ignored: ['**/node_modules/**', '**/.git/**', '**/dist/**', '**/.yarn/**'],
  },
  build: {
    sourcemap: true,
    rollupOptions: {
      onwarn: (warn, handler) =>
        (warn.code === 'MODULE_LEVEL_DIRECTIVE' && warn.message.includes('"use no memo"')) || // React Compiler consumes "use no memo" before bundling
        (warn.code === 'INVALID_ANNOTATION' && warn.id?.includes('/node_modules/ox/_esm/core/')) || // ignore `ox` /*#__PURE__*/ annotations
        (warn.code === 'EVAL' && warn.id?.endsWith('/apps/main/src/main.tsx')) // required eval()
          ? undefined
          : handler(warn),
    },
  },
  preview: { port: 3000 },
  cacheDir: resolve(__dirname, '../../.cache/vite/apps-main'),
  plugins: [
    react(),
    reactCompiler(),
    svgr(),
    ...(isVercelDeployment
      ? [
          vercel({
            entries: [
              { id: resolve(__dirname, '_api/router.ts'), route: '/api/router/**' },
              { id: resolve(__dirname, '_api/merkl.ts'), route: '/api/merkl/**' },
            ],
            rewrites: [
              { source: '/favicon', destination: '/favicon.ico' },
              { source: '/(.*)', destination: '/index.html', enforce: 'post' },
            ],
            redirects: [
              { source: '/security.txt', destination: '/.well-known/security.txt', statusCode: 308 },
              {
                source: '/bugbounty',
                destination: 'https://docs.curve.finance/user/security/bug-bounty',
                statusCode: 308,
              },
              {
                source: '/bug-bounty',
                destination: 'https://docs.curve.finance/user/security/bug-bounty',
                statusCode: 308,
              },
            ],
          }),
        ]
      : []),
    ...(SENTRY_PROJECT
      ? sentryVitePlugin({
          applicationKey: SENTRY_APPLICATION_KEY,
          authToken: SENTRY_AUTH_TOKEN,
          org: SENTRY_ORG,
          project: SENTRY_PROJECT,
          ...(GITHUB_SHA && { release: { name: GITHUB_SHA } }),
          sourcemaps: { assets: './dist/**' },
          telemetry: false,
        })
      : []),
  ],
  optimizeDeps: { include: ['styled-components', '@mui/material'] },
  resolve: {
    alias: [
      { find: '@', replacement: resolve(__dirname, './src') },
      { find: '@api-server', replacement: resolve(__dirname, '../../packages/api-server/src') },
      { find: '@merkl-api', replacement: resolve(__dirname, '../merkl-api/src') },
      { find: '@router-api', replacement: resolve(__dirname, '../router-api/src') },
      { find: '@legacy-ui', replacement: resolve(__dirname, '../../packages/legacy-ui/src/') },
      { find: '@evm-ui', replacement: resolve(__dirname, '../../packages/evm-ui/src') },
      { find: '@ui', replacement: resolve(__dirname, '../../packages/ui/src') },
      { find: '@external-rewards', replacement: resolve(__dirname, '../../packages/external-rewards/src/index.ts') },
      { find: '@curvefi/prices-api', replacement: resolve(__dirname, '../../packages/prices-api/src') },
      { find: '@primitives', replacement: resolve(__dirname, '../../packages/primitives/src') },
    ],
  },
  define: { 'process.env.NODE_ENV': JSON.stringify(command === 'serve' ? 'development' : 'production') },
  ...(isVercelDeployment && {
    builder: {
      // the vercel plugin requires us to build the frontend, it then copies the files in dist
      buildApp: async builder => void (await builder.build(builder.environments.client)),
    },
  }),
}))
