# 🚀 Quick Start Guide

## Development Setup

### 1. Install Dependencies

```bash
git clone <repository-url>
cd medprep-pakistan
npm run install-all
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env`:
```env
MONGODB_URI=mongodb://localhost:27017/medprep-pakistan
JWT_SECRET=your_secret_key_min_32_chars
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

### 3. Start Development

```bash
npm run dev
```

**Access:**
- Frontend: http://localhost:3000
- Backend: http://localhost:5000

### 4. Default Admin

```
Email: admin@medprep.pk
Password: Admin@123456
```

---

## Production Deployment

### Docker (Recommended)

```bash
docker-compose up -d
```

### Manual

```bash
npm run build
NODE_ENV=production node server/index.js
```

---

## Common Issues

**MongoDB Connection:**
```bash
sudo systemctl start mongod
```

**Port in Use:**
```bash
lsof -i :5000
kill -9 <PID>
```

---

## Support

Email: support@medprep.pk