import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useOAuth, useSignIn, useSignUp } from '@clerk/clerk-expo';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import * as Linking from 'expo-linking';
import Constants from 'expo-constants';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Mail, Phone, Lock, Sparkles, ShieldCheck, Globe } from 'lucide-react-native';
import { Button, Input } from '../../src/components/ui';
import { UpwardBrandMark, SubtleHeaderPattern } from '../../src/components/visuals/VectorArt';
import { FadeInUp } from '../../src/components/ui/Motion';
import { emeraldTheme } from '../../src/theme/tokens';
import { extractErrorMessage } from '../../src/lib/api';
import { useAppStore } from '../../src/store/useAppStore';

WebBrowser.maybeCompleteAuthSession();

type Channel = 'email' | 'phone';
type EmailMethod = 'password' | 'otp';
type AuthMode = 'sign_in' | 'sign_up';

export default function SignInScreen() {
  const router = useRouter();
  const { signIn, setActive: setSignInActive, isLoaded: signInLoaded } = useSignIn();
  const { signUp, setActive: setSignUpActive, isLoaded: signUpLoaded } = useSignUp();
  const { startOAuthFlow } = useOAuth({ strategy: 'oauth_google' });
  const pendingInviteToken = useAppStore((s) => s.pendingInviteToken);

  const [channel, setChannel] = useState<Channel>('email');
  const [emailMethod, setEmailMethod] = useState<EmailMethod>('password');
  const [mode, setMode] = useState<AuthMode>('sign_in');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('+91');
  const [code, setCode] = useState('');

  const [pendingStep, setPendingStep] = useState<null | 'email_code_in' | 'email_code_up' | 'phone_code_in' | 'phone_code_up'>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void WebBrowser.warmUpAsync().catch(() => {});
    return () => {
      void WebBrowser.coolDownAsync().catch(() => {});
    };
  }, []);

  const handleGoogleSignIn = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      // In Expo Go (SDK 58+), Constants.executionEnvironment can report non-StoreClient,
      // so detect exp:// from linkingUri / createURL / dev hostUri first.
      const createdUrl = Linking.createURL('oauth-native-callback');
      const linkingUri = Constants.linkingUri || '';
      const hostUri = Constants.expoConfig?.hostUri || '';

      let redirectUrl: string;
      if (createdUrl.startsWith('exp://')) {
        redirectUrl = createdUrl;
      } else if (linkingUri.startsWith('exp://')) {
        const clean = linkingUri.replace(/\/+$/, '');
        redirectUrl = clean.includes('/--')
          ? `${clean}/oauth-native-callback`
          : `${clean}/--/oauth-native-callback`;
      } else if (__DEV__ && hostUri) {
        redirectUrl = `exp://${hostUri}/--/oauth-native-callback`;
      } else {
        redirectUrl = AuthSession.makeRedirectUri({
          scheme: 'fitpro',
          path: 'oauth-native-callback',
        });
      }

      console.log('[FitPro OAuth]', {
        execEnv: Constants.executionEnvironment,
        createdUrl,
        linkingUri,
        hostUri,
        redirectUrl,
      });

      const { createdSessionId, setActive, signIn: oauthSignIn, signUp: oauthSignUp, authSessionResult } =
        await startOAuthFlow({ redirectUrl });

      console.log('[FitPro OAuth] result:', {
        hasSession: Boolean(createdSessionId),
        authType: authSessionResult?.type,
        signInStatus: oauthSignIn?.status,
        signUpStatus: oauthSignUp?.status,
        missingFields: oauthSignUp?.missingFields,
      });

      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
        router.replace('/');
        return;
      }

      if (oauthSignUp?.status === 'complete' && oauthSignUp.createdSessionId && setActive) {
        await setActive({ session: oauthSignUp.createdSessionId });
        router.replace('/');
        return;
      }

      if (oauthSignIn?.status === 'complete' && oauthSignIn.createdSessionId && setActive) {
        await setActive({ session: oauthSignIn.createdSessionId });
        router.replace('/');
        return;
      }

      if (authSessionResult?.type === 'cancel' || authSessionResult?.type === 'dismiss') {
        setError('Google sign-in was cancelled. If you pressed Continue in Chrome, add the redirect URL to Clerk Allowlist.');
        return;
      }

      if (oauthSignUp?.missingFields?.length) {
        setError(
          `Clerk needs extra account fields (${oauthSignUp.missingFields.join(', ')}) to finish Google sign-up.`
        );
        return;
      }

      setError(
        `Google sign-in did not return a session (redirect: ${redirectUrl}). Check Clerk Dashboard → Native Apps / Redirect URLs.`
      );
    } catch (err) {
      setError(extractErrorMessage(err, 'Google sign-in could not be completed. Ensure Google OAuth is enabled in Clerk.'));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleEmailPassword = async () => {
    if (!signInLoaded || !signUpLoaded) return;
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'sign_in') {
        const res = await signIn.create({
          identifier: email.trim().toLowerCase(),
          password,
        });
        if (res.status === 'complete' && res.createdSessionId) {
          await setSignInActive({ session: res.createdSessionId });
          router.replace('/');
          return;
        }
        setError('Additional verification required. Try Email OTP or Google Sign-In.');
      } else {
        const parts = name.trim().split(/\s+/);
        await signUp.create({
          emailAddress: email.trim().toLowerCase(),
          password,
          firstName: parts[0] || undefined,
          lastName: parts.slice(1).join(' ') || undefined,
        });
        await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
        setCode('');
        setPendingStep('email_code_up');
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailOtpStart = async () => {
    if (!signInLoaded || !signUpLoaded) return;
    setError(null);
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !cleaned.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'sign_in') {
        const attempt = await signIn.create({ identifier: cleaned });
        const emailFactor = attempt.supportedFirstFactors?.find(
          (f: any) => f.strategy === 'email_code'
        ) as any;
        if (!emailFactor?.emailAddressId) {
          setError('Email OTP is not enabled for this account in Clerk. Switch to Password or Sign Up.');
          return;
        }
        await signIn.prepareFirstFactor({
          strategy: 'email_code',
          emailAddressId: emailFactor.emailAddressId,
        });
        setCode('');
        setPendingStep('email_code_in');
      } else {
        const parts = name.trim().split(/\s+/);
        await signUp.create({
          emailAddress: cleaned,
          firstName: parts[0] || undefined,
          lastName: parts.slice(1).join(' ') || undefined,
        });
        await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
        setCode('');
        setPendingStep('email_code_up');
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handlePhoneOtpStart = async () => {
    if (!signInLoaded || !signUpLoaded) return;
    setError(null);
    const cleaned = phone.replace(/\s+/g, '');
    if (!/^\+[1-9]\d{8,14}$/.test(cleaned)) {
      setError('Enter a valid phone number with country code (e.g. +919876543210).');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'sign_in') {
        const attempt = await signIn.create({ identifier: cleaned });
        const phoneFactor = attempt.supportedFirstFactors?.find(
          (f: any) => f.strategy === 'phone_code'
        ) as any;
        if (!phoneFactor?.phoneNumberId) {
          setError('Phone OTP is not enabled for this Clerk instance yet. Try Email or Google.');
          return;
        }
        await signIn.prepareFirstFactor({
          strategy: 'phone_code',
          phoneNumberId: phoneFactor.phoneNumberId,
        });
        setCode('');
        setPendingStep('phone_code_in');
      } else {
        const parts = name.trim().split(/\s+/);
        await signUp.create({
          phoneNumber: cleaned,
          firstName: parts[0] || undefined,
          lastName: parts.slice(1).join(' ') || undefined,
        });
        await signUp.preparePhoneNumberVerification({ strategy: 'phone_code' });
        setCode('');
        setPendingStep('phone_code_up');
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!signInLoaded || !signUpLoaded) return;
    setError(null);
    if (code.trim().length < 4) {
      setError('Enter the verification code sent to you.');
      return;
    }
    setLoading(true);
    try {
      if (pendingStep === 'email_code_in') {
        const res = await signIn.attemptFirstFactor({ strategy: 'email_code', code: code.trim() });
        if (res.status === 'complete' && res.createdSessionId) {
          await setSignInActive({ session: res.createdSessionId });
          router.replace('/');
          return;
        }
      } else if (pendingStep === 'email_code_up') {
        const res = await signUp.attemptEmailAddressVerification({ code: code.trim() });
        if (res.status === 'complete' && res.createdSessionId) {
          await setSignUpActive({ session: res.createdSessionId });
          router.replace('/');
          return;
        }
      } else if (pendingStep === 'phone_code_in') {
        const res = await signIn.attemptFirstFactor({ strategy: 'phone_code', code: code.trim() });
        if (res.status === 'complete' && res.createdSessionId) {
          await setSignInActive({ session: res.createdSessionId });
          router.replace('/');
          return;
        }
      } else if (pendingStep === 'phone_code_up') {
        const res = await signUp.attemptPhoneNumberVerification({ code: code.trim() });
        if (res.status === 'complete' && res.createdSessionId) {
          await setSignUpActive({ session: res.createdSessionId });
          router.replace('/');
          return;
        }
      }
      setError('Verification incomplete. Please double-check the code.');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const onSubmitPrimary = () => {
    if (channel === 'phone') {
      void handlePhoneOtpStart();
    } else if (emailMethod === 'otp') {
      void handleEmailOtpStart();
    } else {
      void handleEmailPassword();
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Obsidian Hero Header */}
          <View style={styles.hero}>
            <SubtleHeaderPattern color="#4EA854" opacity={0.14} />
            <FadeInUp delay={0}>
              <View style={styles.logoRow}>
                <UpwardBrandMark size={40} />
                <Text style={styles.brandName}>Upward</Text>
              </View>
            </FadeInUp>
            <FadeInUp delay={60}>
              <Text style={styles.heroTitle}>Train smarter.{'\n'}Log in under 30s.</Text>
              <Text style={styles.heroSub}>
                Workouts, Indian meal plans, progress tracking, and real-time coach feedback in one place.
              </Text>
            </FadeInUp>
            {pendingInviteToken ? (
              <View style={styles.invitePill}>
                <Sparkles size={14} color="#86EFAC" />
                <Text style={styles.invitePillText}>Coach invite detected — sign in to connect</Text>
              </View>
            ) : null}
          </View>

          {/* Form Surface */}
          <View style={styles.card}>
            {pendingStep ? (
              <>
                <TouchableOpacity
                  onPress={() => {
                    setPendingStep(null);
                    setError(null);
                  }}
                  style={styles.backRow}
                >
                  <ArrowLeft size={18} color={emeraldTheme.inkSecondary} />
                  <Text style={styles.backText}>Back</Text>
                </TouchableOpacity>

                <Text style={styles.cardTitle}>Enter verification code</Text>
                <Text style={styles.cardSub}>
                  We sent a 6-digit code to{' '}
                  <Text style={{ fontWeight: '700', color: emeraldTheme.ink }}>
                    {channel === 'phone' ? phone : email}
                  </Text>
                  .
                </Text>

                {error ? (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorBoxText}>{error}</Text>
                  </View>
                ) : null}

                <Input
                  label="Verification code"
                  placeholder="123456"
                  keyboardType="number-pad"
                  maxLength={6}
                  value={code}
                  onChangeText={setCode}
                  style={{ fontSize: 22, letterSpacing: 6, fontWeight: '800', textAlign: 'center' }}
                  theme={emeraldTheme}
                />

                <Button
                  label="Verify & Continue"
                  onPress={handleVerifyCode}
                  loading={loading}
                  size="lg"
                  theme={emeraldTheme}
                />
              </>
            ) : (
              <>
                {/* Sign In / Sign Up Switch */}
                <View style={styles.modeSwitch}>
                  {(['sign_in', 'sign_up'] as AuthMode[]).map((m) => {
                    const active = mode === m;
                    return (
                      <TouchableOpacity
                        key={m}
                        onPress={() => {
                          setMode(m);
                          setError(null);
                        }}
                        style={[styles.modeBtn, active && styles.modeBtnActive]}
                      >
                        <Text style={[styles.modeBtnText, active && styles.modeBtnTextActive]}>
                          {m === 'sign_in' ? 'Sign In' : 'Create Account'}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Google OAuth Button */}
                <Button
                  label="Continue with Google"
                  variant="outline"
                  size="lg"
                  loading={googleLoading}
                  onPress={handleGoogleSignIn}
                  icon={<Globe size={18} color={emeraldTheme.ink} />}
                  theme={emeraldTheme}
                  style={{ marginBottom: 16 }}
                />

                <View style={styles.dividerRow}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>or continue with</Text>
                  <View style={styles.dividerLine} />
                </View>

                {/* Email / Phone Channel Pills */}
                <View style={styles.channelRow}>
                  <TouchableOpacity
                    onPress={() => {
                      setChannel('email');
                      setError(null);
                    }}
                    style={[styles.channelPill, channel === 'email' && styles.channelPillActive]}
                  >
                    <Mail size={15} color={channel === 'email' ? '#FFFFFF' : emeraldTheme.inkSecondary} />
                    <Text
                      style={[
                        styles.channelText,
                        channel === 'email' && { color: '#FFFFFF' },
                      ]}
                    >
                      Email
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      setChannel('phone');
                      setError(null);
                    }}
                    style={[styles.channelPill, channel === 'phone' && styles.channelPillActive]}
                  >
                    <Phone size={15} color={channel === 'phone' ? '#FFFFFF' : emeraldTheme.inkSecondary} />
                    <Text
                      style={[
                        styles.channelText,
                        channel === 'phone' && { color: '#FFFFFF' },
                      ]}
                    >
                      Phone OTP
                    </Text>
                  </TouchableOpacity>
                </View>

                {error ? (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorBoxText}>{error}</Text>
                  </View>
                ) : null}

                {mode === 'sign_up' ? (
                  <Input
                    label="Full name"
                    placeholder="Rahul Sharma"
                    value={name}
                    onChangeText={setName}
                    autoCapitalize="words"
                    theme={emeraldTheme}
                  />
                ) : null}

                {channel === 'email' ? (
                  <>
                    <Input
                      label="Email address"
                      placeholder="you@example.com"
                      value={email}
                      onChangeText={setEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      left={<Mail size={17} color={emeraldTheme.inkMuted} />}
                      theme={emeraldTheme}
                    />

                    {/* Password vs Email OTP toggle */}
                    <View style={styles.subToggleRow}>
                      <TouchableOpacity onPress={() => setEmailMethod('password')}>
                        <Text
                          style={[
                            styles.subToggleText,
                            emailMethod === 'password' && styles.subToggleActive,
                          ]}
                        >
                          Use password
                        </Text>
                      </TouchableOpacity>
                      <Text style={{ color: emeraldTheme.borderStrong }}>•</Text>
                      <TouchableOpacity onPress={() => setEmailMethod('otp')}>
                        <Text
                          style={[
                            styles.subToggleText,
                            emailMethod === 'otp' && styles.subToggleActive,
                          ]}
                        >
                          Email OTP code
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {emailMethod === 'password' ? (
                      <Input
                        label="Password"
                        placeholder="••••••••"
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry
                        left={<Lock size={17} color={emeraldTheme.inkMuted} />}
                        theme={emeraldTheme}
                      />
                    ) : null}
                  </>
                ) : (
                  <Input
                    label="Mobile number (with country code)"
                    placeholder="+919876543210"
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                    hint="We'll send a 6-digit SMS verification code."
                    left={<Phone size={17} color={emeraldTheme.inkMuted} />}
                    theme={emeraldTheme}
                  />
                )}

                <Button
                  label={
                    channel === 'phone'
                      ? 'Send SMS OTP'
                      : emailMethod === 'otp'
                        ? 'Send Email Code'
                        : mode === 'sign_in'
                          ? 'Sign In'
                          : 'Create Account'
                  }
                  onPress={onSubmitPrimary}
                  loading={loading}
                  size="lg"
                  theme={emeraldTheme}
                  style={{ marginTop: 4 }}
                />

                <View style={styles.privacyRow}>
                  <ShieldCheck size={14} color={emeraldTheme.inkMuted} />
                  <Text style={styles.privacyText}>
                    Your health data is encrypted and protected under India's DPDP Act.
                  </Text>
                </View>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B1915' },
  scroll: { flexGrow: 1, justifyContent: 'space-between' },
  hero: {
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 26,
  },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 20 },
  logoMark: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#4EA854',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: { color: '#FFFFFF', fontWeight: '900', fontSize: 15 },
  brandName: { color: '#FFFFFF', fontSize: 20, fontWeight: '800', letterSpacing: -0.4 },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 31,
    fontWeight: '800',
    lineHeight: 37,
    letterSpacing: -0.8,
  },
  heroSub: {
    color: '#A7BCB3',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 10,
    maxWidth: 320,
  },
  invitePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(78,168,84,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(134,239,172,0.35)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginTop: 16,
    alignSelf: 'flex-start',
  },
  invitePillText: { color: '#DCFCE7', fontSize: 12, fontWeight: '700' },
  card: {
    flex: 1,
    backgroundColor: '#F2F6F9',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 32,
  },
  cardTitle: { fontSize: 22, fontWeight: '800', color: '#101828', marginTop: 8 },
  cardSub: { fontSize: 14, color: '#667085', marginTop: 6, marginBottom: 20, lineHeight: 20 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  backText: { fontSize: 14, fontWeight: '600', color: '#344054' },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: '#E5ECE7',
    borderRadius: 999,
    padding: 4,
    marginBottom: 16,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 999,
    alignItems: 'center',
  },
  modeBtnActive: {
    backgroundColor: '#FFFFFF',
  },
  modeBtnText: { fontSize: 14, fontWeight: '700', color: '#667085' },
  modeBtnTextActive: { color: '#101828' },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#D6E0DA' },
  dividerText: { fontSize: 12, fontWeight: '600', color: '#667085' },
  channelRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  channelPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D6E0DA',
  },
  channelPillActive: {
    backgroundColor: '#101828',
    borderColor: '#101828',
  },
  channelText: { fontSize: 13, fontWeight: '700', color: '#344054' },
  subToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: -6,
    marginBottom: 12,
  },
  subToggleText: { fontSize: 12, fontWeight: '600', color: '#667085' },
  subToggleActive: { color: '#38843D', fontWeight: '800' },
  errorBox: {
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorBoxText: { color: '#B91C1C', fontSize: 13, fontWeight: '600', lineHeight: 18 },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 18,
  },
  privacyText: { fontSize: 11, color: '#667085', fontWeight: '500', textAlign: 'center', flexShrink: 1 },
});
