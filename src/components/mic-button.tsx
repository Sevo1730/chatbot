import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import type { SttPhase } from '@/hooks/use-stt';

export function MicButton({
  phase,
  disabled,
  onPress,
}: {
  phase: SttPhase;
  disabled?: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const icon = phase === 'recording' ? '⏹' : phase === 'transcribing' ? '⏳' : '🎤';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || phase === 'transcribing'}
      style={[
        styles.btn,
        {
          backgroundColor: phase === 'recording' ? '#d9534f' : theme.backgroundElement,
          opacity: disabled ? 0.4 : 1,
        },
      ]}>
      <ThemedText>{icon}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
