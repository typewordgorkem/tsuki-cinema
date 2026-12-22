FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force
COPY --chown=node:node server.mjs index.html LICENSE NOTICE ./
COPY web web/
COPY vendor vendor/
ARG TSUKI_BUILD=dev
ENV TSUKI_BUILD=$TSUKI_BUILD
ENV HOST=0.0.0.0 PORT=8374
USER node
EXPOSE 8374
CMD ["node","server.mjs"]
