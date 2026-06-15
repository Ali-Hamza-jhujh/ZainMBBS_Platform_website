# MedPrep Pakistan - Deployment Guide

## Prerequisites

- Node.js 16+ and npm
- MongoDB database (local or cloud like MongoDB Atlas)
- Cloudinary account for file storage
- Gmail account with App Password for email service

## Environment Setup

### Backend (.env)

Create a `.env` file in the root directory:

```env
# Server Configuration
PORT=5000
NODE_ENV=production

# Database
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/medprep-pakistan

# JWT Secret (generate a strong random string)
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRE=7d

# Email Configuration (Gmail SMTP)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-specific-password
EMAIL_FROM=MedPrep Pakistan <noreply@medprep.pk>

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Frontend URL
CLIENT_URL=https://your-frontend-domain.com

# Admin Credentials
ADMIN_EMAIL=admin@medprep.pk
ADMIN_PASSWORD=Admin@123456
```

### Frontend (client/.env)

Create a `.env` file in the `client` directory:

```env
REACT_APP_API_URL=https://your-backend-domain.com/api
```

## Installation

### 1. Install Dependencies

```bash
# Install backend dependencies
npm install

# Install frontend dependencies
cd client
npm install
cd ..
```

### 2. Build Frontend

```bash
cd client
npm run build
cd ..
```

## Running the Application

### Development Mode

```bash
# Run both frontend and backend concurrently
npm run dev

# Or run separately:
# Backend only
npm run server

# Frontend only (in client directory)
cd client && npm start
```

### Production Mode

```bash
# Start the server (serves both API and built frontend)
node server/index.js
```

## Deployment Options

### Option 1: Deploy to Heroku

1. **Install Heroku CLI**
   ```bash
   npm install -g heroku
   ```

2. **Login to Heroku**
   ```bash
   heroku login
   ```

3. **Create Heroku App**
   ```bash
   heroku create medprep-pakistan
   ```

4. **Set Environment Variables**
   ```bash
   heroku config:set MONGODB_URI=your_mongodb_uri
   heroku config:set JWT_SECRET=your_jwt_secret
   heroku config:set CLOUDINARY_CLOUD_NAME=your_cloud_name
   # ... set all other environment variables
   ```

5. **Deploy**
   ```bash
   git push heroku main
   ```

### Option 2: Deploy to Vercel (Frontend) + Railway (Backend)

**Frontend (Vercel):**

1. Install Vercel CLI: `npm i -g vercel`
2. Navigate to client directory: `cd client`
3. Run: `vercel`
4. Set environment variable: `REACT_APP_API_URL`

**Backend (Railway):**

1. Go to [railway.app](https://railway.app)
2. Create new project from GitHub
3. Add all environment variables
4. Deploy

### Option 3: VPS (DigitalOcean, AWS, etc.)

1. **Setup Server**
   ```bash
   # Update system
   sudo apt update && sudo apt upgrade -y
   
   # Install Node.js
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs
   
   # Install PM2
   sudo npm install -g pm2
   ```

2. **Clone Repository**
   ```bash
   git clone <your-repo-url>
   cd medprep-pakistan
   ```

3. **Install Dependencies**
   ```bash
   npm run install-all
   ```

4. **Build Frontend**
   ```bash
   cd client && npm run build && cd ..
   ```

5. **Start with PM2**
   ```bash
   pm2 start server/index.js --name medprep
   pm2 save
   pm2 startup
   ```

6. **Setup Nginx (Optional)**
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;
       
       location / {
           proxy_pass http://localhost:5000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

## Post-Deployment Checklist

- [ ] Verify MongoDB connection
- [ ] Test admin login with credentials from .env
- [ ] Test student registration and email verification
- [ ] Upload a test note (verify Cloudinary integration)
- [ ] Create a test quiz
- [ ] Verify email notifications are working
- [ ] Test quiz submission and results
- [ ] Check leaderboard functionality
- [ ] Submit a test survey
- [ ] Verify CRON job is running (check server logs)

## Monitoring

### Check Application Logs

```bash
# If using PM2
pm2 logs medprep

# If running directly
tail -f logs/app.log
```

### Database Backup

```bash
# MongoDB backup
mongodump --uri="your_mongodb_uri" --out=/backup/medprep-$(date +%Y%m%d)
```

## Troubleshooting

### Email Not Sending

1. Verify Gmail App Password is correct
2. Check if "Less secure app access" is enabled (if not using App Password)
3. Review email service logs in server console

### File Upload Failing

1. Verify Cloudinary credentials
2. Check file size limits (max 50MB)
3. Ensure `uploads/` directory exists and has write permissions

### CRON Job Not Running

1. Check server timezone settings
2. Verify CRON expression in `server/jobs/quizReminderCron.js`
3. Check server logs for CRON execution messages

## Security Recommendations

1. **Use strong JWT secret** (at least 32 characters)
2. **Enable HTTPS** in production
3. **Set secure CORS origins** (don't use `*`)
4. **Regular security updates**: `npm audit fix`
5. **Rate limiting**: Already implemented for API routes
6. **Database backups**: Schedule regular automated backups
7. **Environment variables**: Never commit `.env` files

## Support

For issues or questions, contact: support@medprep.pk
