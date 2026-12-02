FROM node:24-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY prisma ./prisma
COPY prisma.config.ts ./
RUN DATABASE_URL="postgresql://fincore_user:build_placeholder@localhost:5432/fincore_db" npx prisma generate

COPY . .

EXPOSE 5000

CMD ["npm", "start"]
