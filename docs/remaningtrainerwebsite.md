# Remaining Trainer Website Tasks

Checklist of remaining items for the Trainer Website Builder (`apps/web`), shared template engine (`packages/site-templates`), API (`apps/api`), and multi-tenant hosting app (`apps/trainerWeb`).

---

## 1. Production Readiness & Security
- [ ] **Rate limiting on public leads:** Add IP + slug rate limiting (e.g., `express-rate-limit`) to `POST /api/v1/trainers/public/:slug/leads` in `apps/api` before driving public Instagram/ad traffic.
- [ ] **Domain cutover & wildcard SSL:**
  - Set `ROOT_DOMAIN=yourdomain.com` and `TRAINER_WEB_URL=https://yourdomain.com` in `apps/api`.
  - Set `NEXT_PUBLIC_ROOT_DOMAIN=yourdomain.com` and `NEXT_PUBLIC_WEB_APP_URL=https://app.yourdomain.com` in `apps/trainerWeb`.
  - Set `NEXT_PUBLIC_ROOT_DOMAIN=yourdomain.com`, `NEXT_PUBLIC_TRAINER_WEB_URL=https://yourdomain.com`, and `TRAINER_WEB_REDIRECT=true` in `apps/web`.
  - Point wildcard DNS `*.yourdomain.com` to `apps/trainerWeb` host with wildcard TLS/SSL.
- [ ] **Shared revalidation secret:** Set the same `REVALIDATION_SECRET` in both `apps/api` and `apps/trainerWeb` (and `apps/web` if using `/site/[slug]` fallback).
- [ ] **Cloudinary configuration:** Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `apps/api/.env` so direct browser uploads work for brand logo, hero cover, transformation photos, and OG images (URL paste fallback already works without it).
- [ ] **Optional: Disable path fallback in production:** Restrict `http(s)://<root-domain>/<slug>` rewrite in `apps/trainerWeb/src/middleware.ts` to development only if you want strictly subdomain URLs in production.

---

## 2. Custom Domain Support (Phase 2)
- [ ] **Custom domain management UI:** Add a Custom Domain card in `apps/web/app/(dashboard)/settings/website/page.tsx` so trainers can connect a domain (e.g. `coachrahul.com`) and view verification instructions.
- [ ] **Automated DNS verification & SSL:** Verify `CNAME` / `TXT` records and provision TLS automatically via Vercel Domains API or Cloudflare for SaaS, updating `customDomainStatus` (`none` → `pending` → `verified`).
- [ ] **Custom domain CORS / same-origin lead proxy:** Either allow verified `TrainerProfile.customDomain` origins dynamically in `apps/api/src/app.ts`, or proxy lead form POSTs through a same-origin Route Handler inside `apps/trainerWeb`.

---

## 3. Admin Panel Template Management (Deferred)
- [ ] **Admin API routes:** Add `/api/v1/admin/site-templates` CRUD (`GET`, `POST`, `PATCH /:id`, `DELETE /:id`) in `apps/api/src/modules/admin/`.
- [ ] **Admin UI page:** Add `/templates` (`SiteTemplatesPage.tsx`) in `apps/admin` to enable/disable templates, mark featured, reorder `sortOrder`, update preview thumbnails via `AdminMediaField`, and manage catalog descriptions.

---

## 4. Enhancements & Analytics
- [ ] **Additional prebuilt templates:** Add more template layouts to `packages/site-templates` and register matching entries in `SiteTemplate` (e.g., yoga/mobility studio, boxing/crossfit, female-only wellness).
- [ ] **Basic site analytics:** Track privacy-friendly page views and lead conversion rate per trainer subdomain.
- [ ] **Real-time lead notifications:** Send instant notification (email/WhatsApp/push) to the trainer when a new lead submits on their subdomain.
- [ ] **Before/after image uploader:** Add dedicated `beforePhotoUrl` upload alongside `afterPhotoUrl` in `SiteContentEditor.tsx` transformations editor (the template already renders both when provided).
- [ ] **Drag-and-drop section reordering & visibility toggles:** Let trainers reorder or hide optional sections (e.g. Testimonials, FAQ, Programs) directly inside the Website Studio.

---

## 5. Minor Cleanup
- [ ] **Remove stale `_sites` folder if still present:** Confirm `apps/trainerWeb/src/app/_sites` is deleted (replaced by `apps/trainerWeb/src/app/sites`).
- [ ] **Review existing `slugHistory` test data:** In local dev, `sahil` currently `308`-redirects to `abc` because the slug was renamed during testing.
