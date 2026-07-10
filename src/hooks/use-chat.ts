import { useCallback, useRef, useState } from 'react';

import { SYSTEM_PROMPT } from '@/constants/model';
import { useModel } from '@/hooks/use-model';
import { useOnlineStatus } from '@/hooks/use-online-status';
import { useRag } from '@/hooks/use-rag';
import { streamLocalChat } from '@/services/llama';
import { buildSystemPrompt } from '@/services/rag';
import { streamRemoteChat, type ChatMessage } from '@/services/remote-chat';

export type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  tokensPerSecond?: number; // local (offline) хариултын хурд, debug
};

export function useChat() {
  const online = useOnlineStatus();
  const model = useModel();
  const rag = useRag();
  const [webEnabled, setWebEnabled] = useState(true); // online үед DuckDuckGo tool
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const seq = useRef(0);
  const nextId = () => String(++seq.current);

  const send = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || busy) return;

      const userMsg: Message = { id: nextId(), role: 'user', content: trimmed };
      const botId = nextId();
      setMessages((m) => [...m, userMsg, { id: botId, role: 'assistant', content: '' }]);
      setBusy(true);

      const onToken = (delta: string) =>
        setMessages((m) =>
          m.map((msg) => (msg.id === botId ? { ...msg, content: msg.content + delta } : msg)),
        );

      try {
        // RAG: идэвхтэй бол асуултыг retrieve хийж, олдсон context-ыг system message-д
        // залгана. Online/offline хоёуланд адил (retrieval нь үргэлж local E5).
        let systemContent = SYSTEM_PROMPT;
        if (rag.enabled && rag.embedStatus === 'ready' && rag.chunks > 0) {
          try {
            systemContent = buildSystemPrompt(await rag.retrieve(trimmed));
          } catch (e) {
            console.log('[rag] retrieve failed, using base prompt:', e);
          }
        }

        const history: ChatMessage[] = [
          { role: 'system', content: systemContent },
          ...messages.filter((m) => m.content).map((m) => ({ role: m.role, content: m.content })),
          { role: 'user', content: trimmed },
        ];

        if (online) {
          await streamRemoteChat(history, onToken, { webSearch: webEnabled });
        } else if (model.status !== 'ready') {
          onToken(
            'Offline model бэлэн биш — онлайн үедээ доорх товчоор татна уу. ' +
              '/ Download the local model while online first.',
          );
        } else {
          const { tokensPerSecond } = await streamLocalChat(history, onToken);
          setMessages((m) =>
            m.map((msg) => (msg.id === botId ? { ...msg, tokensPerSecond } : msg)),
          );
        }
      } catch (e) {
        onToken(`\n⚠️ ${e instanceof Error ? e.message : String(e)}`);
      } finally {
        setBusy(false);
      }
    },
    [busy, messages, model.status, online, rag, webEnabled],
  );

  const web = { enabled: webEnabled, toggle: () => setWebEnabled((v) => !v) };
  return { messages, send, busy, online, model, rag, web };
}
