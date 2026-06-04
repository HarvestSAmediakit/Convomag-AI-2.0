FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
# Setting environment to production avoids installing dev dependencies at runtime.
ENV NODE_ENV=production
RUN npm run build
USER node
EXPOSE 3000
CMD ["node", "dist/server.cjs"]
