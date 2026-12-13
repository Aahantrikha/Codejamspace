> **Status note (2026-12-13):** This deployment document is a historical guide, not a verified statement of current hosting or readiness. The frontend URL previously listed for this project returned HTTP 200, but no backend URL or end-to-end workflow was verified. Review current source, provider configuration, environment variables, and all placeholders before following these steps.

# 🚀 RENDER DEPLOYMENT (100% FREE)

## Step 1: Push to GitHub (if not done)
```bash
git add .
git commit -m "Ready for deployment"
git push origin main
```

## Step 2: Deploy Backend on Render
1. Go to: https://render.com
2. Sign up with GitHub
3. Click "New +" → "Web Service"
4. Connect your GitHub repo
5. Settings:
   - **Root Directory**: `app/server`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Environment**: Node.js

## Step 3: Deploy Frontend on Render
1. Click "New +" → "Static Site"
2. Connect same GitHub repo
3. Settings:
   - **Root Directory**: `app`
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`

## Step 4: Add Database
1. Click "New +" → "PostgreSQL"
2. Choose free tier
3. Copy connection string
4. Add to backend environment variables

## Environment Variables (Backend)
```
NODE_ENV=production
PORT=10000
DATABASE_URL=[from render postgresql]
JWT_SECRET=your-secret-key
```

## ✅ BENEFITS:
- 750 hours/month backend (enough for 24/7)
- Unlimited frontend deployments
- Free PostgreSQL database
- Auto-deploys on git push
- SSL certificates included
- Custom domains supported

## 💰 COST: $0/month