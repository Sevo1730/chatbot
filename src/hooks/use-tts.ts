import * as Speech from 'expo-speech';
import { useCallback, useEffect, useState } from 'react';

// Native OS TTS (expo-speech) — offline, model үгүй. Нэг үед нэг мессеж уншина.
// ponytail: тусад нь service wrapper хийсэнгүй — expo-speech аль хэдийн нимгэн.
export function useTts() {
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  useEffect(() => () => {
    Speech.stop();
  }, []); // unmount дээр зогсооно

  // Үргэлж уншина (auto-speak-д). Өмнөх уншилтыг таслаад шинээр эхэлнэ.
  const speak = useCallback((id: string, text: string) => {
    Speech.stop();
    const clear = () => setSpeakingId((cur) => (cur === id ? null : cur));
    setSpeakingId(id);
    Speech.speak(text, { language: 'en', onDone: clear, onStopped: clear, onError: clear });
  }, []);

  // Товчны: уншиж байвал зогсоо, эс бол унш.
  const toggle = useCallback(
    (id: string, text: string) => {
      if (speakingId === id) {
        Speech.stop();
        setSpeakingId(null);
      } else {
        speak(id, text);
      }
    },
    [speakingId, speak],
  );

  return { speakingId, speak, toggle };
}
