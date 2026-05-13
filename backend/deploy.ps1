# VitalWatch Backend — Railway Deployment Script
# Run this from: Smartwatch Health Monitoring App/backend/
# Prerequisites: npm install -g @railway/cli  &&  railway login

Write-Host "`n=== VitalWatch Railway Deployment ===" -ForegroundColor Cyan

# Step 1 — Link or init the Railway project
Write-Host "`n[1/4] Linking Railway project..." -ForegroundColor Yellow
railway init

# Step 2 — Push all env vars from .env file
Write-Host "`n[2/4] Pushing environment variables..." -ForegroundColor Yellow
$envFile = Join-Path $PSScriptRoot ".env"
Get-Content $envFile | Where-Object { $_ -match "^\s*[^#].*=.*" } | ForEach-Object {
    $key, $value = $_ -split "=", 2
    $key = $key.Trim()
    $value = $value.Trim()
    if ($key -and $value) {
        Write-Host "  Setting $key"
        railway variables set "$key=$value"
    }
}

# Override NODE_ENV and ALLOWED_ORIGINS for production
railway variables set "NODE_ENV=production"
railway variables set "ALLOWED_ORIGINS=*"

# Step 3 — Deploy
Write-Host "`n[3/4] Deploying to Railway (using Dockerfile)..." -ForegroundColor Yellow
railway up --detach

# Step 4 — Get the URL
Write-Host "`n[4/4] Fetching your deployment URL..." -ForegroundColor Yellow
railway domain

Write-Host "`n=== Deployment complete! ===" -ForegroundColor Green
Write-Host "Next: copy the URL above into android-companion/app/build.gradle.kts" -ForegroundColor Cyan
Write-Host "  buildConfigField(`"String`", `"BACKEND_BASE_URL`", `"`"`"https://YOUR-URL.up.railway.app`"`"`")" -ForegroundColor White
