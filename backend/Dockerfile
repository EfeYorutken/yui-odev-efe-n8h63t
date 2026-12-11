FROM node:22-alpine
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY drizzle.config.ts ./
COPY src ./src
COPY tests ./tests

EXPOSE 3141

# Adjust this to match your start script in package.json (e.g. npm run dev, npx tsx src/index.ts, or build + node)
CMD ["npm", "run", "run"]
