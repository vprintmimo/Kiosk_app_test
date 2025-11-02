# Deployment Guide - VPrint Kiosk

Complete guide for deploying the VPrint Kiosk application to production.

## Pre-Deployment Checklist

- [ ] Firebase project configured and tested
- [ ] Environment variables set up
- [ ] Admin accounts created
- [ ] Test print jobs created and verified
- [ ] All features tested locally
- [ ] Printer connected and configured
- [ ] Camera permissions tested
- [ ] Domain name ready (if using custom domain)
- [ ] SSL certificate ready
- [ ] Kiosk hardware prepared

## Deployment Options

### Option 1: Vercel (Recommended for Cloud)

Vercel provides automatic deployments, edge functions, and excellent Next.js support.

#### Step 1: Install Vercel CLI
```bash
npm install -g vercel
```

#### Step 2: Login to Vercel
```bash
vercel login
```

#### Step 3: Deploy
```bash
# First deployment
vercel

# Production deployment
vercel --prod
```

#### Step 4: Configure Environment Variables

In Vercel Dashboard:
1. Go to Project Settings
2. Navigate to Environment Variables
3. Add all variables from `.env.local`:

```
NEXT_PUBLIC_FIREBASE_API_KEY
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
NEXT_PUBLIC_FIREBASE_PROJECT_ID
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
NEXT_PUBLIC_FIREBASE_APP_ID
NEXT_PUBLIC_KIOSK_ID
NEXT_PUBLIC_ADMIN_SECRET_SEQUENCE
NEXT_PUBLIC_IDLE_TIMEOUT
```

#### Step 5: Custom Domain (Optional)
1. Add domain in Vercel dashboard
2. Configure DNS records:
   - A record: Points to Vercel IP
   - CNAME: Points to cname.vercel-dns.com
3. Wait for SSL certificate generation

### Option 2: Self-Hosted (Local Network)

For kiosks that need to run on local network without cloud dependency.

