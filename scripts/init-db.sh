#!/bin/sh
set -e

echo "Waiting for database to be ready..."
until npx prisma db push; do
  sleep 2
done

echo "Database is ready!"