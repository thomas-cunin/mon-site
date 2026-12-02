// @ts-check
import { defineConfig, passthroughImageService } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import node from '@astrojs/node';

// https://astro.build/config
export default defineConfig({
  site: 'https://thomas-cunin.fr',
  integrations: [sitemap()],
  // Les pages restent générées en HTML statique ; seule /api/contact tourne côté serveur.
  adapter: node({ mode: 'standalone' }),
  // L'origine est vérifiée dans /api/contact (derrière nginx + Traefik, le contrôle intégré voit http au lieu de https).
  security: { checkOrigin: false },
  // Pas de traitement d'images par Astro (les images sont déjà optimisées dans public/).
  image: { service: passthroughImageService() },
  compressHTML: true,
  trailingSlash: 'never',
  build: { format: 'file' },
});
