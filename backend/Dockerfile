# ---------------------------------------
# Build
# ---------------------------------------
FROM python:3.9-bullseye AS build
ENV PYTHONUNBUFFERED 1
WORKDIR /lotus
# pip install optimization
RUN apt-get update && apt-get install -y netcat-openbsd
COPY pyproject.toml poetry.lock ./
# Poetry only writes out the locked package list; pip installs it.
# (Letting Poetry install into its own environment replaces the virtualenv
# it is using mid-install, which breaks sdist builds such as pycountry.)
RUN pip install --no-cache-dir --disable-pip-version-check "poetry==1.8.5" "poetry-plugin-export==1.8.0" \
  && poetry export -f requirements.txt --without-hashes --with dev -o /tmp/requirements.txt \
  && pip install --no-cache-dir --disable-pip-version-check -r /tmp/requirements.txt \
  && rm /tmp/requirements.txt
COPY ./lotus/ ./lotus/
COPY ./metering_billing/ ./metering_billing/
COPY ./api/ ./api/
COPY ./manage.py ./
# ---------------------------------------
# Development
# ---------------------------------------
FROM build AS development
COPY ./pytest.ini ./.coveragerc ./
COPY ./scripts/start_backend.dev.sh ./scripts/start_backend.dev.sh
RUN chmod +x ./scripts/start_backend.dev.sh
# ---------------------------------------
# Production
# ---------------------------------------
FROM build AS production
COPY ./scripts/start_backend.prod.sh ./scripts/start_backend.prod.sh
RUN chmod +x ./scripts/start_backend.prod.sh
