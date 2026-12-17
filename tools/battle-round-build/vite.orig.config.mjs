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
      '@util/script': path.resolve(__dirname, 'src-orig/util/script.ts'),
      '../../util/script': path.resolve(__dirname, 'src-orig/util/script.ts'),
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
      entry: path.resolve(__dirname, 'src-orig/orig-entry.ts'),
      name: 'ISERIA_ORIG_MODULES',
      formats: ['iife'],
      fileName: () => 'js/orig-modules.bundle.js',
    },
    rollupOptions: {
      output: {
        exports: 'named',
        assetFileNames: (assetInfo) => {
          if (assetInfo.name && assetInfo.name.endsWith('.css')) {
            return 'css/orig-modules.css';
          }
          return 'assets/[name][extname]';
        },
      },
    },
  },
});
