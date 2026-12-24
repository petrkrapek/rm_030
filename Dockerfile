FROM node:24-alpine AS ui
WORKDIR /ui
COPY web/package*.json ./
RUN --mount=type=secret,id=proxy_ca sh -ec 'if [ -f /run/secrets/proxy_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/proxy_ca; fi; npm ci --no-fund --no-audit'
COPY web/ .
RUN npm run build

FROM python:3.12-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 RM_DB=/data/rm.sqlite
COPY requirements.txt .
RUN --mount=type=secret,id=proxy_ca sh -ec 'if [ -f /run/secrets/proxy_ca ]; then export PIP_CERT=/run/secrets/proxy_ca; fi; pip install --no-cache-dir -r requirements.txt'
RUN useradd --uid 10001 --create-home rm && mkdir /data && chown rm:rm /data
COPY fonts/ fonts/
COPY app.py report.py wsgi.py schema.sql ./
COPY --from=ui /ui/dist web/dist
RUN chmod -R a+rX /app
USER rm
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:3000/',timeout=4)"
CMD ["gunicorn","--bind","0.0.0.0:3000","--workers","2","--timeout","90","wsgi:app"]
