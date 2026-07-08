import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MODEL } from '@/constants/model';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { useModel } from '@/hooks/use-model';

// Model бэлэн биш үед л харагдана. Онлайн үедээ татаад, дараа offline ажиллана.
export function DownloadGate({ model }: { model: ReturnType<typeof useModel> }) {
  const theme = useTheme();
  if (model.status === 'ready' || model.status === 'checking') return null;

  const pct = Math.round(model.progress * 100);

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      {model.status === 'downloading' ? (
        <>
          <ThemedText type="small">Downloading model… {pct}%</ThemedText>
          <View style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
            <View style={[styles.bar, { width: `${pct}%`, backgroundColor: theme.text }]} />
          </View>
        </>
      ) : (
        <>
          <ThemedText type="small">
            {model.status === 'error'
              ? `⚠️ ${model.error}`
              : 'Offline chat-д Qwen2.5 3B хэрэгтэй. / Local model needed for offline chat.'}
          </ThemedText>
          <Pressable
            onPress={model.download}
            style={[styles.btn, { backgroundColor: theme.backgroundSelected }]}>
            <ThemedText type="smallBold">
              {model.status === 'error' ? 'Retry' : `Download model (${MODEL.sizeLabel})`}
            </ThemedText>
          </Pressable>
        </>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: { margin: Spacing.three, padding: Spacing.three, borderRadius: Spacing.two, gap: Spacing.two },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  bar: { height: 8, borderRadius: 4 },
  btn: { paddingVertical: Spacing.two, borderRadius: Spacing.two, alignItems: 'center' },
});
