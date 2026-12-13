> **Status note (2026-12-13):** This deployment document is a historical guide, not a verified statement of current hosting or readiness. The frontend URL previously listed for this project returned HTTP 200, but no backend URL or end-to-end workflow was verified. Review current source, provider configuration, environment variables, and all placeholders before following these steps.

# 🚀 RENDER DEPLOYMENT INSTRUCTIONS

## ✅ FRONTEND ALREADY DEPLOYED
**Frontend URL**: https://app-nu-one-60.vercel.app

## 📋 BACKEND DEPLOYMENT STEPS

### Step 1: Create GitHub Repository
1. Go to https://github.com/new
2. Repository name: `codejam-backend`
3. Make it **Public**
4. Click "Create repository"

### Step 2: Push Code to GitHub
Run these commands in your terminal:

```bash
git remote add origin https://github.com/YOUR_USERNAME/codejam-backend.git
git branch -M main
git push -u origin main
```

### Step 3: Deploy to Render
1. Go to https://render.com
2. Sign up/Login with GitHub
3. Click "New +" → "Web Service"
4. Connect your `codejam-backend` repository
5. Configure:
   - **Name**: `codejam-backend`
   - **Root Directory**: `app/server`
   - **Environment**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Instance Type**: `Free`

### Step 4: Add PostgreSQL Database
1. In Render dashboard, click "New +" → "PostgreSQL"
2. **Name**: `codejam-db`
3. **Plan**: `Free`
4. Click "Create Database"
5. Copy the **External Database URL**

### Step 5: Configure Environment Variables
In your Render web service settings, add these environment variables:

```
NODE_ENV=production
PORT=10000
DATABASE_URL=[paste the PostgreSQL URL from step 4]
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-builderspace-2024
JWT_EXPIRES_IN=7d
GOOGLE_CLIENT_ID=your-google-client-id-here
GOOGLE_CLIENT_SECRET=your-google-client-secret-here
FRONTEND_URL=https://app-nu-one-60.vercel.app
```

### Step 6: Update Frontend API URL
1. Go to your Vercel dashboard: https://vercel.com/dashboard
2. Find your `app` project
3. Go to Settings → Environment Variables
4. Add:
   - **Name**: `VITE_API_URL`
   - **Value**: `https://YOUR_RENDER_SERVICE_NAME.onrender.com/api`
   - **Environment**: `Production`
5. Redeploy your frontend

## 🎯 EXPECTED URLS
- **Frontend**: https://app-nu-one-60.vercel.app
- **Backend**: https://YOUR_SERVICE_NAME.onrender.com
- **Database**: Render PostgreSQL (internal)

## 🔧 TROUBLESHOOTING
1. **Build fails**: Check that `app/server` has `package.json`
2. **Database connection fails**: Verify DATABASE_URL is correct
3. **CORS errors**: Ensure FRONTEND_URL matches your Vercel URL
4. **API not found**: Check that VITE_API_URL points to your Render service

## ✅ VERIFICATION
Once deployed, test:
1. Visit your frontend URL
2. Try to register/login
3. Create a startup or hackathon
4. Check that data persists

## 📞 NEED HELP?
If you encounter issues:
1. Check Render service logs
2. Verify all environment variables
3. Ensure database migrations ran successfully