@echo off
echo 🚀 CodeJam Deployment to Render
echo ================================

echo.
echo ✅ Frontend already deployed to: https://app-nu-one-60.vercel.app
echo.

echo 📋 Next steps for backend deployment:
echo.
echo 1. Create GitHub repository at: https://github.com/new
echo    - Name: codejam-backend
echo    - Make it Public
echo.
echo 2. Push code to GitHub:
echo    git remote add origin https://github.com/YOUR_USERNAME/codejam-backend.git
echo    git branch -M main
echo    git push -u origin main
echo.
echo 3. Deploy to Render:
echo    - Go to https://render.com
echo    - New Web Service from GitHub repo
echo    - Root Directory: app/server
echo    - Build: npm install ^&^& npm run build
echo    - Start: npm start
echo.
echo 4. Add PostgreSQL database in Render
echo.
echo 5. Configure environment variables (see RENDER_DEPLOYMENT_INSTRUCTIONS.md)
echo.

echo 📖 Full instructions: RENDER_DEPLOYMENT_INSTRUCTIONS.md
echo.

pause