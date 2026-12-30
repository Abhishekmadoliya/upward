# FitPro `apps/trainerWeb` — Multi-Tenant Coach Sites

Standalone Next.js 15 App Router application serving every published trainer's personalized coaching website on a free subdomain (`<slug>.fitpro.com` in production, `<slug>.localhost:3001` locally) and optional custom domains (Phase 2).

## Local Development

```powershell
pnpm --filter @fitpro/trainer-web dev
```

- Root finder page: `http://localhost:3001`
- Trainer subdomain: `http://<slug>.localhost:3001`
- Path fallback: `http://localhost:3001/<slug>`

## Switching to Your Production Domain Later

1. Set `NEXT_PUBLIC_ROOT_DOMAIN=yourdomain.com` in `apps/trainerWeb`.
2. Set `ROOT_DOMAIN=yourdomain.com` and `TRAINER_WEB_URL=https://yourdomain.com` in `apps/api`.
3. Add a wildcard DNS record: `*.yourdomain.com -> CNAME <your hosting target>`.
4. Enable wildcard TLS/SSL on Vercel, Cloudflare, or Nginx for `*.yourdomain.com`.
5. Set a shared `REVALIDATION_SECRET` in both `apps/api` and `apps/trainerWeb`.
