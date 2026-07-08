import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { WHISPER_MODEL } from '@/constants/model';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { WhisperStatus } from '@/hooks/use-stt';

// STT model бэлэн биш үед л харагдана (voice бичихэд хэрэгтэй).
export function WhisperGate({
  status,
  progress,
  error,
  onDownload,
}: {
  status: WhisperStatus;
  progress: number;
  error: string | null;
  onDownload: () => void;
}) {
  const theme = useTheme();
  if (status === 'ready' || status === 'checking') return null;

  const pct = Math.round(progress * 100);
  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      {status === 'downloading' ? (
        <>
          <ThemedText type="small">Downloading STT model… {pct}%</ThemedText>
          <View style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
            <View style={[styles.bar, { width: `${pct}%`, backgroundColor: theme.text }]} />
          </View>
        </>
      ) : (
        <>
          <ThemedText type="small">
            {status === 'error' ? `⚠️ ${error}` : '🎤 Voice input needs the STT model.'}
          </ThemedText>
          <Pressable onPress={onDownload} style={[styles.btn, { backgroundColor: theme.backgroundSelected }]}>
            <ThemedText type="smallBold">
              {status === 'error' ? 'Retry' : `Download STT model (${WHISPER_MODEL.sizeLabel})`}
            </ThemedText>
          </Pressable>
        </>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: Spacing.three, marginBottom: Spacing.two, padding: Spacing.three, borderRadius: Spacing.two, gap: Spacing.two },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  bar: { height: 8, borderRadius: 4 },
  btn: { paddingVertical: Spacing.two, borderRadius: Spacing.two, alignItems: 'center' },
});
