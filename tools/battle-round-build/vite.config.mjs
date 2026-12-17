import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, '../../adventure');

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@util/streaming': path.resolve(__dirname, 'src/host-shims.ts'),
      '@util/script': path.resolve(__dirname, 'src/host-shims.ts'),
    },
  },
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
    __VUE_OPTIONS_API__: false,
    __VUE_PROD_DEVTOOLS__: false,
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false,
  },
  build: {
    outDir,
    emptyOutDir: false,
    cssCodeSplit: false,
    minify: 'esbuild',
    lib: {
      entry: path.resolve(__dirname, 'src/web-entry.ts'),
      name: 'ISERIA_BATTLE',
      formats: ['iife'],
      fileName: () => 'js/battle-round.bundle.js',
    },
    rollupOptions: {
      output: {
        exports: 'named',
        assetFileNames: (assetInfo) => {
          if (assetInfo.name && assetInfo.name.endsWith('.css')) {
            return 'css/battle-round.css';
          }
          return 'assets/[name][extname]';
        },
      },
    },
  },
});
