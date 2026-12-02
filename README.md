# thomas-cunin.fr

Site portfolio de Thomas Cunin — Développeur web freelance fullstack à Strasbourg.

## Stack

- **[Astro](https://astro.build/)** — Framework statique, HTML-first
- **Archivo** (titres), **Instrument Serif** (accents), **Bricolage Grotesque** (texte) — Google Fonts
- Design « pop » : la page est dans `src/pages/index.astro`, son CSS et son JS dans `src/pop/`, les images dans `public/assets/`
- **SEO optimisé** — JSON-LD (Person, ProfessionalService, WebSite), Open Graph, sitemap XML, robots.txt, balises geo

## Commandes

```bash
npm install      # Installer les dépendances
npm run dev      # Serveur de développement (localhost:4321)
npm run build    # Build de production → dist/
npm run preview  # Prévisualiser le build
```

## Déploiement

Le build génère un dossier `dist/` statique, déployable sur Vercel, Netlify, Cloudflare Pages ou tout hébergement statique.
