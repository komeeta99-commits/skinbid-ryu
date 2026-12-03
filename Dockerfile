FROM node:22-bookworm-slim
WORKDIR /app
COPY --chown=node:node package.json server.mjs index.html beta.mjs beta.html beta-client.js collection-chart.js ./
COPY --chown=node:node public ./public
USER node
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "server.mjs"]
