'use client';

import React, { useEffect, useState } from 'react';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

export function Toaster({ ...props }: ToasterProps) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setTheme(root.classList.contains('dark') ? 'dark' : 'light');
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return (
    <Sonner
      theme={theme}
      position="bottom-right"
      closeButton
      richColors
      toastOptions={{
        classNames: {
          toast:
            'rounded-lg border border-border bg-card text-foreground shadow-sm font-sans text-sm',
          title: 'font-medium text-foreground',
          description: 'text-xs text-muted-foreground',
          actionButton:
            'rounded-md bg-primary text-primary-foreground text-xs font-medium px-2.5 py-1',
          cancelButton:
            'rounded-md border border-border bg-background text-foreground text-xs font-medium px-2.5 py-1',
          closeButton: 'rounded-md border-border bg-card text-muted-foreground',
        },
      }}
      {...props}
    />
  );
}
