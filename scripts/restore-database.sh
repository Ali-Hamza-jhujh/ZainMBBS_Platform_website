#!/bin/bash

# MongoDB Restore Script for MedPrep Pakistan
# Usage: ./scripts/restore-database.sh <backup_file.tar.gz>

set -e

if [ -z "$1" ]; then
    echo "❌ Error: Please provide backup file path"
    echo "Usage: ./scripts/restore-database.sh <backup_file.tar.gz>"
    exit 1
fi

BACKUP_FILE="$1"

if [ ! -f "$BACKUP_FILE" ]; then
    echo "❌ Error: Backup file not found: $BACKUP_FILE"
    exit 1
fi

# MongoDB connection details
MONGO_HOST="${MONGO_HOST:-localhost}"
MONGO_PORT="${MONGO_PORT:-27017}"
MONGO_DB="${MONGO_DB:-medprep-pakistan}"
MONGO_USER="${MONGO_USER:-admin}"
MONGO_PASS="${MONGO_PASS}"

echo "⚠️  WARNING: This will restore the database and overwrite existing data!"
read -p "Are you sure you want to continue? (yes/no): " CONFIRM

if [ "$CONFIRM" != "yes" ]; then
    echo "❌ Restore cancelled"
    exit 0
fi

echo "🔄 Starting database restore..."

# Extract backup
TEMP_DIR=$(mktemp -d)
tar -xzf "$BACKUP_FILE" -C "$TEMP_DIR"

BACKUP_DIR=$(find "$TEMP_DIR" -type d -name "medprep_backup_*" | head -n 1)

if [ -z "$BACKUP_DIR" ]; then
    echo "❌ Error: Invalid backup file structure"
    rm -rf "$TEMP_DIR"
    exit 1
fi

echo "📦 Backup extracted to: $BACKUP_DIR"

# Perform restore
if [ -n "$MONGO_PASS" ]; then
    mongorestore \
        --host="${MONGO_HOST}" \
        --port="${MONGO_PORT}" \
        --db="${MONGO_DB}" \
        --username="${MONGO_USER}" \
        --password="${MONGO_PASS}" \
        --authenticationDatabase=admin \
        --drop \
        "${BACKUP_DIR}/${MONGO_DB}"
else
    mongorestore \
        --host="${MONGO_HOST}" \
        --port="${MONGO_PORT}" \
        --db="${MONGO_DB}" \
        --drop \
        "${BACKUP_DIR}/${MONGO_DB}"
fi

echo "✅ Database restored successfully!"

# Cleanup
rm -rf "$TEMP_DIR"
echo "🧹 Temporary files cleaned up"

echo "✅ Restore process completed successfully!"