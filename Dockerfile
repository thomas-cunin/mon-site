FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

# nginx sert les pages statiques ; Node ne fait tourner que la route /api/contact.
FROM nginx:alpine
RUN apk add --no-cache nodejs
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY docker-start.sh /docker-start.sh
EXPOSE 80
CMD ["/bin/sh", "/docker-start.sh"]
