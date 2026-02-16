#!/bin/bash

# Assessment Analyzer - Quick Deployment Script
# This script helps you prepare and deploy to various platforms

set -e

echo "🚀 Assessment Analyzer - Deployment Helper"
echo "=========================================="
echo ""

# Define colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check prerequisites
check_requirements() {
    echo "📋 Checking requirements..."
    
    if ! command -v node &> /dev/null; then
        echo -e "${RED}❌ Node.js is not installed${NC}"
        exit 1
    fi
    
    if ! command -v npm &> /dev/null; then
        echo -e "${RED}❌ npm is not installed${NC}"
        exit 1
    fi
    
    NODE_VERSION=$(node -v)
    echo -e "${GREEN}✓ Node.js $NODE_VERSION${NC}"
    echo ""
}

# Build the project
build_project() {
    echo "🔨 Building project..."
    npm run build
    echo -e "${GREEN}✓ Build complete${NC}"
    echo ""
}

# Show deployment options
show_options() {
    echo "🌍 Choose deployment platform:"
    echo ""
    echo "1) 🚂 Railway (Recommended - Easiest)"
    echo "2) ✈️  Vercel (Frontend only)"
    echo "3) 🪰 Fly.io (Docker)"
    echo "4) 🎨 Render (Simple)"
    echo "5) 🐳 Docker (Manual deployment)"
    echo "6) 📝 View full deployment guide"
    echo ""
    read -p "Enter your choice (1-6): " choice
    
    case $choice in
        1)
            deploy_railway
            ;;
        2)
            deploy_vercel
            ;;
        3)
            deploy_flyio
            ;;
        4)
            deploy_render
            ;;
        5)
            deploy_docker
            ;;
        6)
            view_guide
            ;;
        *)
            echo -e "${RED}Invalid choice${NC}"
            exit 1
            ;;
    esac
}

deploy_railway() {
    echo -e "${YELLOW}🚂 Railway Deployment${NC}"
    echo ""
    echo "Follow these steps:"
    echo "1. Go to https://railway.app"
    echo "2. Sign up with GitHub"
    echo "3. Click 'New Project' > 'Deploy from GitHub'"
    echo "4. Select this repository"
    echo "5. Add PostgreSQL service"
    echo "6. Set DATABASE_URL environment variable"
    echo "7. Done! Auto-deploys on git push"
    echo ""
    echo "Railway docs: https://docs.railway.app"
}

deploy_vercel() {
    echo -e "${YELLOW}✈️  Vercel Deployment (Frontend Only)${NC}"
    echo ""
    echo "Follow these steps:"
    echo "1. Go to https://vercel.com"
    echo "2. Sign up with GitHub"
    echo "3. Create new project from this repo"
    echo "4. Set Framework to 'Other'"
    echo "5. Build Command: npm run build"
    echo "6. Output Directory: dist/public"
    echo ""
    echo "Note: You'll need to deploy backend separately"
    echo "Vercel docs: https://vercel.com/docs"
}

deploy_flyio() {
    echo -e "${YELLOW}🪰 Fly.io Deployment${NC}"
    echo ""
    echo "Prerequisites:"
    echo "npm install -g flyctl"
    echo ""
    echo "Then run:"
    echo "flyctl auth login"
    echo "flyctl launch"
    echo "flyctl deploy"
    echo ""
    echo "Fly.io docs: https://fly.io/docs"
}

deploy_render() {
    echo -e "${YELLOW}🎨 Render Deployment${NC}"
    echo ""
    echo "Follow these steps:"
    echo "1. Go to https://render.com"
    echo "2. Create new Web Service"
    echo "3. Connect GitHub repository"
    echo "4. Set Build Command: npm run build"
    echo "5. Set Start Command: npm run start"
    echo "6. Add PostgreSQL database"
    echo "7. Deploy!"
    echo ""
    echo "Render docs: https://render.com/docs"
}

deploy_docker() {
    echo -e "${YELLOW}🐳 Docker Deployment${NC}"
    echo ""
    echo "Build Docker image:"
    echo "docker build -t assessment-analyzer ."
    echo ""
    echo "Run locally:"
    echo "docker run -p 3000:3000 -e DATABASE_URL=... assessment-analyzer"
    echo ""
    echo "Push to Docker Hub:"
    echo "docker tag assessment-analyzer:latest yourusername/assessment-analyzer"
    echo "docker push yourusername/assessment-analyzer"
    echo ""
    echo "Then use image on any platform (Kubernetes, ECS, etc.)"
}

view_guide() {
    if command -v cat &> /dev/null; then
        cat DEPLOYMENT_GUIDE.md
    else
        echo "See DEPLOYMENT_GUIDE.md for detailed instructions"
    fi
}

# Pre-deployment checks
pre_deployment_checks() {
    echo "🔐 Pre-deployment security checks:"
    echo ""
    
    # Check for .env in git
    if git ls-files | grep -q "^\.env"; then
        echo -e "${RED}⚠️  WARNING: .env file is tracked in git!${NC}"
        echo "   Remove it: git rm --cached .env"
        echo ""
    else
        echo -e "${GREEN}✓ No .env in git${NC}"
    fi
    
    # Check for .env.example
    if [ -f ".env.example" ]; then
        echo -e "${GREEN}✓ .env.example exists${NC}"
    else
        echo -e "${YELLOW}⚠️  .env.example not found${NC}"
    fi
    
    echo ""
}

# Main execution
main() {
    check_requirements
    pre_deployment_checks
    build_project
    show_options
}

main
