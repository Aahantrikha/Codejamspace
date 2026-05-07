#!/bin/bash

# CodeJam GCP Deployment Script
# Make sure you have gcloud CLI installed and authenticated

set -e

echo "🚀 Starting CodeJam deployment to GCP..."

# Check if gcloud is installed
if ! command -v gcloud &> /dev/null; then
    echo "❌ gcloud CLI is not installed. Please install it first:"
    echo "https://cloud.google.com/sdk/docs/install"
    exit 1
fi

# Check if user is authenticated
if ! gcloud auth list --filter=status:ACTIVE --format="value(account)" | grep -q .; then
    echo "❌ Not authenticated with gcloud. Please run: gcloud auth login"
    exit 1
fi

# Get project ID
PROJECT_ID=$(gcloud config get-value project)
if [ -z "$PROJECT_ID" ]; then
    echo "❌ No project set. Please run: gcloud config set project YOUR_PROJECT_ID"
    exit 1
fi

echo "📋 Using project: $PROJECT_ID"

# Enable required APIs
echo "🔧 Enabling required APIs..."
gcloud services enable cloudbuild.googleapis.com
gcloud services enable run.googleapis.com
gcloud services enable sql-component.googleapis.com
gcloud services enable sqladmin.googleapis.com

# Create Cloud SQL instance if it doesn't exist
echo "🗄️ Setting up Cloud SQL PostgreSQL instance..."
if ! gcloud sql instances describe codejam-db --quiet 2>/dev/null; then
    echo "Creating Cloud SQL instance..."
    gcloud sql instances create codejam-db \
        --database-version=POSTGRES_15 \
        --tier=db-f1-micro \
        --region=us-central1 \
        --storage-type=SSD \
        --storage-size=10GB \
        --backup-start-time=03:00
    
    # Create database
    gcloud sql databases create codejam --instance=codejam-db
    
    # Create user
    gcloud sql users create codejam_user --instance=codejam-db --password=codejam_password
else
    echo "Cloud SQL instance already exists"
fi

# Build and deploy using Cloud Build
echo "🏗️ Building and deploying with Cloud Build..."
gcloud builds submit --config=cloudbuild.yaml

# Get service URLs
echo "🌐 Getting service URLs..."
BACKEND_URL=$(gcloud run services describe codejam-backend --region=us-central1 --format="value(status.url)")
FRONTEND_URL=$(gcloud run services describe codejam-frontend --region=us-central1 --format="value(status.url)")

echo "✅ Deployment completed!"
echo "🔗 Frontend URL: $FRONTEND_URL"
echo "🔗 Backend URL: $BACKEND_URL"

# Update frontend environment with backend URL
echo "📝 Don't forget to update your frontend environment variables with the backend URL:"
echo "VITE_API_URL=$BACKEND_URL"