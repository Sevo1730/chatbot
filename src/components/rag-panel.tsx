import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { EMBED_MODEL } from '@/constants/model';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { useRag } from '@/hooks/use-rag';

export function RagPanel({ rag }: { rag: ReturnType<typeof useRag> }) {
  const theme = useTheme();
  const btn = [styles.btn, { backgroundColor: theme.backgroundSelected }];

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <ThemedText type="smallBold">📚 Knowledge (RAG)</ThemedText>

      {rag.embedStatus === 'downloading' ? (
        <>
          <ThemedText type="small">
            Downloading embedding model… {Math.round(rag.progress * 100)}%
          </ThemedText>
          <View style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
            <View
              style={[styles.bar, { width: `${Math.round(rag.progress * 100)}%`, backgroundColor: theme.text }]}
            />
          </View>
        </>
      ) : rag.embedStatus === 'ready' ? (
        <View style={styles.row}>
          <ThemedText type="small">{rag.chunks} chunks stored</ThemedText>
          <Pressable onPress={rag.ingestSample} disabled={rag.busy} style={[...btn, rag.busy && styles.dim]}>
            <ThemedText type="smallBold">{rag.busy ? 'Ingesting…' : 'Ingest sample'}</ThemedText>
          </Pressable>
        </View>
      ) : rag.embedStatus === 'checking' ? (
        <ThemedText type="small">Checking…</ThemedText>
      ) : (
        <Pressable onPress={rag.downloadEmbed} style={btn}>
          <ThemedText type="smallBold">
            {rag.embedStatus === 'error' ? 'Retry' : `Download embedding model (${EMBED_MODEL.sizeLabel})`}
          </ThemedText>
        </Pressable>
      )}

      {rag.error && (
        <ThemedText type="small" themeColor="textSecondary">
          ⚠️ {rag.error}
        </ThemedText>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: { margin: Spacing.three, marginTop: 0, padding: Spacing.three, borderRadius: Spacing.two, gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  btn: { paddingVertical: Spacing.two, paddingHorizontal: Spacing.three, borderRadius: Spacing.two, alignItems: 'center' },
  dim: { opacity: 0.4 },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  bar: { height: 8, borderRadius: 4 },
});
