> **Status note (2026-12-13):** This deployment document is a historical guide, not a verified statement of current hosting or readiness. The frontend URL previously listed for this project returned HTTP 200, but no backend URL or end-to-end workflow was verified. Review current source, provider configuration, environment variables, and all placeholders before following these steps.

# CodeJam GCP Deployment Guide

## Prerequisites

1. **Enable Billing**: 
   - Go to [Google Cloud Console Billing](https://console.cloud.google.com/billing)
   - Enable billing account `010BDB-5A1021-594719`
   - Add a valid payment method (credit card)

2. **Verify Project Setup**:
   ```bash
   gcloud config get-value project
   # Should show: codejam-yugal-2026
   ```

## Step 1: Enable Required APIs

Once billing is enabled, run:

```bash
gcloud services enable cloudbuild.googleapis.com run.googleapis.com sql-component.googleapis.com sqladmin.googleapis.com
```

## Step 2: Create Cloud SQL Database

```bash
# Create PostgreSQL instance
gcloud sql instances create codejam-db \
    --database-version=POSTGRES_15 \
    --tier=db-f1-micro \
    --region=us-central1 \
    --storage-type=SSD \
    --storage-size=10GB

# Create database
gcloud sql databases create codejam --instance=codejam-db

# Create user
gcloud sql users create codejam_user --instance=codejam-db --password=codejam_password
```

## Step 3: Deploy Application

```bash
# Deploy using Cloud Build
gcloud builds submit --config=cloudbuild.yaml
```

## Step 4: Get Service URLs

```bash
# Get backend URL
gcloud run services describe codejam-backend --region=us-central1 --format="value(status.url)"

# Get frontend URL
gcloud run services describe codejam-frontend --region=us-central1 --format="value(status.url)"
```

## Step 5: Update Environment Variables

1. Update `app/.env.production` with the actual backend URL
2. Update `app/server/.env.production` with the Cloud SQL connection string

## Alternative: Use Deployment Script

On Windows, simply run:
```bash
./deploy.bat
```

On Linux/Mac:
```bash
chmod +x deploy.sh
./deploy.sh
```

## Estimated Costs

- Cloud Run: ~$0-5/month (free tier covers most usage)
- Cloud SQL (db-f1-micro): ~$7-10/month
- Cloud Build: ~$0-2/month (free tier covers most builds)

**Total estimated cost: $7-17/month**

## Troubleshooting

1. **Billing Issues**: Ensure billing is enabled and payment method is valid
2. **Permission Issues**: Make sure you're authenticated with `yugalalmora@gmail.com`
3. **API Issues**: Ensure all required APIs are enabled
4. **Database Connection**: Update the DATABASE_URL in production environment

## Next Steps After Deployment

1. Set up custom domain (optional)
2. Configure SSL certificates (automatic with Cloud Run)
3. Set up monitoring and logging
4. Configure CI/CD pipeline for automatic deployments