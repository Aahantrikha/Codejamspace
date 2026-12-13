> **Status note (2026-12-13):** This deployment document is a historical guide, not a verified statement of current hosting or readiness. The frontend URL previously listed for this project returned HTTP 200, but no backend URL or end-to-end workflow was verified. Review current source, provider configuration, environment variables, and all placeholders before following these steps.

# 🚀 VERCEL + SUPABASE DEPLOYMENT (100% FREE)

## Step 1: Deploy Frontend to Vercel
```bash
# Install Vercel CLI
npm install -g vercel

# Deploy from app directory
cd app
vercel

# Follow prompts:
# - Link to existing project? No
# - Project name: codejam-frontend
# - Directory: ./
# - Override settings? No
```

## Step 2: Setup Supabase Database
1. Go to: https://supabase.com
2. Sign up with GitHub
3. Create new project: "codejam-db"
4. Go to Settings → Database
5. Copy connection string

## Step 3: Deploy Backend API to Vercel
```bash
# From server directory
cd ../server
vercel

# Follow prompts:
# - Link to existing project? No
# - Project name: codejam-backend
# - Directory: ./
```

## Step 4: Configure Environment Variables
In Vercel dashboard:
1. Go to project settings
2. Add environment variables:
```
NODE_ENV=production
DATABASE_URL=[supabase connection string]
JWT_SECRET=your-secret-key
```

## Step 5: Update Frontend API URL
Update `app/.env.production`:
```
VITE_API_URL=https://codejam-backend.vercel.app
```

## ✅ BENEFITS:
- Unlimited frontend deployments
- Serverless backend functions
- 500MB PostgreSQL database
- Global CDN
- Auto-scaling
- Zero config

## 💰 COST: $0/month