#### Prerequisites
- Node.js 18+ installed
- Process manager (PM2 recommended)
- Nginx or Apache for reverse proxy
- SSL certificate (Let's Encrypt)

#### Step 1: Build Application
```bash
npm install
npm run build
```

#### Step 2: Install PM2
```bash
npm install -g pm2
```

#### Step 3: Create PM2 Config

Create `ecosystem.config.js`:
```javascript
module.exports = {
  apps: [{
    name: 'vprint-kiosk',
    script: 'node_modules/next/dist/bin/next',
    args: 'start -p 3000',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    }
  }]
};
```

#### Step 4: Start with PM2
```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

#### Step 5: Configure Nginx

Create `/etc/nginx/sites-available/kiosk`:
```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /path/to/certificate.crt;
    ssl_certificate_key /path/to/private.key;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable site:
```bash
sudo ln -s /etc/nginx/sites-available/kiosk /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### Option 3: Docker Deployment

#### Step 1: Create Dockerfile
```dockerfile
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED 1

RUN npm run build

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production
ENV NEXT_TELEMETRY_DISABLED 1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

CMD ["node", "server.js"]
```

#### Step 2: Create docker-compose.yml
```yaml
version: '3.8'

services:
  kiosk:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_FIREBASE_API_KEY=${NEXT_PUBLIC_FIREBASE_API_KEY}
      - NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=${NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN}
      - NEXT_PUBLIC_FIREBASE_PROJECT_ID=${NEXT_PUBLIC_FIREBASE_PROJECT_ID}
      - NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=${NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET}
      - NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=${NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID}
      - NEXT_PUBLIC_FIREBASE_APP_ID=${NEXT_PUBLIC_FIREBASE_APP_ID}
      - NEXT_PUBLIC_KIOSK_ID=${NEXT_PUBLIC_KIOSK_ID}
    restart: always
    env_file:
      - .env.local
```

#### Step 3: Deploy
```bash
docker-compose up -d
```

## Post-Deployment Configuration

### 1. SSL/HTTPS Setup

**Why HTTPS is Required:**
- Camera access requires secure context
- Firebase requires HTTPS for production
- Browser security features

**Let's Encrypt (Free SSL):**
```bash
sudo apt-get install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

### 2. Browser Configuration

Point kiosk browser to your deployed URL:
```
https://your-domain.com
```

### 3. Firebase Configuration Updates

If deploying to new domain, update Firebase:
1. Firebase Console > Authentication > Settings
2. Add domain to "Authorized domains"
3. Update CORS settings if needed

### 4. Test Deployment

Complete testing checklist:
- [ ] Homepage loads correctly
- [ ] Advertisement carousel displays
- [ ] Token input works
- [ ] QR scanner activates camera
- [ ] Test print job processes
- [ ] Admin panel accessible
- [ ] Printer status updates
- [ ] Error handling works
- [ ] Idle screen activates
- [ ] Mobile responsiveness (if needed)

## Performance Optimization

### 1. Enable Caching
Configure caching headers in `next.config.js`:
```javascript
module.exports = {
  async headers() {
    return [
      {
        source: '/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
};
```

### 2. Image Optimization
Ensure images are optimized:
- Use WebP format
- Compress images
- Set proper dimensions

### 3. Code Splitting
Next.js handles this automatically, but verify:
```bash
npm run build
# Check bundle sizes
```

## Monitoring Setup

### 1. Application Monitoring

**Sentry Integration:**
```bash
npm install @sentry/nextjs
npx @sentry/wizard -i nextjs
```

**Configure in `sentry.client.config.js`:**
```javascript
import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: "your-sentry-dsn",
  tracesSampleRate: 1.0,
});
```

### 2. Firebase Monitoring

Enable in Firebase Console:
- Performance Monitoring
- Crashlytics
- Analytics

### 3. Uptime Monitoring

Use services like:
- UptimeRobot
- Pingdom
- StatusCake

Configure alerts for downtime.

## Backup Strategy

### 1. Firestore Backup
```bash
# Install Firebase CLI
npm install -g firebase-tools

# Authenticate
firebase login

# Export Firestore
firebase firestore:export gs://your-bucket/backups/$(date +%Y%m%d)
```

### 2. Automated Backups

Create backup script:
```bash
#!/bin/bash
# backup.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups"

# Firestore
firebase firestore:export gs://your-bucket/backups/$DATE

# Storage
gsutil -m rsync -r gs://your-bucket/documents $BACKUP_DIR/documents/$DATE

# Configuration
cp .env.local $BACKUP_DIR/config/$DATE.env

echo "Backup completed: $DATE"
```

Schedule with cron:
```bash
0 2 * * * /path/to/backup.sh >> /var/log/kiosk-backup.log 2>&1
```

## Scaling Considerations

### Multiple Kiosks

For multiple kiosks:

1. **Unique Kiosk IDs**
   - Set different KIOSK_ID for each
   - Create corresponding documents in Firebase

2. **Load Balancing**
   - Use Firebase's auto-scaling
   - Consider CDN for static assets

3. **Centralized Management**
   - Admin dashboard for all kiosks
   - Centralized logging
   - Remote configuration updates

### High Traffic Handling

If expecting high traffic:
- Enable Firebase caching
- Use Vercel Edge Functions
- Implement request rate limiting

## Security Hardening

### 1. Environment Variables
Never commit `.env.local`:
```bash
# Verify .gitignore
cat .gitignore | grep .env
```

### 2. Firebase Security Rules
Review and tighten rules:
```javascript
// More restrictive rules for production
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /printJobs/{jobId} {
      allow read: if request.auth != null || 
                     resource.data.status == 'pending';
      allow write: if request.auth != null;
    }
  }
}
```

### 3. CSP Headers
Add Content Security Policy:
```javascript
// next.config.js
const securityHeaders = [
  {
    key: 'X-Frame-Options',
    value: 'DENY'
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff'
  }
];
```

## Troubleshooting Deployment

### Build Errors
```bash
# Clear cache and rebuild
rm -rf .next
rm -rf node_modules
npm install
npm run build
```

### Environment Variable Issues
```bash
# Verify variables are loaded
npm run build
# Check build output for errors
```

### Database Connection Issues
- Verify Firebase credentials
- Check network connectivity
- Review Firebase console for errors

## Rollback Procedure

### Vercel
```bash
# List deployments
vercel ls

# Rollback to previous
vercel rollback [deployment-url]
```

### Self-Hosted
```bash
# Using PM2
pm2 stop vprint-kiosk
git checkout previous-version
npm install
npm run build
pm2 restart vprint-kiosk
```

### Docker
```bash
docker-compose down
git checkout previous-version
docker-compose up -d --build
```

## Maintenance Windows

Schedule maintenance:
1. Low-traffic hours (e.g., 2 AM - 4 AM)
2. Update admin panel with notice
3. Perform updates
4. Test thoroughly
5. Monitor post-update

## Support & Documentation

Post-deployment documentation:
- Deployment date and version
- Server/hosting details
- Access credentials (secured)
- Emergency contact list
- Runbook for common issues

---

**Deployment Completed!** 

Monitor the system for 24-48 hours after deployment to ensure stability.

**Next Steps:**
1. Monitor logs
2. Gather user feedback
3. Plan regular updates
4. Document any issues

