# Image de l'application La Commande du Minax (Next.js en serveur autonome).
# Construite dans GitHub (pas sur le serveur) : voir docs/architecture/awards-2026.md, section 9.
#
#   docker build -t minax .                      → image de l'application (cible « application »)
#   docker build --target migrations -t minax-migrations .   → image qui applique les migrations

ARG NODE_IMAGE=node:26-trixie-slim

# 1. Dépendances, installées exactement comme dans package-lock.json
FROM ${NODE_IMAGE} AS dependances
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# 2. Construction du site
FROM ${NODE_IMAGE} AS construction
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=dependances /app/node_modules ./node_modules
COPY . .
# La version (le commit) : une page ouverte avant une mise en ligne se recharge d'elle-même à la navigation
# suivante au lieu de garder l'ancien style (Next.js, deploymentId). Vide dans les vérifications : rien ne change.
ARG NEXT_DEPLOYMENT_ID=""
# Le script « postbuild » range public/ et .next/static/ dans .next/standalone/.
RUN npm run build

# 3. Migrations de la base, puis import des fichiers d'édition (db/editions/) :
#    lancées à chaque mise en service, avec le rôle minax_migrations_<environnement>.
#    Garde les outils de développement (drizzle-kit), donc jamais exposée sur Internet.
FROM construction AS migrations
ENV NODE_ENV=production
USER node
CMD ["sh", "-c", "if [ -f db/migrations/meta/_journal.json ]; then npm run db:migrate; else echo 'Pas encore de migration.'; fi && npm run --if-present db:importer"]

# 4. Application : uniquement le serveur autonome, sans le code source ni les outils.
FROM ${NODE_IMAGE} AS application
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
# ffmpeg réduit les vidéos envoyées (720p, 60 s) ; paquet Debian, mis à jour avec l'image de base.
RUN apt-get update \
 && apt-get install -y --no-install-recommends ffmpeg \
 && rm -rf /var/lib/apt/lists/*
COPY --from=construction --chown=node:node /app/.next/standalone ./
# Dossier des photos : monté comme volume par deploy/compose.yml (variable DOSSIER_FICHIERS).
RUN mkdir -p /donnees/fichiers && chown node:node /donnees/fichiers
# L'application ne tourne jamais en administrateur.
USER node
EXPOSE 3000
CMD ["node", "server.js"]
