@echo off
echo 🚀 CodeJam Backend Deployment to Render
echo ========================================

echo.
echo ✅ Frontend Status: DEPLOYED
echo 🌐 Frontend URL: https://app-nu-one-60.vercel.app
echo.

echo 📋 Backend Deployment Steps:
echo.

echo 1. Create GitHub Repository:
echo    - Go to: https://github.com/new
echo    - Repository name: codejam-backend
echo    - Make it PUBLIC
echo    - Don't initialize with README (we have code already)
echo.

echo 2. Push code to GitHub:
set /p GITHUB_USERNAME="Enter your GitHub username: "
echo.
echo Running Git commands...

git remote remove origin 2>nul
git remote add origin https://github.com/%GITHUB_USERNAME%/codejam-backend.git
git branch -M main
git push -u origin main

if %ERRORLEVEL% EQU 0 (
    echo ✅ Code pushed to GitHub successfully!
    echo.
    echo 3. Deploy to Render:
    echo    - Go to: https://render.com
    echo    - Sign up/Login with GitHub
    echo    - Click "New +" → "Web Service"
    echo    - Connect repository: %GITHUB_USERNAME%/codejam-backend
    echo    - Use these settings:
    echo      * Root Directory: app/server
    echo      * Build Command: npm install ^&^& npm run build
    echo      * Start Command: npm start
    echo      * Environment: Node
    echo.
    echo 4. Add PostgreSQL Database:
    echo    - In Render dashboard: "New +" → "PostgreSQL"
    echo    - Name: codejam-db
    echo    - Plan: Free
    echo.
    echo 5. Configure Environment Variables:
    echo    - Copy DATABASE_URL from PostgreSQL service
    echo    - Add all environment variables from render.yaml
    echo.
    echo 📖 Full instructions in: RENDER_DEPLOYMENT_INSTRUCTIONS.md
    echo.
    start https://render.com
) else (
    echo ❌ Failed to push to GitHub. Please check:
    echo    - Repository exists and is public
    echo    - GitHub username is correct
    echo    - You have push permissions
)

pause