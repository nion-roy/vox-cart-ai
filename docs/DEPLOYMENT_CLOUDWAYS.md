# Cloudways Production Deployment Guide — VoxCart AI

## Server Requirements
- PHP 8.3+ with extensions: `bcmath`, `ctype`, `curl`, `dom`, `fileinfo`, `json`, `mbstring`, `openssl`, `pdo_mysql`, `redis`, `tokenizer`, `xml`, `zip`
- MySQL 8.0+
- Redis
- Node.js 20+ (for build step)

## Deployment Steps
1. **Environment:** Set `APP_ENV=production`, `APP_DEBUG=false`, `CACHE_STORE=redis`, `QUEUE_CONNECTION=redis`, and configure `DB_*`, `AI_*`, and payment gateway credentials in `.env`.
2. **Dependencies & Build:**
   ```bash
   composer install --no-dev --optimize-autoloader
   npm ci && npm run build
   ```
3. **Database & Storage:**
   ```bash
   php artisan migrate --force
   php artisan storage:link
   php artisan config:cache
   php artisan route:cache
   php artisan view:cache
   ```
4. **Queue Workers (Supervisor / Cloudways Supervisor):**
   Configure one worker per queue or supported flags in Cloudways Panel:
   `php artisan queue:work redis --sleep=3 --tries=3 --timeout=90`
5. **Scheduler (Cron):**
   `* * * * * cd /path/to/public_html && php artisan schedule:run >> /dev/null 2>&1`
6. **Backups & Rollback:**
   - Enable automated daily Cloudways database + application backups before every release.
   - Never run `migrate:fresh` in production. Use `php artisan down` during schema migrations and `php artisan migrate:rollback --step=1` if a release must be reverted.
