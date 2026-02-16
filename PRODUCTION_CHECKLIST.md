# Production Deployment Checklist

This checklist ensures your Assessment Analyzer is production-ready before deployment.

## 📋 Pre-Deployment

### Code & Repository
- [ ] All code committed to Git
- [ ] No `console.log` debug statements in production code
- [ ] No hardcoded API keys or credentials
- [ ] `.env` file added to `.gitignore`
- [ ] `node_modules/` removed from repo
- [ ] `.env.example` created with all required variables

### Build & Dependencies
- [ ] `npm run build` succeeds without errors
- [ ] `npm run start` works with built files
- [ ] All dependencies in `package.json` (not global)
- [ ] Node version specified (18+ recommended)
- [ ] `package-lock.json` committed

### Environment Variables
- [ ] `DATABASE_URL` configured
- [ ] `NODE_ENV=production` set
- [ ] `PORT` configured (3000 default)
- [ ] `SESSION_SECRET` set to secure random string
- [ ] All secrets in platform's environment settings (not in code)

### Database
- [ ] PostgreSQL database created
- [ ] `npm run db:push` executed successfully
- [ ] Database user has minimal required permissions
- [ ] Database backups enabled
- [ ] Connection pooling configured (if needed)

### Security
- [ ] HTTPS/TLS enabled on domain
- [ ] CORS properly configured for frontend URL
- [ ] Rate limiting enabled
- [ ] Helmet.js or similar security headers installed
- [ ] No sensitive data in error messages
- [ ] Password hashing implemented (bcrypt/argon2)

### Frontend
- [ ] Build outputs to correct directory
- [ ] Static files properly served
- [ ] API endpoints point to production server
- [ ] Error pages configured (404, 500)
- [ ] Analytics/tracking configured (if needed)

---

## 🚀 Deployment

### Before Deploying
- [ ] Review all environment variables
- [ ] Test database connection from production env
- [ ] Verify build process works
- [ ] Check disk space available
- [ ] Ensure database backups scheduled

### During Deployment
- [ ] Monitor build logs for errors
- [ ] Check deployment logs
- [ ] Verify application starts
- [ ] Test health check endpoint
- [ ] Monitor memory/CPU usage

### Post-Deployment Tests
- [ ] [ ] Visit application homepage
- [ ] User login/authentication works
- [ ] API endpoints respond correctly
- [ ] Database operations work
- [ ] File uploads/downloads work (if applicable)
- [ ] Error handling displays properly
- [ ] Mobile responsive (if applicable)
- [ ] Check browser console for errors (Frontend)

---

## 🔍 Key Files to Review

| File | Purpose | Production Check |
|------|---------|-----------------|
| `server/index.ts` | Express app setup | Error handling, CORS, security headers |
| `server/routes.ts` | API routes | No debug logging, rate limiting |
| `shared/schema.ts` | Database schema | All migrations applied |
| `vite.config.ts` | Build config | Production optimizations enabled |
| `package.json` | Dependencies | devDependencies not in production |

---

## 🐳 Docker Deployment

If using Docker:
- [ ] Dockerfile builds successfully
- [ ] Docker image runs locally
- [ ] Environment variables work in container
- [ ] Database connection works in container
- [ ] Health check endpoint responds
- [ ] Logs visible in Docker logs
- [ ] Non-root user configured

---

## 📊 Monitoring Setup

After deployment, set up monitoring:
- [ ] Uptime monitoring (Uptime Robot, etc.)
- [ ] Error tracking (Sentry, etc.)
- [ ] Performance monitoring (New Relic, etc.)
- [ ] Database monitoring
- [ ] Log aggregation (ELK, Datadog, etc.)
- [ ] Email/Slack alerts configured
- [ ] Analytics dashboard setup

---

## 🔄 Maintenance Plan

### Daily
- Check application logs for errors
- Monitor CPU/Memory usage
- Check database size

### Weekly
- Review error rates
- Check security logs
- Test backups

### Monthly
- Review performance metrics
- Update dependencies (minor versions)
- Review security advisories
- Database optimization

### Quarterly
- Major dependency updates
- Security audit
- Database maintenance
- Cost review

---

## 🚨 Incident Response

If issues occur:

1. **Check Logs**: Review application and server logs
2. **Database**: Is it running and accessible?
3. **Environment Variables**: All set correctly?
4. **Disk Space**: Is there enough space?
5. **Memory/CPU**: Any resource exhaustion?
6. **Network**: Is internet connectivity working?

### Rollback Plan
- Keep previous stable build
- Database migration rollback procedure documented
- Feature flags for quick disables

---

## 📚 Documentation

Create documentation for your team:
- [ ] How to deploy updates
- [ ] How to access logs
- [ ] How to restart services
- [ ] How to backup/restore database
- [ ] Contact info for on-call support
- [ ] Known issues and workarounds

---

## 🎯 Success Criteria

Deployment is successful when:
- ✅ Application loads without errors
- ✅ All pages render correctly
- ✅ API responses are fast (< 500ms)
- ✅ Database performs queries efficiently
- ✅ Errors are logged properly
- ✅ No sensitive data in logs
- ✅ HTTPS works for all endpoints
- ✅ Uptime monitoring reports green
- ✅ Team can access logs and metrics

---

## 🆘 Quick Help

| Issue | Solution |
|-------|----------|
| App won't start | Check environment variables, logs |
| Database connection fails | Verify DATABASE_URL, check if DB is running |
| Slow performance | Check database queries, enable caching |
| 404 errors | Verify static file serving, build output |
| CORS errors | Check CORS configuration in Express |
| High memory usage | Check for memory leaks, optimize queries |

---

**Last Updated**: February 16, 2026
**Application**: Assessment Analyzer
