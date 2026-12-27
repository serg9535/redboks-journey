import { defineConfig } from 'vite';
import { cp } from 'node:fs/promises';
import { relative, resolve } from 'node:path';
import optimizedAssets from './src/data/optimizedAssets.json' with { type: 'json' };

// Keep source PNGs for art tools; ship only the selected lossless copy of each image.
function copyGameAssets() {
  let source;
  let destination;
  const replaced = new Set(Object.keys(optimizedAssets).map(key => `assets/${key}.png`));
  return {
    name: 'copy-selected-game-assets', apply: 'build',
    configResolved(config) {
      source = config.publicDir;
      destination = resolve(config.root, config.build.outDir);
      if (relative(config.root, destination).startsWith('..') || destination === config.root) throw Error('Game build output must be a subdirectory of the project');
    },
    async closeBundle() {
      await cp(source, destination, { recursive: true, filter: path => !replaced.has(relative(source, path).replaceAll('\\', '/')) });
    },
  };
}

// base = '/' for local dev and Vercel/Netlify, '/<repo>/' when built for GitHub Pages
export default defineConfig({
  server: { watch: { ignored: ['**/raw/**'] } },
  plugins: [copyGameAssets()],
  build: { copyPublicDir: false },
  base: process.env.GITHUB_PAGES ? '/redboks-journey/' : '/',
});
