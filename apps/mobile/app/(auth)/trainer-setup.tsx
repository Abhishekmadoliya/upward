import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CheckCircle2, AlertCircle } from 'lucide-react-native';
import { Screen, Card, Button, Chip, Input } from '../../src/components/ui';
import { forestTheme } from '../../src/theme/tokens';
import { extractErrorMessage, useMobileApiClient } from '../../src/lib/api';
import { useAppStore } from '../../src/store/useAppStore';

const SPECIALIZATIONS = [
  'Fat Loss',
  'Strength & Conditioning',
  'Muscle Gain',
  'Indian Nutrition',
  'Mobility & Posture',
  'Pre/Post Natal',
  'Yoga',
];

export default function TrainerSetupScreen() {
  const router = useRouter();
  const api = useMobileApiClient();
  const currentUser = useAppStore((s) => s.currentUser);
  const showToast = useAppStore((s) => s.showToast);

  const [brandName, setBrandName] = useState(currentUser?.name || '');
  const [slug, setSlug] = useState(
    (currentUser?.name || 'coach').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  );
  const [experienceYears, setExperienceYears] = useState('3');
  const [bio, setBio] = useState('');
  const [specialization, setSpecialization] = useState<string[]>(['Fat Loss']);
  const [slugStatus, setSlugStatus] = useState<{ checking: boolean; available?: boolean; reason?: string }>({
    checking: false,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const clean = slug.trim().toLowerCase();
    if (clean.length < 3) {
      setSlugStatus({ checking: false, available: false, reason: 'Min 3 characters' });
      return;
    }
    const t = setTimeout(async () => {
      setSlugStatus({ checking: true });
      try {
        const res = await api.checkSlugAvailability(clean);
        setSlugStatus({ checking: false, available: res.data.available, reason: res.data.reason });
      } catch {
        setSlugStatus({ checking: false });
      }
    }, 400);
    return () => clearTimeout(t);
  }, [api, slug]);

  const toggleSpec = (s: string) => {
    setSpecialization((prev) => (prev.includes(s) ? prev.filter((i) => i !== s) : [...prev, s]));
  };

  const handleSave = async () => {
    if (!brandName.trim() || specialization.length === 0) {
      showToast('Enter your coaching name and at least one specialization.', 'error');
      return;
    }
    setSaving(true);
    try {
      await api.updateTrainerProfile({
        name: currentUser?.name || brandName.trim(),
        brandName: brandName.trim(),
        slug: slug.trim().toLowerCase(),
        specialization,
        experienceYears: Math.max(0, Number(experienceYears) || 0),
        bio: bio.trim() || undefined,
      });
      showToast('Trainer profile saved!');
      router.replace('/(trainer)/dashboard');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen theme={forestTheme} keyboardAware contentStyle={{ paddingHorizontal: 18, paddingBottom: 40 }}>
      <Text style={styles.eyebrow}>COACH ONBOARDING</Text>
      <Text style={styles.title}>Set up your coaching brand</Text>
      <Text style={styles.subtitle}>
        Your profile powers client invites and your public Upward website. You can customize templates anytime on web.
      </Text>

      <Card theme={forestTheme}>
        <Input
          label="Brand or coach name"
          placeholder="Coach Rahul Fitness"
          value={brandName}
          onChangeText={setBrandName}
          theme={forestTheme}
        />
        <Input
          label="Public site handle"
          placeholder="coach-rahul"
          value={slug}
          onChangeText={(v) => setSlug(v.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
          autoCapitalize="none"
          theme={forestTheme}
          right={
            slugStatus.available === true ? (
              <CheckCircle2 size={18} color={forestTheme.success} />
            ) : slugStatus.available === false ? (
              <AlertCircle size={18} color={forestTheme.danger} />
            ) : null
          }
          hint={
            slugStatus.checking
              ? 'Checking availability...'
              : slugStatus.available === false
                ? slugStatus.reason || 'Unavailable'
                : `${slug || 'your-name'}.fitpro.com`
          }
        />
        <Input
          label="Years of experience"
          keyboardType="number-pad"
          value={experienceYears}
          onChangeText={setExperienceYears}
          theme={forestTheme}
        />
        <Input
          label="Short bio"
          placeholder="Helping busy professionals lose fat sustainably."
          value={bio}
          onChangeText={setBio}
          multiline
          theme={forestTheme}
        />
      </Card>

      <Text style={styles.label}>Specializations</Text>
      <View style={styles.wrapRow}>
        {SPECIALIZATIONS.map((s) => (
          <Chip
            key={s}
            label={s}
            selected={specialization.includes(s)}
            onPress={() => toggleSpec(s)}
            theme={forestTheme}
          />
        ))}
      </View>

      <Button
        label="Open Coach Dashboard"
        onPress={handleSave}
        loading={saving}
        size="lg"
        theme={forestTheme}
        style={{ marginTop: 26 }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  eyebrow: { fontSize: 11, fontWeight: '800', color: '#0D8075', letterSpacing: 1, marginTop: 12 },
  title: { fontSize: 24, fontWeight: '800', color: '#10251F', marginTop: 6, letterSpacing: -0.4 },
  subtitle: { fontSize: 13, color: '#5C706A', marginTop: 6, marginBottom: 18, lineHeight: 19 },
  label: { fontSize: 13, fontWeight: '700', color: '#2C423B', marginTop: 18, marginBottom: 10 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
