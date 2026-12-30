import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Play } from 'lucide-react-native';
import { Button, Card } from '../../src/components/ui';
import { FadeInUp } from '../../src/components/ui/Motion';
import { SubtleHeaderPattern, VectorChatArt } from '../../src/components/visuals/VectorArt';
import { ChatThreadView } from '../../src/components/chat/ChatThreadView';
import { emeraldTheme, tabularNums } from '../../src/theme/tokens';
import { extractErrorMessage, useMobileApiClient } from '../../src/lib/api';
import { useAppStore } from '../../src/store/useAppStore';

const WAVE_BARS = [6, 12, 18, 9, 22, 15, 25, 13, 19, 8, 21, 16, 11, 18];

export default function ClientChatScreen() {
  const router = useRouter();
  const api = useMobileApiClient();
  const currentUser = useAppStore((s) => s.currentUser);
  const setCurrentUser = useAppStore((s) => s.setCurrentUser);
  const healthProfile = useAppStore((s) => s.healthProfile);
  const setHealthProfile = useAppStore((s) => s.setHealthProfile);
  const showToast = useAppStore((s) => s.showToast);

  const [loading, setLoading] = useState(true);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [coachName, setCoachName] = useState('Your Coach');
  const [hasTrainer, setHasTrainer] = useState(Boolean(healthProfile?.trainerId));
  const [currentUserId, setCurrentUserId] = useState<string | null>(
    currentUser ? String((currentUser as any)._id || currentUser.id || '') : null
  );

  const boot = useCallback(async () => {
    setLoading(true);
    try {
      let uid = currentUserId;
      if (!uid) {
        const meRes = await api.getMe();
        setCurrentUser(meRes.data);
        uid = String((meRes.data as any)._id || meRes.data.id || '');
        setCurrentUserId(uid);
      }

      const hpRes = await api.getMyHealthProfile();
      const hp = hpRes.data;
      setHealthProfile(hp || null);

      const rawTrainer = hp?.trainerId as any;
      const trainerUserId = rawTrainer
        ? typeof rawTrainer === 'object'
          ? String(rawTrainer._id || rawTrainer.id || '')
          : String(rawTrainer)
        : '';

      if (!trainerUserId) {
        setHasTrainer(false);
        setConversationId(null);
        return;
      }

      setHasTrainer(true);
      const convRes = await api.ensureConversation(trainerUserId);
      const conv = convRes.data;
      setConversationId(conv.id);
      setCoachName(
        conv.participant?.name || hp?.trainer?.name || 'Your Coach'
      );
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not load chat.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [api, currentUserId, setCurrentUser, setHealthProfile, showToast]);

  useEffect(() => {
    void boot();
  }, [boot]);

  if (loading) {
    return (
      <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: emeraldTheme.bg }]}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color={emeraldTheme.primary} />
          <Text style={{ fontSize: 13, color: emeraldTheme.inkMuted, fontWeight: '600', marginTop: 10 }}>
            Connecting to Coach Chat...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!hasTrainer || !conversationId || !currentUserId) {
    return (
      <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: emeraldTheme.bg }]}>
        <View style={styles.headerDecor} pointerEvents="none">
          <SubtleHeaderPattern color="#4EA854" opacity={0.1} />
        </View>
        <ScrollView contentContainerStyle={styles.soloScroll} showsVerticalScrollIndicator={false}>
          <FadeInUp delay={0}>
            <Text style={styles.pageTitle}>Coach Chat</Text>
            <Text style={styles.pageSub}>Direct messaging, voice notes & form-check videos</Text>
          </FadeInUp>

          <FadeInUp delay={70}>
            <Card theme={emeraldTheme} style={{ alignItems: 'center', paddingVertical: 30, marginTop: 18 }}>
              <VectorChatArt size={96} />
              <Text style={styles.soloTitle}>You’re in Self-Guided Mode</Text>
              <Text style={styles.soloDesc}>
                Track workouts, IFCT meals, and progress independently. Connect with a coach via an invite link anytime to unlock live chat.
              </Text>
              <Button
                label="Explore My Plans"
                size="sm"
                fullWidth={false}
                onPress={() => router.push('/(client-stack)/my-plans')}
                style={{ marginTop: 18 }}
              />
            </Card>
          </FadeInUp>

          <FadeInUp delay={140}>
            <Text style={styles.previewLabel}>WHAT COACH CHAT UNLOCKS</Text>
            <Card theme={emeraldTheme} style={{ padding: 14, gap: 10 }}>
              <View style={styles.teaserBubble}>
                <Text style={styles.teaserText}>
                  Great form today! Bump incline press to 22.5 kg next week.
                </Text>
              </View>
              <View style={styles.teaserVoice}>
                <View style={styles.playCircle}>
                  <Play size={12} color="#FFFFFF" fill="#FFFFFF" />
                </View>
                <View style={styles.waveRow}>
                  {WAVE_BARS.map((h, i) => (
                    <View
                      key={i}
                      style={[
                        styles.waveBar,
                        { height: h * 0.72, backgroundColor: i < 6 ? '#4EA854' : '#CBD5E1' },
                      ]}
                    />
                  ))}
                </View>
                <Text style={[styles.voiceDur, tabularNums]}>0:24</Text>
              </View>
            </Card>
          </FadeInUp>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: emeraldTheme.bg }]}>
      <ChatThreadView
        variant="client"
        currentUserId={currentUserId}
        conversationId={conversationId}
        participantName={coachName}
        bottomInsetForTabBar={92}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerDecor: { position: 'absolute', top: 0, left: 0, right: 0, height: 190 },
  soloScroll: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 118 },
  pageTitle: { fontSize: 28, fontWeight: '800', color: '#101828', letterSpacing: -0.6 },
  pageSub: { fontSize: 13, color: '#667085', fontWeight: '600', marginTop: 2 },
  soloTitle: { fontSize: 19, fontWeight: '800', color: '#101828', marginTop: 12 },
  soloDesc: { fontSize: 13, color: '#667085', textAlign: 'center', marginTop: 6, lineHeight: 19, maxWidth: 270 },
  previewLabel: { fontSize: 11, fontWeight: '800', color: '#64748B', letterSpacing: 0.7, marginTop: 22, marginBottom: 8 },
  teaserBubble: { backgroundColor: '#F2F6F9', borderRadius: 16, borderBottomLeftRadius: 5, paddingHorizontal: 13, paddingVertical: 9, alignSelf: 'flex-start' },
  teaserText: { fontSize: 13.5, color: '#101828', fontWeight: '500' },
  teaserVoice: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#F2F6F9', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 9, alignSelf: 'flex-start' },
  playCircle: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#4EA854', alignItems: 'center', justifyContent: 'center' },
  waveRow: { flexDirection: 'row', alignItems: 'center', gap: 2.5, height: 22 },
  waveBar: { width: 2.5, borderRadius: 1.5 },
  voiceDur: { fontSize: 11, fontWeight: '700', color: '#475569' },
});
