import { useCallback, useEffect, useState } from 'react';

import { EMBED_MODEL } from '@/constants/model';
import sampleData from '@/data/sample-knowledge.json';
import { entriesFromJson } from '@/services/ingest';
import { downloadModel, isDownloaded } from '@/services/model-download';
import { ingestEntries, retrieve } from '@/services/rag';
import { clearChunks, countChunks } from '@/services/vector-store';

export type EmbedStatus = 'checking' | 'absent' | 'downloading' | 'ready' | 'error';

const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function useRag() {
  const [enabled, setEnabled] = useState(false);
  const [embedStatus, setEmbedStatus] = useState<EmbedStatus>('checking');
  const [progress, setProgress] = useState(0);
  const [chunks, setChunks] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    isDownloaded(EMBED_MODEL.filename, EMBED_MODEL.approxBytes).then((yes) =>
      setEmbedStatus(yes ? 'ready' : 'absent'),
    );
    countChunks().then(setChunks).catch(() => {});
  }, []);

  const downloadEmbed = useCallback(async () => {
    setEmbedStatus('downloading');
    setProgress(0);
    setError(null);
    try {
      await downloadModel(EMBED_MODEL.url, EMBED_MODEL.filename, EMBED_MODEL.approxBytes, setProgress);
      setEmbedStatus('ready');
    } catch (e) {
      setError(msg(e));
      setEmbedStatus('error');
    }
  }, []);

  const ingestSample = useCallback(async () => {
    if (embedStatus !== 'ready') {
      setError('Download the embedding model first.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await clearChunks();
      await ingestEntries(entriesFromJson(sampleData, 'sample-travel'));
      setChunks(await countChunks());
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  }, [embedStatus]);

  return {
    enabled,
    toggle: () => setEnabled((v) => !v),
    embedStatus,
    progress,
    chunks,
    busy,
    error,
    downloadEmbed,
    ingestSample,
    retrieve,
  };
}
