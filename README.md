# VoxCart AI — Production-Ready AI Voice-First E-Commerce Platform

VoxCart AI is a Laravel 12 + Inertia.js + React + TypeScript + Tailwind CSS v4 e-commerce platform featuring a bilingual (Bangla & English) Voice AI shopping assistant, transactional inventory locking, idempotent checkout, and provider-independent payment gateways.

## Key Features
- **Bilingual Voice AI Assistant (`en-US` & `bn-BD`):** Browser Web Speech API with text fallback, structured intent validation, contextual reference resolution (*"Add the second one"*, *"Where is my order?"*), and payload-hashed confirmation tokens for high-impact actions.
- **Layered Backend Architecture:** Thin Controllers → Services → Repositories → Models, Form Request validation, Laravel Policies, API Resources, and `DB::beginTransaction()` with `lockForUpdate()`.
- **Storefront & Admin Panel:** Inertia + React + TypeScript + shadcn/ui + Lucide React.
- **Payments:** Provider-independent `PaymentGatewayInterface` with COD, SSLCommerz, and bKash adapters plus idempotent `payment_events` webhook logging.

## Local Setup
1. Copy `.env.example` to `.env` and configure MySQL, Redis, and optional `AI_API_KEY`.
2. Install dependencies:
   ```bash
   composer install
   npm install
   ```
3. Run migrations & seeders:
   ```bash
   php artisan key:generate
   php artisan migrate --seed
   ```
4. Start development servers:
   ```bash
   npm run dev
   php artisan serve
   ```

## Default Seeded Accounts
- **Admin:** `admin@voxcart.ai` / `Admin@123456`
- **Sample Coupon:** `VOX10` (10% off orders over ৳1,000)

## Verification Commands
- Backend tests: `php artisan test`
- TypeScript check: `npm run typecheck`
- Production build: `npm run build`
