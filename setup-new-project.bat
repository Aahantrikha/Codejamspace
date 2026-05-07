@echo off
echo 🚀 Setting up NEW project without organization
echo ================================================

echo Current project: codejam-personal-2026
gcloud config get-value project

echo.
echo Step 1: Go to create new billing account (no organization)
echo https://console.cloud.google.com/billing/create
echo.
echo Step 2: After creating billing account, run:
echo gcloud billing accounts list
echo.
echo Step 3: Link billing to new project:
echo gcloud billing projects link codejam-personal-2026 --billing-account=[NEW_BILLING_ID]
echo.
echo Step 4: Enable APIs and deploy:
echo gcloud services enable cloudbuild.googleapis.com run.googleapis.com
echo.

pause