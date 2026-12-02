// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://thomas-cunin.fr',
  integrations: [sitemap()],
  compressHTML: true,
  trailingSlash: 'never',
  build: { format: 'file' },
});
