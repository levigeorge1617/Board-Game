import { defineConfig, type Plugin } from 'vite';
import { resolve } from 'node:path';
import { readFileSync, rmSync, copyFileSync, existsSync } from 'node:fs';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Which page goes where. The moderation page (admin.html) is never public once the game is live:
//
// `npm run build`        -> dist/        public website (GitHub Pages): the game.
//                                        In demo mode it also carries admin.html so the whole loop
//                                        can be tried; once Supabase is set in src/config.ts it doesn't.
// `npm run build:app`    -> dist-app/    store apps (Capacitor): the game only, always.
// `npm run build:admin`  -> dist-admin/  the private moderation site, deployed on its own,
//                                        behind an access gate (docs/COMMUNITY-PHOTOS.md).
// `npm run build:single` -> dist-single/ one-file web preview (demo; FF_PAGE=admin builds the
//                                        review page the same way, next to it)

/** Live = a Supabase project is configured, so real players and real moderation exist. */
const live = /supabaseUrl:\s*'[^']+'/.test(readFileSync(resolve(__dirname, 'src/config.ts'), 'utf8'));
const adminSingle = process.env.FF_PAGE === 'admin';

/** Tidy the output folder after a build: drop files that don't belong, optionally copy one. */
const tidy = (outDir: string, drop: string[], copy?: [string, string]): Plugin => ({
  name: 'ff-tidy',
  apply: 'build',
  closeBundle() {
    const at = (f: string) => resolve(__dirname, outDir, f);
    for (const f of drop) rmSync(at(f), { force: true });
    if (copy && existsSync(at(copy[0]))) copyFileSync(at(copy[0]), at(copy[1]));
  },
});

/** Changes on every build, so data files (the photo list) are never served stale. */
const define = { __BUILD_ID__: JSON.stringify(Date.now().toString(36)) };

export default defineConfig(({ mode }) => {
  const page = (f: string) => resolve(__dirname, f);
  if (mode === 'single') return {
    base: './', define,
    plugins: [viteSingleFile()],
    build: {
      outDir: adminSingle ? 'dist-single-admin' : 'dist-single',
      assetsInlineLimit: 100_000_000,
      rollupOptions: adminSingle ? { input: page('admin.html') } : {},
    },
  };
  if (mode === 'admin') return {
    base: './', define,
    // The moderation site: admin.html (also as index.html, so the bare address opens it) and the
    // photo manifest it needs to show reported pack photos. Not the game or its offline worker.
    plugins: [tidy('dist-admin', ['sw.js', 'manifest.webmanifest'], ['admin.html', 'index.html'])],
    build: { outDir: 'dist-admin', rollupOptions: { input: page('admin.html') } },
  };
  const app = mode === 'app';
  const withAdmin = !app && !live;
  return {
    base: './', define,
    plugins: withAdmin ? [] : [tidy(app ? 'dist-app' : 'dist', ['admin.webmanifest'])],
    build: {
      outDir: app ? 'dist-app' : 'dist',
      rollupOptions: { input: withAdmin ? { main: page('index.html'), admin: page('admin.html') } : { main: page('index.html') } },
    },
    server: { host: true },
  };
});
