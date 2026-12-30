import { SignUp } from '@clerk/nextjs';
import { upwardAuthAppearance } from '@/components/auth/authAppearance';

export default function SignUpPage() {
  return (
    <SignUp
      path="/sign-up"
      routing="path"
      signInUrl="/sign-in"
      fallbackRedirectUrl="/onboarding"
      appearance={upwardAuthAppearance}
    />
  );
}
