@echo off
REM Assessment Analyzer - Quick Deployment Script (Windows)
REM This script helps you prepare and deploy to various platforms

echo.
echo 🚀 Assessment Analyzer - Deployment Helper
echo ==========================================
echo.

REM Check for Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed
    exit /b 1
)

REM Check for npm
where npm >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ npm is not installed
    exit /b 1
)

echo ✓ Node.js and npm are installed
echo.

echo 🔨 Building project...
call npm run build
if %errorlevel% neq 0 (
    echo ❌ Build failed
    exit /b 1
)
echo ✓ Build complete
echo.

echo 🌍 Choose deployment platform:
echo.
echo 1) 🚂 Railway (Recommended - Easiest)
echo 2) ✈️  Vercel (Frontend only)
echo 3) 🪰 Fly.io (Docker)
echo 4) 🎨 Render (Simple)
echo 5) 🐳 Docker (Manual deployment)
echo 6) 📝 View full deployment guide
echo.

set /p choice="Enter your choice (1-6): "

if "%choice%"=="1" (
    echo.
    echo 🚂 Railway Deployment
    echo.
    echo Follow these steps:
    echo 1. Go to https://railway.app
    echo 2. Sign up with GitHub
    echo 3. Click 'New Project' ^> 'Deploy from GitHub'
    echo 4. Select this repository
    echo 5. Add PostgreSQL service
    echo 6. Set DATABASE_URL environment variable
    echo 7. Done! Auto-deploys on git push
    echo.
) else if "%choice%"=="2" (
    echo.
    echo ✈️  Vercel Deployment ^(Frontend Only^)
    echo.
    echo Follow these steps:
    echo 1. Go to https://vercel.com
    echo 2. Sign up with GitHub
    echo 3. Create new project from this repo
    echo 4. Set Framework to 'Other'
    echo 5. Build Command: npm run build
    echo 6. Output Directory: dist/public
    echo.
    echo Note: You'll need to deploy backend separately
    echo.
) else if "%choice%"=="3" (
    echo.
    echo 🪰 Fly.io Deployment
    echo.
    echo Prerequisites:
    echo npm install -g flyctl
    echo.
    echo Then run:
    echo flyctl auth login
    echo flyctl launch
    echo flyctl deploy
    echo.
) else if "%choice%"=="4" (
    echo.
    echo 🎨 Render Deployment
    echo.
    echo Follow these steps:
    echo 1. Go to https://render.com
    echo 2. Create new Web Service
    echo 3. Connect GitHub repository
    echo 4. Set Build Command: npm run build
    echo 5. Set Start Command: npm run start
    echo 6. Add PostgreSQL database
    echo 7. Deploy!
    echo.
) else if "%choice%"=="5" (
    echo.
    echo 🐳 Docker Deployment
    echo.
    echo Build Docker image:
    echo docker build -t assessment-analyzer .
    echo.
    echo Run locally:
    echo docker run -p 3000:3000 -e DATABASE_URL=... assessment-analyzer
    echo.
    echo Push to Docker Hub:
    echo docker tag assessment-analyzer:latest yourusername/assessment-analyzer
    echo docker push yourusername/assessment-analyzer
    echo.
) else if "%choice%"=="6" (
    echo.
    echo View DEPLOYMENT_GUIDE.md for detailed instructions
    echo.
) else (
    echo Invalid choice
)

pause
