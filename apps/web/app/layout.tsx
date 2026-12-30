import type { Metadata } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import { Inter } from 'next/font/google';
import { Toaster } from '@/components/ui/sonner';
import { BrandIntroSplash } from '@/components/BrandLogo';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Upward — Fitness Coaching & Accountability Platform',
  description: 'Trainer-client workout, Indian nutrition, progress tracking, and lead generation platform.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/"
      signUpFallbackRedirectUrl="/onboarding"
      afterSignOutUrl="/sign-in"
    >
      <html lang="en" className={inter.variable} suppressHydrationWarning>
        <body className="min-h-screen bg-background text-foreground font-sans antialiased">
          <BrandIntroSplash />
          {children}
          <Toaster />
        </body>
      </html>
    </ClerkProvider>
  );
}
