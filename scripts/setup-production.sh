#!/bin/bash

# Production Setup Script for MedPrep Pakistan
# This script sets up the production environment

set -e

echo "🚀 MedPrep Pakistan - Production Setup"
echo "======================================"

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
    echo "❌ Please run as root (use sudo)"
    exit 1
fi

# Update system
echo "📦 Updating system packages..."
apt-get update
apt-get upgrade -y

# Install Docker
if ! command -v docker &> /dev/null; then
    echo "🐳 Installing Docker..."
    curl -fsSL https://get.docker.com -o get-docker.sh
    sh get-docker.sh
    rm get-docker.sh
    systemctl enable docker
    systemctl start docker
else
    echo "✅ Docker already installed"
fi

# Install Docker Compose
if ! command -v docker-compose &> /dev/null; then
    echo "🐳 Installing Docker Compose..."
    curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    chmod +x /usr/local/bin/docker-compose
else
    echo "✅ Docker Compose already installed"
fi

# Install MongoDB tools
if ! command -v mongodump &> /dev/null; then
    echo "📊 Installing MongoDB tools..."
    wget -qO - https://www.mongodb.org/static/pgp/server-7.0.asc | apt-key add -
    echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu $(lsb_release -cs)/mongodb-org/7.0 multiverse" | tee /etc/apt/sources.list.d/mongodb-org-7.0.list
    apt-get update
    apt-get install -y mongodb-org-tools
else
    echo "✅ MongoDB tools already installed"
fi

# Create application directory
APP_DIR="/var/www/medprep"
echo "📁 Creating application directory: $APP_DIR"
mkdir -p $APP_DIR
cd $APP_DIR

# Create necessary directories
mkdir -p logs backups ssl

# Set up firewall
echo "🔥 Configuring firewall..."
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

# Set up log rotation
echo "📝 Setting up log rotation..."
cat > /etc/logrotate.d/medprep << EOF
$APP_DIR/logs/*.log {
    daily
    rotate 14
    compress
    delaycompress
    notifempty
    create 0640 root root
    sharedscripts
}
EOF

# Set up backup cron job
echo "⏰ Setting up automated backups..."
(crontab -l 2>/dev/null; echo "0 2 * * * $APP_DIR/scripts/backup-database.sh >> $APP_DIR/logs/backup.log 2>&1") | crontab -

# Create .env file template
if [ ! -f .env ]; then
    echo "📄 Creating .env file template..."
    cat > .env << EOF
# MongoDB Configuration
MONGO_USERNAME=admin
MONGO_PASSWORD=CHANGE_THIS_PASSWORD

# Application Configuration
JWT_SECRET=CHANGE_THIS_TO_RANDOM_32_CHAR_STRING
JWT_EXPIRE=7d

# Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
EMAIL_FROM=MedPrep Pakistan <noreply@medprep.pk>

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Application URLs
CLIENT_URL=https://medprep.pk

# Admin Credentials
ADMIN_EMAIL=admin@medprep.pk
ADMIN_PASSWORD=CHANGE_THIS_PASSWORD
ADMIN_NAME=Admin User
EOF
    echo "⚠️  IMPORTANT: Edit .env file with your actual credentials!"
fi

echo ""
echo "✅ Production setup completed!"
echo ""
echo "Next steps:"
echo "1. Edit $APP_DIR/.env with your actual credentials"
echo "2. Place SSL certificates in $APP_DIR/ssl/"
echo "3. Clone your repository to $APP_DIR"
echo "4. Run: docker-compose up -d"
echo ""
echo "Useful commands:"
echo "  - View logs: docker-compose logs -f"
echo "  - Restart: docker-compose restart"
echo "  - Stop: docker-compose down"
echo "  - Backup: ./scripts/backup-database.sh"
echo ""