import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MicButton } from '@/components/mic-button';
import { ThemedText } from '@/components/themed-text';
import { WhisperGate } from '@/components/whisper-gate';
import { Spacing } from '@/constants/theme';
import { useStt } from '@/hooks/use-stt';
import { useTheme } from '@/hooks/use-theme';

export function ChatInput({
  onSend,
  disabled,
}: {
  onSend: (text: string) => void;
  disabled?: boolean;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');

  // Transcribe хийсэн текстийг одоогийн input-д залгана (устгахгүй, засаж болно).
  const appendText = useCallback((t: string) => setText((prev) => (prev ? `${prev} ${t}` : t)), []);
  const stt = useStt(appendText);

  const submit = () => {
    const t = text.trim();
    if (!t || disabled) return;
    setText('');
    onSend(t);
  };

  return (
    <>
      <WhisperGate
        status={stt.status}
        progress={stt.progress}
        error={stt.error}
        onDownload={stt.downloadWhisper}
      />
      {/* Model бэлэн үеийн runtime алдаа (permission/transcribe) WhisperGate-д харагддаггүй тул энд. */}
      {stt.status === 'ready' && stt.error && (
        <ThemedText type="small" themeColor="textSecondary" style={styles.sttError}>
          🎤 {stt.error}
        </ThemedText>
      )}
      <View
        style={[
          styles.row,
          { borderTopColor: theme.backgroundElement, paddingBottom: insets.bottom + Spacing.two },
        ]}>
        <MicButton
          phase={stt.phase}
          disabled={stt.status !== 'ready' || disabled}
          onPress={stt.phase === 'idle' ? stt.start : stt.stop}
        />
        <TextInput
          style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
          placeholder="Type a message… / Мессеж бичих…"
          placeholderTextColor={theme.textSecondary}
          value={text}
          onChangeText={setText}
          multiline
        />
        <Pressable
          onPress={submit}
          disabled={disabled}
          style={[styles.send, { backgroundColor: theme.backgroundSelected, opacity: disabled ? 0.4 : 1 }]}>
          <ThemedText type="smallBold">➤</ThemedText>
        </Pressable>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
    padding: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    maxHeight: 120,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.four,
    fontSize: 16,
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sttError: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.one },
});
