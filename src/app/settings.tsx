import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput } from 'react-native';
import { router } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getSettings, saveSettings, type Settings } from '@/services/settings';

export default function SettingsScreen() {
  const theme = useTheme();
  const [s, setS] = useState<Settings>({ endpoint: '', model: '', apiKey: '' });

  useEffect(() => {
    getSettings().then(setS);
  }, []);

  const save = async () => {
    await saveSettings(s);
    router.back();
  };

  const field = (label: string, key: keyof Settings, secret = false) => (
    <>
      <ThemedText type="smallBold" style={styles.label}>
        {label}
      </ThemedText>
      <TextInput
        style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
        value={s[key]}
        onChangeText={(v) => setS((prev) => ({ ...prev, [key]: v }))}
        autoCapitalize="none"
        autoCorrect={false}
        secureTextEntry={secret}
        placeholderTextColor={theme.textSecondary}
      />
    </>
  );

  return (
    <ScrollView contentContainerStyle={styles.container} style={{ backgroundColor: theme.background }}>
      {field('Endpoint (OpenAI-compatible /v1)', 'endpoint')}
      {field('Model', 'model')}
      {field('API key', 'apiKey', true)}

      <Pressable onPress={save} style={[styles.save, { backgroundColor: theme.backgroundSelected }]}>
        <ThemedText type="smallBold">Save / Хадгалах</ThemedText>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: Spacing.three, gap: Spacing.two },
  label: { marginTop: Spacing.three },
  input: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.two,
    fontSize: 16,
  },
  save: {
    marginTop: Spacing.four,
    padding: Spacing.three,
    borderRadius: Spacing.two,
    alignItems: 'center',
  },
});
