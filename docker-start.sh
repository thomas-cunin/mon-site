#!/bin/sh
# Lance le serveur Astro (route /api/contact) en arrière-plan, relancé s'il s'arrête,
# puis nginx au premier plan.
(
  while true; do
    HOST=127.0.0.1 PORT=4321 node /app/dist/server/entry.mjs
    echo "[start] serveur Node arrêté, relance dans 2 s" >&2
    sleep 2
  done
) &
exec nginx -g 'daemon off;'
