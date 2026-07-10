import { useCallback, useEffect, useState } from 'react';

import { EMBED_MODEL, MODEL } from '@/constants/model';
import { deleteStaleModels, downloadModel, isDownloaded } from '@/services/model-download';

export type ModelStatus = 'checking' | 'absent' | 'downloading' | 'ready' | 'error';

export function useModel() {
  const [status, setStatus] = useState<ModelStatus>('checking');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Хуучин model (ж: 3B)-ыг устгаад, одоогийнх татагдсан эсэхийг шалгана.
    // Chat + embed model хоёуланг үлдээнэ.
    deleteStaleModels([MODEL.filename, EMBED_MODEL.filename])
      .catch(() => {})
      .then(() => isDownloaded(MODEL.filename, MODEL.approxBytes))
      .then((yes) => setStatus(yes ? 'ready' : 'absent'));
  }, []);

  const download = useCallback(async () => {
    setStatus('downloading');
    setProgress(0);
    setError(null);
    try {
      await downloadModel(MODEL.url, MODEL.filename, MODEL.approxBytes, setProgress);
      setStatus('ready');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setStatus('error');
    }
  }, []);

  return { status, progress, error, download };
}
