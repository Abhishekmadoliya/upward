import React from 'react';
import { Activity, ArrowUpRight } from 'lucide-react';
import { SubdomainFinder } from '@/components/SubdomainFinder';

export default function TrainerWebRootPage() {
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'localhost:3001';
  const webAppUrl = process.env.NEXT_PUBLIC_WEB_APP_URL || 'http://localhost:3000';

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0B1915] px-5 py-16 text-white">
      <div className="w-full max-w-md space-y-6 rounded-xl border border-white/10 bg-[#10251F] p-8 shadow-2xl">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0D8075]">
            <Activity className="h-4 w-4 text-white" />
          </div>
          <span className="text-lg font-bold tracking-tight">FitPro Coach Sites</span>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">Find a coach website</h1>
          <p className="text-sm leading-relaxed text-[#B9C8C3]">
            Enter a trainer&apos;s subdomain handle to open their personalized coaching site.
          </p>
        </div>

        <SubdomainFinder rootDomain={rootDomain} />

        <div className="border-t border-white/10 pt-5 text-center text-xs text-[#9BB0A9]">
          Are you a coach?{' '}
          <a
            href={`${webAppUrl}/settings/website`}
            className="inline-flex items-center gap-1 font-semibold text-[#5EEAD4] hover:underline"
          >
            Claim your free subdomain
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </main>
  );
}
