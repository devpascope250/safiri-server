# filepath: f:\ecom\logistic_system\server\scripts\entrypoint.sh
#!/bin/sh
set -e

# Wait for DB and push schema
./scripts/init-db.sh

# Run migrations (optional, if you use migrate)
# npx prisma migrate deploy

# Start your app
npm start