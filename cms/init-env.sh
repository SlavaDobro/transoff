#!/bin/sh
# Создаёт секреты админки на сервере: cms/.env (Strapi) и cms/db.env (PostgreSQL).
# Запускать один раз из корня репозитория: sh cms/init-env.sh
# Уже созданные файлы не трогает. В git эти файлы не попадают.
set -eu
cd "$(dirname "$0")"
rnd() { openssl rand -base64 32 | tr -d '/+=' | cut -c1-32; }

if [ -f .env ] || [ -f db.env ]; then
  echo "cms/.env или cms/db.env уже есть, ничего не меняю."
  exit 0
fi

DB_PASSWORD=$(rnd)
umask 077
cat > db.env <<EOF
POSTGRES_DB=strapi
POSTGRES_USER=strapi
POSTGRES_PASSWORD=$DB_PASSWORD
EOF
cat > .env <<EOF
APP_KEYS=$(rnd),$(rnd),$(rnd),$(rnd)
API_TOKEN_SALT=$(rnd)
ADMIN_JWT_SECRET=$(rnd)
JWT_SECRET=$(rnd)
TRANSFER_TOKEN_SALT=$(rnd)
ENCRYPTION_KEY=$(rnd)
DATABASE_CLIENT=postgres
DATABASE_HOST=cmsdb
DATABASE_PORT=5432
DATABASE_NAME=strapi
DATABASE_USERNAME=strapi
DATABASE_PASSWORD=$DB_PASSWORD
EOF
echo "Готово: созданы cms/.env и cms/db.env."
