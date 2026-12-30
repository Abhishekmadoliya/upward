import React from 'react';
import { Text } from 'react-native';
import { Target } from 'lucide-react-native';
import { Screen, Card, EmptyState } from '../../src/components/ui';
import { forestTheme } from '../../src/theme/tokens';

export default function TrainerLeadsPlaceholder() {
  return (
    <Screen theme={forestTheme}>
      <Text style={{ fontSize: 24, fontWeight: '800', color: forestTheme.ink, marginTop: 8 }}>Website Leads</Text>
      <Card theme={forestTheme} style={{ marginTop: 14 }}>
        <EmptyState
          icon={<Target size={24} color={forestTheme.primary} />}
          title="Inbound Leads Pipeline (Phase 4)"
          description="Website inquiries, status pills, 1-tap WhatsApp follow-up, and Send Invite conversion arrive in Phase 4."
          theme={forestTheme}
        />
      </Card>
    </Screen>
  );
}
