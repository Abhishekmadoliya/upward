import { SignIn } from '@clerk/nextjs';
import { upwardAuthAppearance } from '@/components/auth/authAppearance';

export default function SignInPage() {
  return (
    <SignIn
      path="/sign-in"
      routing="path"
      signUpUrl="/sign-up"
      fallbackRedirectUrl="/"
      appearance={upwardAuthAppearance}
    />
  );
}
