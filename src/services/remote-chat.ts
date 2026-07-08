import { fetch } from 'expo/fetch';

import { getSettings } from '@/services/settings';

export type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };

// OpenAI-compatible /v1/chat/completions, stream:true (SSE). Token бүрийг onToken-оор
// дамжуулж, бүтэн текстийг буцаана. expo/fetch нь RN дээр body stream дэмждэг тул SSE lib
// нэмэх шаардлагагүй. UTF-8-ийг stream горимоор decode хийж multibyte (Кирилл) тасрахаас сэргийлнэ.
export async function streamRemoteChat(
  messages: ChatMessage[],
  onToken: (delta: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  const { endpoint, model, apiKey } = await getSettings();
  const res = await fetch(`${endpoint.replace(/\/+$/, '')}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
    },
    body: JSON.stringify({ model, messages, stream: true }),
    signal,
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`API ${res.status}: ${body.slice(0, 200)}`);
  }

  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let full = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let nl: number;
    while ((nl = buffer.indexOf('\n')) !== -1) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (!line.startsWith('data:')) continue;
      const data = line.slice(5).trim();
      if (data === '[DONE]') return full;
      try {
        const delta = JSON.parse(data).choices?.[0]?.delta?.content;
        if (delta) {
          full += delta;
          onToken(delta);
        }
      } catch {
        // ponytail: keepalive / non-JSON мөр — алгасна
      }
    }
  }
  return full;
}
