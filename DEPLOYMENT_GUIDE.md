# Deployment Guide - Assessment Analyzer

## Project Overview
- **Backend**: Express.js (Node.js)
- **Frontend**: React + Vite + TailwindCSS
- **Database**: PostgreSQL (Drizzle ORM)
- **Type**: Full-Stack Monorepo

---

## 🚀 Recommended Deployment Platforms

### **1. Railway (⭐ RECOMMENDED - Easiest)**
**Best for**: Quick deployment with minimal configuration
- **Pros**: Simple UI, free tier available, handles DB + Backend in one place, Git auto-deploy
- **Cost**: ~$5/month for small apps
- **Setup Time**: 10 minutes

**Steps**:
1. Push code to GitHub
2. Sign up at https://railway.app
3. Create new project → Connect GitHub repo
4. Add PostgreSQL from Railway marketplace
5. Set `DATABASE_URL` environment variable
6. Deploy from main/master branch automatically

---

### **2. Vercel (⭐ GREAT FOR FRONTEND)**
**Best for**: If you separate Frontend and Backend
- **Pros**: Optimized for Next.js/React, incredible performance, free tier
- **Cost**: Free for static, $20/month for serverless
- **Setup Time**: 5-10 minutes (Frontend only)

**Note**: Vercel is best for frontend. For full-stack, use a separate backend service.

**Vercel Frontend Setup**:
1. Build project: `npm run build`
2. Deploy dist/public to Vercel
3. Set backend API URL in environment variables

---

### **3. Fly.io (⭐ BEST FOR CONTAINERS)**
**Best for**: Docker-based deployment with global distribution
- **Pros**: Scales globally, good price, modern platform
- **Cost**: ~$5/month
- **Setup Time**: 15-20 minutes

---

### **4. Render (Simple Alternative)**
**Best for**: Straightforward Node.js hosting
- **Pros**: Free tier, simple deployment
- **Cost**: Free tier or ~$7/month
- **Setup Time**: 10 minutes

---

### **5. DigitalOcean / AWS (Enterprise)**
**Best for**: Full control, scaling to millions
- **Pros**: Industry standard, advanced features
- **Cost**: $4-50+/month depending on scale
- **Setup Time**: 30+ minutes

---

## 📋 Pre-Deployment Checklist

- [ ] Remove any hardcoded credentials from code
- [ ] Set up environment variables (DATABASE_URL, API keys, etc.)
- [ ] Test build locally: `npm run build`
- [ ] Ensure database migrations are in sync
- [ ] Add `.env.production` to `.gitignore` (never commit secrets)
- [ ] Test database connection from production environment

---

## 🛠️ Environment Variables Required

```env
# Database
DATABASE_URL=postgresql://user:password@host:5432/dbname

# Server
NODE_ENV=production
PORT=3000

# Optional: API Security
API_KEY=your_key_here
```

---

## 📦 Build & Deployment Commands

```bash
# Build the project
npm run build

# Output structure created:
# dist/index.cjs (server)
# dist/public/ (static frontend)

# Test production build locally
npm run start
```

---

## 🚢 STEP-BY-STEP: Deploy to Railway (Easiest)

### Step 1: Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/yourusername/Assessment-Analyzer.git
git push -u origin main
```

### Step 2: Setup Railway
1. Go to https://railway.app
2. Click "New Project" → "Deploy from GitHub"
3. Select your repository
4. Click "Deploy"

### Step 3: Add PostgreSQL Database
1. In Railway dashboard, click "Add Service"
2. Select "PostgreSQL"
3. It will auto-set `DATABASE_URL` environment variable

### Step 4: Configure Build Settings
Railway should auto-detect:
- **Start Command**: `npm run start`
- **Build Command**: `npm run build`

If needed, set manually:
```
Build Command: npm run build
Start Command: npm run start
```

### Step 5: Run Database Migrations
In Railway terminal:
```bash
npm run db:push
```

### Step 6: Deploy
- Push to main branch to auto-deploy
- Monitor in Railway dashboard

---

## 🐳 Deploy via Docker (Advanced)

If platform supports Docker, create `Dockerfile`:

```dockerfile
FROM node:20-alpine

WORKDIR /app

# Copy dependency files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Build the application
RUN npm run build

# Expose port
EXPOSE 3000

# Start application
CMD ["npm", "run", "start"]
```

Build and push to Docker Hub:
```bash
docker build -t your-username/assessment-analyzer .
docker push your-username/assessment-analyzer
```

---

## 🔒 Security Best Practices

1. **Never commit `.env` files**
   ```
   # Add to .gitignore
   .env
   .env.local
   .env.production.local
   ```

2. **Use environment variables for all secrets**
   - Database credentials
   - API keys
   - JWT secrets

3. **Enable HTTPS everywhere** (all platforms provide this)

4. **Set secure headers** (Express middleware):
   ```typescript
   import helmet from 'helmet';
   app.use(helmet());
   ```

5. **Rate limiting**:
   ```typescript
   import rateLimit from 'express-rate-limit';
   const limiter = rateLimit({
     windowMs: 15 * 60 * 1000,
     max: 100
   });
   app.use('/api/', limiter);
   ```

---

## 📊 Domain Setup

After deployment, point your domain:

1. **Nameserver approach** (easiest):
   - Go to your domain registrar
   - Point nameservers to your hosting platform

2. **CNAME approach**:
   - Create CNAME record pointing to hosting platform URL

Example for Railway:
- Platform gives you: `your-app.up.railway.app`
- Create CNAME: `example.com → your-app.up.railway.app`

---

## 🔄 Database Migration in Production

Before first deployment:
```bash
npm run db:push
```

For schema changes later:
1. Run locally: `npm run db:push`
2. Commit migration files
3. Pipeline auto-runs on deploy

---

## 📈 Monitoring & Logs

**Railway Dashboard**:
- View logs in real-time
- Monitor CPU/Memory usage
- Restart services

**Check logs**:
```bash
# If SSH access available
npm run dev
```

---

## 🆘 Troubleshooting

| Problem | Solution |
|---------|----------|
| Build fails | Check Node version (needs 18+), run `npm ci` locally |
| Database connection fails | Verify DATABASE_URL format, check PostgreSQL is running |
| Port issues | Ensure app uses process.env.PORT or defaults to 3000 |
| CORS errors | Add frontend URL to CORS config in Express |
| Static files not serving | Verify dist/public exists in build, check vite.config.ts |

---

## 📚 Additional Resources

- [Railway Docs](https://docs.railway.app/)
- [Fly.io Docs](https://fly.io/docs/)
- [Render Docs](https://render.com/docs)
- [Express.js Production Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)

---

## ✅ Quick Start Recommendation

**For immediate deployment (10 mins)**:
1. Push code to GitHub
2. Sign up to Railway
3. Connect GitHub repo
4. Add PostgreSQL
5. Deploy!

That's it! 🎉
