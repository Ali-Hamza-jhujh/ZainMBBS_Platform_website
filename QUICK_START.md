# 🚀 Quick Start Guide



## Development Setup



### 1. Install Dependencies



```bash

git clone <repository-url>

cd medprep-pakistan

npm run install-all

npm install googleapis multer

```



### 2. Configure Environment



```bash

cp .env.example .env

```



Edit `.env`:

```env

DATABASE_URL=postgresql://postgres:password123@localhost:5432/medprep_pakistan

JWT_SECRET=your_secret_key_min_32_chars

EMAIL_USER=your-email@gmail.com

EMAIL_PASSWORD=your-app-password



# MBBS Google Drive service account

MBBS_GOOGLE_SERVICE_ACCOUNT_EMAIL=

MBBS_GOOGLE_PRIVATE_KEY=

MBBS_GOOGLE_DRIVE_FOLDER_ID=



# MDCAT Google Drive service account

MDCAT_GOOGLE_SERVICE_ACCOUNT_EMAIL=

MDCAT_GOOGLE_PRIVATE_KEY=

MDCAT_GOOGLE_DRIVE_FOLDER_ID=

```



**Google Drive setup:** Enable Drive API → create service account → share a Drive folder with the service account email → paste folder ID and credentials into `.env`. Use `\n` for newlines in the private key.



### 3. Initialize Database



```bash

npm run db:generate

npm run db:push

npm run db:seed

```



### 4. Start Development



```bash

npm run dev

```



**Access:**

- Frontend: http://localhost:3000

- Backend: http://localhost:5000



### 5. Default Admin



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



**Database connection:**

```bash

# Ensure PostgreSQL is running and DATABASE_URL is correct

```



**Google Drive upload fails:**

- Confirm the folder is shared with the service account email

- Check private key formatting (`\n` for line breaks in `.env`)

- Verify the correct `MBBS_*` or `MDCAT_*` vars for the upload category



**Port in Use:**

```bash

lsof -i :5000

kill -9 <PID>

```



---



## Support



Email: support@medprep.pk

