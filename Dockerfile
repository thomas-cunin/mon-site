FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

# Base de géolocalisation IP (DB-IP City Lite, CC BY 4.0), mise à jour à chaque déploiement.
# Si le téléchargement échoue, le site se construit quand même (la ville sera « non disponible »).
RUN mkdir -p /app/geo && for m in $(date +%Y-%m) $(date -d "$(date +%Y-%m-01) -1 month" +%Y-%m 2>/dev/null || true); do \
      wget -q -O - "https://download.db-ip.com/free/dbip-city-lite-$m.mmdb.gz" | gunzip > /app/geo/dbip-city-lite.mmdb && [ -s /app/geo/dbip-city-lite.mmdb ] && echo "DB-IP $m OK" && break; \
      rm -f /app/geo/dbip-city-lite.mmdb; \
    done; true

# nginx sert les pages statiques ; Node ne fait tourner que la route /api/contact.
FROM nginx:alpine
RUN apk add --no-cache nodejs
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/geo ./geo
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY docker-start.sh /docker-start.sh
EXPOSE 80
CMD ["/bin/sh", "/docker-start.sh"]
