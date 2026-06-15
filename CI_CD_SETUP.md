# CI/CD Setup Guide

## Current Status

⚠️ **GitLab CI/CD is currently disabled** because GitLab requires account verification before running pipelines.

## Why Pipelines Are Not Running

GitLab shows this message:
> "Before you can run pipelines, we need to verify your account."

This is a GitLab security measure to prevent abuse of their CI/CD infrastructure.

## How to Enable CI/CD

### Option 1: Verify Your GitLab Account (Recommended)

1. **Go to GitLab Settings**
   - Click your avatar → Settings → Billing

2. **Add Payment Method**
   - Even for free tier, GitLab may require a credit card for verification
   - You won't be charged unless you exceed free tier limits

3. **Complete Verification**
   - Follow GitLab's verification process
   - This usually takes a few minutes

4. **Enable CI/CD**
   - Rename `.gitlab-ci.yml.disabled` to `.gitlab-ci.yml`
   - Push to trigger pipeline

### Option 2: Contact GitLab Support

If you can't add a payment method:

1. Go to https://about.gitlab.com/support/
2. Submit a ticket explaining you need account verification
3. Wait for GitLab support response (usually 1-2 business days)

### Option 3: Use Alternative CI/CD

If you prefer not to verify with GitLab:

- **GitHub Actions** (if you mirror to GitHub)
- **Jenkins** (self-hosted)
- **CircleCI** (cloud-based)
- **Travis CI** (cloud-based)

## Manual Deployment (No CI/CD Required)

You can deploy without CI/CD:

### Using Docker

```bash
# On your server
git clone <repository-url>
cd medprep-pakistan
cp .env.example .env
# Edit .env with your credentials
docker-compose up -d
```

### Using PM2

```bash
# On your server
git clone <repository-url>
cd medprep-pakistan
npm run install-all
cp .env.example .env
# Edit .env with your credentials
npm run build
NODE_ENV=production pm2 start server/index.js --name medprep
```

## Current CI/CD Configuration

The `.gitlab-ci.yml` file is configured with:

- **Test Stage**: Runs tests on every push
- **Build Stage**: Builds Docker image on main/develop branches
- **Deploy Stage**: Manual deployment to staging/production

Once your account is verified, the pipeline will automatically run on every push.

## Need Help?

If you have questions about CI/CD setup:

- Check [DEPLOYMENT.md](./DEPLOYMENT.md) for manual deployment
- Email: support@medprep.pk
- GitLab Docs: https://docs.gitlab.com/ee/ci/

---

**Note:** The application works perfectly fine without CI/CD. CI/CD is only for automated testing and deployment.