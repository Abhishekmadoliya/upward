import type { ComponentProps } from 'react';
import type { SignIn } from '@clerk/nextjs';

/**
 * Shared Clerk appearance for Upward auth:
 * flat hairline inputs, crisp 8px corners, solid dark submit button, no shadows or pills.
 */
export const upwardAuthAppearance: ComponentProps<typeof SignIn>['appearance'] = {
  variables: {
    colorPrimary: '#0B1C16',
    colorForeground: '#12201C',
    colorMutedForeground: '#5E6D68',
    colorBackground: '#FFFFFF',
    colorInput: '#FFFFFF',
    colorInputForeground: '#12201C',
    borderRadius: '0.5rem',
    fontFamily: 'var(--font-sans), Inter, system-ui, sans-serif',
  },
  elements: {
    rootBox: 'w-full max-w-[400px]',
    cardBox: 'w-full shadow-none border-0 bg-transparent',
    card: 'w-full shadow-none border-0 bg-transparent p-0 gap-5',
    header: 'text-left gap-1.5',
    headerTitle:
      'text-[28px] font-semibold tracking-[-0.02em] leading-[1.15] text-[#12201C]',
    headerSubtitle: 'text-[14px] text-[#5E6D68] font-normal leading-relaxed',
    socialButtonsBlockButton:
      'h-10 rounded-lg border border-[#D8E0DD] bg-white hover:bg-[#F5F7F6] text-[#12201C] font-medium shadow-none transition-colors',
    socialButtonsBlockButtonText: 'text-[13px] font-medium text-[#12201C]',
    dividerRow: 'my-1',
    dividerLine: 'bg-[#E6ECEA]',
    dividerText: 'text-[12px] text-[#6E7E78] font-normal',
    formFieldLabel: 'text-[13px] font-medium text-[#12201C] mb-1.5',
    formFieldInput:
      'h-10 rounded-lg border border-[#D8E0DD] bg-white text-[14px] text-[#12201C] placeholder:text-[#8E9B96] shadow-none focus:border-[#0D8075] focus:ring-2 focus:ring-[#0D8075]/15 transition-colors',
    formFieldInputShowPasswordButton: 'text-[#5E6D68] hover:text-[#12201C]',
    formButtonPrimary:
      'h-10 rounded-lg bg-[#0B1C16] hover:bg-[#163027] text-white text-[14px] font-medium shadow-none transition-colors mt-1',
    footerActionLink:
      'text-[#0D8075] hover:text-[#09645B] font-medium underline-offset-4 hover:underline',
    footerActionText: 'text-[13px] text-[#5E6D68]',
    footer: 'bg-transparent pt-2 pb-0',
    identityPreviewText: 'text-[#12201C] font-medium',
    identityPreviewEditButton: 'text-[#0D8075] hover:text-[#09645B]',
    formResendCodeLink: 'text-[#0D8075] hover:text-[#09645B] font-medium',
    otpCodeFieldInput:
      'rounded-lg border-[#D8E0DD] focus:border-[#0D8075] focus:ring-[#0D8075]/15',
  },
};
