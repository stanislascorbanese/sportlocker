#!/bin/sh
set -e

# Railway (et la plupart des PaaS) exposent leur port via $PORT.
# Notre Zod env attend $API_PORT — on remap pour ne pas dupliquer la config.
if [ -n "$PORT" ]; then
  export API_PORT="$PORT"
fi

# Service de démonstration (docs/SIMULATEUR.md) : pas de base, donc pas de
# migrations. Le garde-fou de l'API refuse de démarrer si ce mode est posé sur
# un service relié à du réel ; ici on ne fait que sauter l'étape de migration.
if [ "$SIM_DEMO_SERVER" = "1" ] || [ "$SIM_DEMO_SERVER" = "true" ]; then
  echo "[entrypoint] SIM_DEMO_SERVER : migrations ignorées (aucune base)"
else
  echo "[entrypoint] running database migrations…"
  node ./scripts/migrate.mjs
fi

echo "[entrypoint] starting API on port ${API_PORT:-3000}…"
exec "$@"
