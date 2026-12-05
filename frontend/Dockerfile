# ---------------------------------------
# Development stage
# ---------------------------------------
FROM node:18.11.0-alpine AS development
WORKDIR /frontend
ENV NODE_OPTIONS=--max_old_space_size=4096
# Cypress is only for local tests; skip its large browser download.
ENV CYPRESS_INSTALL_BINARY=0
COPY package*.json yarn.lock tsconfig.json \
    vite.config.ts tsconfig.node.json postcss.config.cjs\
    tailwind.config.cjs ./
RUN apk add --no-cache \
    chromium \
    && rm -rf /var/cache/apk/* /tmp/*
RUN yarn config set network-timeout 300000 && \
    yarn install --frozen-lockfile
# Bundle app source
COPY public/ ./public/
COPY src/ ./src/
# ---------------------------------------
# Build stage
# ---------------------------------------
FROM development AS build
RUN yarn run build
# ---------------------------------------
# Production stage
# ---------------------------------------
FROM nginx:1.23-alpine AS production
#copy static files to nginx
RUN rm -rf /usr/share/nginx/html/*
COPY --from=build /frontend/src/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
# /version.json names the commit this image was built from; Build images waits for it to go live.
ARG GIT_SHA=dev
RUN printf '{"build":"%s"}\n' "$(echo "$GIT_SHA" | cut -c1-12)" > /usr/share/nginx/html/version.json

ENTRYPOINT ["nginx", "-g", "daemon off;"]
