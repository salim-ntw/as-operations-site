# AS Operations — site vitrine + API contact (Dokploy)
FROM node:22-alpine
WORKDIR /app

# Dépendances de prod uniquement (sirv + nodemailer)
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Site statique + serveur
COPY server.js ./
COPY index.html lap3d.js ./
COPY hero-1080.mp4 hero-720.mp4 poster.jpg ./
COPY v-apps.mp4 v-apps.jpg v-erp.mp4 v-erp.jpg v-ia.mp4 v-ia.jpg v-pay.mp4 v-pay.jpg ./
COPY logo-as-mark.png logo-aso.png ./
COPY work-*.jpg ./
COPY brand ./brand

# Précompresse le HTML et le JS 3D : sirv sert ces .gz nativement (gzip: true)
RUN gzip -9 -k index.html lap3d.js

ENV NODE_ENV=production
USER node
EXPOSE 3000
CMD ["node", "server.js"]
