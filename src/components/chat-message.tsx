import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Message } from '@/hooks/use-chat';

export function ChatMessage({
  message,
  speaking,
  onSpeak,
}: {
  message: Message;
  speaking?: boolean;
  onSpeak?: () => void;
}) {
  const theme = useTheme();
  const mine = message.role === 'user';
  const canSpeak = !mine && !!message.content && !!onSpeak;
  return (
    <View
      style={[
        styles.bubble,
        {
          alignSelf: mine ? 'flex-end' : 'flex-start',
          backgroundColor: mine ? theme.backgroundSelected : theme.backgroundElement,
        },
      ]}>
      <ThemedText>{message.content || '…'}</ThemedText>
      <View style={styles.footer}>
        {message.tokensPerSecond !== undefined && (
          <ThemedText type="small" themeColor="textSecondary">
            {message.tokensPerSecond.toFixed(1)} tok/s
          </ThemedText>
        )}
        {canSpeak && (
          <Pressable onPress={onSpeak} hitSlop={8}>
            <ThemedText type="small">{speaking ? '⏹ Stop' : '🔊 Speak'}</ThemedText>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    maxWidth: '85%',
    marginVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.three,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
    marginTop: Spacing.one,
  },
});
