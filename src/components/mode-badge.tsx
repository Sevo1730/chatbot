import { StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useOnlineStatus } from '@/hooks/use-online-status';

export function ModeBadge() {
  const online = useOnlineStatus();
  return (
    <ThemedView type="backgroundElement" style={styles.badge}>
      <ThemedText type="small">{online ? '🌐 Online (API)' : '📴 Offline (Local)'}</ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: 999,
  },
});
