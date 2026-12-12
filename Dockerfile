# Front end: static site served by nginx.
# Build:  docker build -t travel-counter-frontend .
FROM nginx:1.27-alpine

COPY nginx/default.conf /etc/nginx/conf.d/default.conf

# Runs at container start (nginx image executes scripts in /docker-entrypoint.d/):
# writes /usr/share/nginx/html/config.js from the environment variables.
COPY scripts/generate-config.sh /docker-entrypoint.d/40-generate-config.sh
RUN chmod +x /docker-entrypoint.d/40-generate-config.sh

# Only the files the site needs: the .env file is never copied (see also .dockerignore)
COPY index.html config.js /usr/share/nginx/html/
COPY assets/ /usr/share/nginx/html/assets/

EXPOSE 80

HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/healthz >/dev/null || exit 1