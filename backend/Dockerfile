FROM node:20-slim
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY prisma ./prisma
RUN npm run prisma:generate && npm prune --omit=dev
COPY src ./src
USER node
ENV HOST=0.0.0.0
EXPOSE 4000
CMD ["node", "src/server.js"]
