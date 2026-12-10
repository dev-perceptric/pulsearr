# pulsearr.com on the OVH server: the files in site/ served by Caddy with the rules in Caddyfile, behind Traefik (which handles
# HTTPS). Built and published by .github/workflows/site-image.yml on every push to main.
FROM public.ecr.aws/docker/library/caddy:2.10-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY . /srv
RUN rm -f /srv/Caddyfile
EXPOSE 8080
# The commit this image is built from, at pulsearr.com/version.json, so a deploy can check it went live.
ARG GIT_COMMIT=""
RUN printf '{"commit":"%s"}\n' "$GIT_COMMIT" > /srv/version.json
