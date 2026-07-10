import { requestRecordingPermissionsAsync, useAudioStream } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';

import { WHISPER_MODEL } from '@/constants/model';
import { downloadModel, isDownloaded } from '@/services/model-download';
import { transcribePcm } from '@/services/whisper';

export type WhisperStatus = 'checking' | 'absent' | 'downloading' | 'ready' | 'error';
export type SttPhase = 'idle' | 'recording' | 'transcribing';

const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

// srcRate → 16kHz линейн resample + chunk-уудыг нэгтгэнэ. Микрофоны бодит rate
// (ихэвчлэн 44.1/48kHz) 16kHz-аас зөрдөг тул whisper-т өгөхийн өмнө заавал хөрвүүлнэ.
function concatResample(chunks: Float32Array[], srcRate: number, dstRate: number): Float32Array {
  const total = chunks.reduce((n, c) => n + c.length, 0);
  const src = new Float32Array(total);
  let o = 0;
  for (const c of chunks) {
    src.set(c, o);
    o += c.length;
  }
  if (srcRate === dstRate || total === 0) return src;
  const ratio = dstRate / srcRate;
  const out = new Float32Array(Math.floor(total * ratio));
  for (let i = 0; i < out.length; i++) {
    const t = i / ratio;
    const i0 = Math.floor(t);
    const i1 = Math.min(i0 + 1, total - 1);
    out[i] = src[i0] * (1 - (t - i0)) + src[i1] * (t - i0);
  }
  return out;
}

export function useStt(onText: (text: string) => void) {
  const [status, setStatus] = useState<WhisperStatus>('checking');
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<SttPhase>('idle');
  const [error, setError] = useState<string | null>(null);

  const chunks = useRef<Float32Array[]>([]);
  const srcRate = useRef(16000);

  // ponytail: mono гэж үзнэ (channels: 1 хүссэн). Stereo ирвэл interleave задлах хэрэгтэй болно.
  const onBuffer = useCallback((b: { data: ArrayBuffer; sampleRate: number }) => {
    chunks.current.push(new Float32Array(b.data.slice(0)));
    srcRate.current = b.sampleRate;
  }, []);

  const { stream } = useAudioStream({ sampleRate: 16000, channels: 1, encoding: 'float32', onBuffer });

  useEffect(() => {
    isDownloaded(WHISPER_MODEL.filename, WHISPER_MODEL.approxBytes).then((yes) =>
      setStatus(yes ? 'ready' : 'absent'),
    );
  }, []);

  const downloadWhisper = useCallback(async () => {
    setStatus('downloading');
    setProgress(0);
    setError(null);
    try {
      await downloadModel(WHISPER_MODEL.url, WHISPER_MODEL.filename, WHISPER_MODEL.approxBytes, setProgress);
      setStatus('ready');
    } catch (e) {
      setError(msg(e));
      setStatus('error');
    }
  }, []);

  const start = useCallback(async () => {
    if (status !== 'ready') return;
    const perm = await requestRecordingPermissionsAsync();
    if (!perm.granted) {
      setError('Microphone permission denied / Микрофон эрх өгөгдсөнгүй');
      return;
    }
    chunks.current = [];
    setError(null);
    setPhase('recording');
    await stream.start();
  }, [status, stream]);

  const stop = useCallback(async () => {
    stream.stop();
    setPhase('transcribing');
    try {
      const pcm = concatResample(chunks.current, srcRate.current, 16000);
      const text = await transcribePcm(pcm);
      if (text) onText(text);
    } catch (e) {
      setError(msg(e));
    } finally {
      setPhase('idle');
    }
  }, [stream, onText]);

  return { status, progress, phase, error, downloadWhisper, start, stop };
}
