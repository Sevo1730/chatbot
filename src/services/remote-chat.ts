import { fetch } from 'expo/fetch';

import { getSettings } from '@/services/settings';
import { duckDuckGoSearch } from '@/services/web-search';

export type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };

type ToolCall = { id: string; function: { name: string; arguments: string } };
// Tool-use үед assistant (tool_calls-той) болон tool (үр дүн) мессежүүд нэмэгддэг тул илүү сул тип.
type ApiMessage = {
  role: string;
  content: string | null;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
};

const WEB_SEARCH_TOOL = {
  type: 'function',
  function: {
    name: 'web_search',
    description:
      'Search the web for current, factual, or up-to-date information. Use when the answer may need external or recent data.',
    parameters: {
      type: 'object',
      properties: { query: { type: 'string', description: 'The search query' } },
      required: ['query'],
    },
  },
};

async function endpointInfo() {
  const { endpoint, model, apiKey } = await getSettings();
  return {
    url: `${endpoint.replace(/\/+$/, '')}/chat/completions`,
    model,
    headers: {
      'Content-Type': 'application/json',
      ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
    } as Record<string, string>,
  };
}

// SSE streaming — token бүрийг onToken-оор дамжуулж бүтэн текстийг буцаана.
// UTF-8-ийг stream горимоор decode хийж multibyte (Кирилл) тасрахаас сэргийлнэ.
async function streamCompletion(
  url: string,
  headers: Record<string, string>,
  model: string,
  messages: ApiMessage[],
  onToken: (delta: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({ model, messages, stream: true }),
    signal,
  });
  if (!res.ok) throw new Error(`API ${res.status}: ${(await res.text()).slice(0, 200)}`);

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

// webSearch идэвхтэй бол: эхлээд tool-detection (non-streaming) → модель web_search дуудвал
// DuckDuckGo-оор хайж, үр дүнг буцааж өгөөд эцсийн хариуг stream-дана. Дуудахгүй бол шууд хариу.
export async function streamRemoteChat(
  messages: ChatMessage[],
  onToken: (delta: string) => void,
  opts?: { webSearch?: boolean; signal?: AbortSignal },
): Promise<string> {
  const { url, model, headers } = await endpointInfo();
  const convo: ApiMessage[] = messages.map((m) => ({ role: m.role, content: m.content }));

  if (!opts?.webSearch) return streamCompletion(url, headers, model, convo, onToken, opts?.signal);

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({ model, messages: convo, tools: [WEB_SEARCH_TOOL], tool_choice: 'auto' }),
    signal: opts.signal,
  });
  if (!res.ok) throw new Error(`API ${res.status}: ${(await res.text()).slice(0, 200)}`);

  const msg = (await res.json()).choices?.[0]?.message as ApiMessage | undefined;
  const calls = msg?.tool_calls ?? [];

  if (calls.length === 0) {
    const content = msg?.content ?? '';
    if (content) onToken(content);
    return content;
  }

  convo.push({ role: 'assistant', content: msg?.content ?? '', tool_calls: calls });
  for (const tc of calls) {
    let result = 'Unsupported tool.';
    if (tc.function?.name === 'web_search') {
      let q = '';
      try {
        q = JSON.parse(tc.function.arguments || '{}').query ?? '';
      } catch {
        // arguments буруу JSON — хоосон query
      }
      console.log('[web] searching:', q);
      result = await duckDuckGoSearch(q).catch((e) =>
        e instanceof Error ? `Search error: ${e.message}` : 'Search error',
      );
    }
    convo.push({ role: 'tool', tool_call_id: tc.id, content: result });
  }

  return streamCompletion(url, headers, model, convo, onToken, opts.signal);
}
