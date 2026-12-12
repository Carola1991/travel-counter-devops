# Back end: minimal Node.js API with no npm dependencies.
FROM node:20-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY server.js ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/health >/dev/null || exit 1
CMD ["node", "server.js"]