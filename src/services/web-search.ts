// DuckDuckGo HTML endpoint-ээс хайлт — API key ШААРДАХГҮЙ, үнэгүй. Албан ёсны JSON API биш
// тул scrape (result__snippet-үүдийг regex-ээр авна). Хааяа хоосон/блок болж болзошгүй.
// ponytail: HTML scrape тул DDG markup өөрчлөгдвөл энэ regex-ийг шинэчилнэ.
const stripTags = (s: string) =>
  s
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();

export async function duckDuckGoSearch(query: string, maxResults = 5): Promise<string> {
  const res = await fetch(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });
  if (!res.ok) return `Search failed (HTTP ${res.status}).`;
  const html = await res.text();

  const snippets = [...html.matchAll(/class="result__snippet"[^>]*>(.*?)<\/a>/gs)]
    .map((m) => stripTags(m[1]))
    .filter(Boolean)
    .slice(0, maxResults);

  if (snippets.length === 0) return 'No results found.';
  return snippets.map((s, i) => `[${i + 1}] ${s}`).join('\n');
}
