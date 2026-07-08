import { Link } from 'expo-router';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ChatInput } from '@/components/chat-input';
import { ChatMessage } from '@/components/chat-message';
import { DownloadGate } from '@/components/download-gate';
import { ModeBadge } from '@/components/mode-badge';
import { RagPanel } from '@/components/rag-panel';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useChat } from '@/hooks/use-chat';
import { useTts } from '@/hooks/use-tts';

export default function ChatScreen() {
  const { messages, send, busy, model, rag } = useChat();
  const tts = useTts();

  return (
    <SafeAreaView style={styles.fill} edges={['top']}>
      <View style={styles.header}>
        <ThemedText type="smallBold">Chatbot</ThemedText>
        <View style={styles.headerRight}>
          <Pressable onPress={rag.toggle}>
            <ThemedView
              type={rag.enabled ? 'backgroundSelected' : 'backgroundElement'}
              style={styles.chip}>
              <ThemedText type="small">📚 {rag.enabled ? 'RAG on' : 'RAG off'}</ThemedText>
            </ThemedView>
          </Pressable>
          <ModeBadge />
          <Link href="/settings">
            <ThemedText type="link">⚙︎</ThemedText>
          </Link>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          data={messages}
          keyExtractor={(m) => m.id}
          renderItem={({ item }) => (
            <ChatMessage
              message={item}
              speaking={tts.speakingId === item.id}
              onSpeak={() => tts.toggle(item.id, item.content)}
            />
          )}
          contentContainerStyle={styles.list}
        />
        <RagPanel rag={rag} />
        <DownloadGate model={model} />
        <ChatInput onSend={send} disabled={busy} />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  chip: { paddingHorizontal: Spacing.two, paddingVertical: Spacing.one, borderRadius: 999 },
  list: { padding: Spacing.three, gap: Spacing.one },
});