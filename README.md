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

## Formulaire de contact

La route `src/pages/api/contact.ts` tourne côté serveur (adaptateur `@astrojs/node`) et envoie le message par l'API Brevo. Dans le conteneur, nginx sert les pages statiques et transmet `/api/contact` au serveur Node (voir `docker-start.sh`).

Variables d'environnement à définir dans Dokploy (jamais dans le dépôt) :

| Variable | Rôle |
|---|---|
| `BREVO_API_KEY` | Clé API Brevo (obligatoire) |
| `CONTACT_FROM` | Adresse d'expédition, sur un domaine authentifié dans Brevo (obligatoire) |
| `CONTACT_TO` | Destinataire (défaut : thomas.cunin@outlook.fr) |
| `CONTACT_FROM_NAME` | Nom d'expéditeur affiché (défaut : « Site thomas-cunin.fr ») |

Sans `BREVO_API_KEY` ni `CONTACT_FROM`, le formulaire répond « momentanément indisponible » et propose l'adresse e-mail. En `npm run dev`, le message est seulement affiché dans la console.

