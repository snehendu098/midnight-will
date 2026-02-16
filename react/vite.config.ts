import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteCommonjs } from '@originjs/vite-plugin-commonjs';
import wasm from 'vite-plugin-wasm';
import topLevelAwait from 'vite-plugin-top-level-await';
import { nodePolyfills } from 'vite-plugin-node-polyfills';

export default defineConfig(({ mode }) => ({
  define: {
    'process.env.NODE_ENV': JSON.stringify(mode === 'production' ? 'production' : 'development'),
    'process.env': {},
    global: 'globalThis',
  },
  plugins: [
    nodePolyfills({
      include: ['buffer', 'process', 'stream', 'util', 'events', 'path', 'fs'],
      globals: {
        Buffer: true,
        process: true,
      },
    }),
    wasm(),
    react({
      babel: {
        plugins: [['babel-plugin-react-compiler']],
      },
    }),
    viteCommonjs(),
    topLevelAwait(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@will-contract': path.resolve(__dirname, '../will-contract/src'),
    },
    dedupe: [
      '@midnight-ntwrk/compact-runtime',
      '@midnight-ntwrk/ledger-v7',
      '@midnight-ntwrk/compact-js',
      '@midnight-ntwrk/midnight-js-contracts',
      '@midnight-ntwrk/midnight-js-types',
    ],
  },
  optimizeDeps: {
    esbuildOptions: {
      define: {
        global: 'globalThis',
      },
    },
    exclude: ['@midnight-ntwrk/onchain-runtime'],
  },
  build: {
    commonjsOptions: {
      transformMixedEsModules: true,
    },
    rollupOptions: {
      onwarn(warning, warn) {
        // Suppress unresolved import warnings for externalized Node modules
        if (warning.code === 'UNRESOLVED_IMPORT' && warning.exporter?.startsWith('vite-plugin-node-polyfills')) return;
        warn(warning);
      },
    },
  },
  server: {
    fs: {
      allow: ['..'],
    },
  },
}));
