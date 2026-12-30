import React from 'react';
import { Text } from 'react-native';
import { Users } from 'lucide-react-native';
import { Screen, Card, EmptyState } from '../../src/components/ui';
import { forestTheme } from '../../src/theme/tokens';

export default function TrainerClientsPlaceholder() {
  return (
    <Screen theme={forestTheme}>
      <Text style={{ fontSize: 24, fontWeight: '800', color: forestTheme.ink, marginTop: 8 }}>Clients</Text>
      <Card theme={forestTheme} style={{ marginTop: 14 }}>
        <EmptyState
          icon={<Users size={24} color={forestTheme.primary} />}
          title="Roster & Invite Suite (Phase 4)"
          description="Client filtering, WhatsApp invites, health overview, progress photos, check-in feedback, and quick plan assignment arrive in Phase 4."
          theme={forestTheme}
        />
      </Card>
    </Screen>
  );
}
