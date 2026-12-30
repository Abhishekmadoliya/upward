'use client';

import React, { useState } from 'react';
import { ArrowRight, Globe } from 'lucide-react';

export function SubdomainFinder({ rootDomain }: { rootDomain: string }) {
  const [slug, setSlug] = useState('');
  const cleanDomain = rootDomain.replace(/^https?:\/\//, '').replace(/\/$/, '');

  const handleGo = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (!cleaned) return;
    if (cleanDomain.startsWith('localhost')) {
      window.location.href = `http://${cleaned}.${cleanDomain}`;
    } else {
      window.location.href = `https://${cleaned}.${cleanDomain}`;
    }
  };

  return (
    <form onSubmit={handleGo} className="space-y-3">
      <div className="flex items-center overflow-hidden rounded-lg border border-white/15 bg-white/5 focus-within:border-[#0D8075]">
        <div className="pl-3.5 text-white/40">
          <Globe className="h-4 w-4" />
        </div>
        <input
          value={slug}
          onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
          placeholder="coach-handle"
          className="flex-1 bg-transparent px-3 py-3 font-mono text-sm text-white placeholder:text-white/35 focus:outline-none"
        />
        <span className="border-l border-white/10 px-3 py-3 font-mono text-xs text-white/50">
          .{cleanDomain}
        </span>
      </div>
      <button
        type="submit"
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0D8075] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#0A6A61]"
      >
        Visit coach site
        <ArrowRight className="h-4 w-4" />
      </button>
    </form>
  );
}
