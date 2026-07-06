#!/bin/bash

# MongoDB Backup Script for MedPrep Pakistan
# Usage: ./scripts/backup-database.sh

set -e

# Configuration
BACKUP_DIR="/var/backups/medprep"
DATE=$(date +"%Y%m%d_%H%M%S")
BACKUP_NAME="medprep_backup_${DATE}"
RETENTION_DAYS=30

# MongoDB connection details
MONGO_HOST="${MONGO_HOST:-localhost}"
MONGO_PORT="${MONGO_PORT:-27017}"
MONGO_DB="${MONGO_DB:-medprep-pakistan}"
MONGO_USER="${MONGO_USER:-admin}"
MONGO_PASS="${MONGO_PASS}"

echo "🔄 Starting MongoDB backup..."

# Create backup directory if it doesn't exist
mkdir -p "${BACKUP_DIR}"

# Perform backup
if [ -n "$MONGO_PASS" ]; then
    mongodump \
        --host="${MONGO_HOST}" \
        --port="${MONGO_PORT}" \
        --db="${MONGO_DB}" \
        --username="${MONGO_USER}" \
        --password="${MONGO_PASS}" \
        --authenticationDatabase=admin \
        --out="${BACKUP_DIR}/${BACKUP_NAME}"
else
    mongodump \
        --host="${MONGO_HOST}" \
        --port="${MONGO_PORT}" \
        --db="${MONGO_DB}" \
        --out="${BACKUP_DIR}/${BACKUP_NAME}"
fi

echo "✅ Backup completed: ${BACKUP_DIR}/${BACKUP_NAME}"

# Compress backup
echo "🗜️  Compressing backup..."
tar -czf "${BACKUP_DIR}/${BACKUP_NAME}.tar.gz" -C "${BACKUP_DIR}" "${BACKUP_NAME}"
rm -rf "${BACKUP_DIR}/${BACKUP_NAME}"

echo "✅ Backup compressed: ${BACKUP_DIR}/${BACKUP_NAME}.tar.gz"

# Remove old backups
echo "🧹 Removing backups older than ${RETENTION_DAYS} days..."
find "${BACKUP_DIR}" -name "medprep_backup_*.tar.gz" -mtime +${RETENTION_DAYS} -delete

echo "✅ Backup process completed successfully!"

# Optional: Upload to cloud storage (uncomment and configure)
# aws s3 cp "${BACKUP_DIR}/${BACKUP_NAME}.tar.gz" "s3://your-bucket/backups/"
# gsutil cp "${BACKUP_DIR}/${BACKUP_NAME}.tar.gz" "gs://your-bucket/backups/"