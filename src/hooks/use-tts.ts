import * as Speech from 'expo-speech';
import { useCallback, useEffect, useState } from 'react';

// Native OS TTS (expo-speech) — offline, model үгүй. Нэг үед нэг мессеж уншина.
// ponytail: тусад нь service wrapper хийсэнгүй — expo-speech аль хэдийн нимгэн.
export function useTts() {
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  useEffect(() => () => {
    Speech.stop();
  }, []); // unmount дээр зогсооно

  const toggle = useCallback(
    (id: string, text: string) => {
      Speech.stop(); // өмнөх уншилтыг үргэлж таслана
      if (speakingId === id) {
        setSpeakingId(null);
        return;
      }
      const clear = () => setSpeakingId((cur) => (cur === id ? null : cur));
      setSpeakingId(id);
      Speech.speak(text, { language: 'en', onDone: clear, onStopped: clear, onError: clear });
    },
    [speakingId],
  );

  return { speakingId, toggle };
}
