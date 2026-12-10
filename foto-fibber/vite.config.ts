import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build`        -> dist/ for the web (GitHub Pages): the game + admin.html, the
//                           moderation site (photo review and reports)
// `npm run build:app`    -> dist-app/ for the store apps (Capacitor): the game only.
//                           Moderation never ships inside the app.
// `npm run build:single` -> dist-single/ one-file web preview (photos stay as files)
//                           (FF_PAGE=admin builds the review page the same way, next to it)
const adminSingle = process.env.FF_PAGE === 'admin';
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'single' ? [viteSingleFile()] : [],
  build: {
    outDir: mode === 'single' ? (adminSingle ? 'dist-single-admin' : 'dist-single') : mode === 'app' ? 'dist-app' : 'dist',
    assetsInlineLimit: mode === 'single' ? 100_000_000 : 4096,
    rollupOptions: mode === 'single' ? (adminSingle ? { input: resolve(__dirname, 'admin.html') } : {})
      : mode === 'app' ? { input: resolve(__dirname, 'index.html') } : {
      input: { main: resolve(__dirname, 'index.html'), admin: resolve(__dirname, 'admin.html') },
    },
  },
  server: { host: true },
}));
