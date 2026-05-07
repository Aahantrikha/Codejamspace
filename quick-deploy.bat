@echo off
echo 🚀 Quick Deployment Script
echo ================================

echo Step 1: Checking billing...
gcloud billing accounts list
echo.

echo Step 2: Enabling required APIs...
gcloud services enable cloudbuild.googleapis.com run.googleapis.com
echo.

echo Step 3: Deploying backend...
cd app/server
gcloud run deploy codejam-backend --source . --platform managed --region us-central1 --allow-unauthenticated --port 8080
cd ../..
echo.

echo Step 4: Deploying frontend...
cd app
gcloud run deploy codejam-frontend --source . --platform managed --region us-central1 --allow-unauthenticated --port 8080
cd ..
echo.

echo ✅ Deployment complete!
echo Backend: https://codejam-backend-409079713552.us-central1.run.app
echo Frontend: https://codejam-frontend-409079713552.us-central1.run.app

pause