@echo off
echo 🚀 CodeJam Deployment Script
echo ================================

echo Checking billing status...
gcloud billing accounts list

echo.
echo Checking project configuration...
gcloud config list

echo.
echo Deploying backend...
gcloud run deploy codejam-backend --source app/server --platform managed --region us-central1 --allow-unauthenticated

echo.
echo Deploying frontend...
gcloud run deploy codejam-frontend --source app --platform managed --region us-central1 --allow-unauthenticated

echo.
echo ✅ Deployment complete!
echo Backend: https://codejam-backend-409079713552.us-central1.run.app
echo Frontend: https://codejam-frontend-409079713552.us-central1.run.app

pause