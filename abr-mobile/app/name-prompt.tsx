import { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../src/theme/ThemeProvider';
import { typography } from '../src/theme/typography';
import { getDeviceId } from '../src/lib/deviceId';
import { SAVE_FAILED } from '../src/lib/messages';
import { supabase } from '../src/lib/supabase';

export default function NamePrompt() {
  const [name, setName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const router = useRouter();
  const { theme } = useTheme();

  const handleContinue = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) return;
    setErrorMsg('');
    setSaving(true);

    try {
      const deviceId = await getDeviceId();
      const { error } = await supabase.from('readers').upsert({
        device_id: deviceId,
        username: trimmedName
      });
      if (error) {
        setErrorMsg(SAVE_FAILED);
        return;
      }

      // Saved locally only after the server has it: the splash screen skips this
      // prompt as soon as a local name exists.
      await AsyncStorage.setItem('username', trimmedName);
      router.replace('/(tabs)');
    } catch (e) {
      setErrorMsg(SAVE_FAILED);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Text style={[typography.headlineMd, { color: theme.onSurface, marginBottom: 24, textAlign: 'center' }]}>
        اپنا نام درج کریں
      </Text>
      {errorMsg ? (
        <Text style={[typography.urduSm, { color: theme.error, marginBottom: 12, textAlign: 'center' }]}>
          {errorMsg}
        </Text>
      ) : null}
      <TextInput
        style={[typography.bodyMd, styles.input, { 
          color: theme.onSurface, 
          borderColor: theme.outlineVariant,
          backgroundColor: theme.surfaceContainer
        }]}
        placeholder="نام لکھیں..."
        placeholderTextColor={theme.onSurfaceVariant}
        value={name}
        onChangeText={setName}
        maxLength={40}
      />
      <Pressable 
        onPress={handleContinue}
        disabled={saving}
        style={[styles.button, { backgroundColor: theme.secondary, opacity: saving ? 0.7 : 1 }]}
      >
        <Text style={[typography.urduMd, { color: theme.onSecondary }]}>
          {saving ? 'محفوظ ہو رہا ہے...' : 'جاری رکھیں'}
        </Text>
      </Pressable>

      <Text style={[styles.policyNotice, { color: theme.onSurfaceVariant }]}>
        جاری رکھ کر آپ{' '}
        <Text 
          style={{ color: theme.secondary, textDecorationLine: 'underline' }}
          onPress={() => router.push('/privacy')}
        >
          پرائیویسی پالیسی
        </Text>
        {' '}سے اتفاق کرتے ہیں
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: 'center' },
  input: { width: '100%', paddingHorizontal: 16, minHeight: 60, borderRadius: 4, borderWidth: 1, marginBottom: 16, textAlign: 'right' },
  button: { width: '100%', padding: 10, borderRadius: 4, alignItems: 'center', marginBottom: 16 },
  policyNotice: {
    fontFamily: 'NotoNastaliqUrdu_400Regular',
    fontSize: 14,
    lineHeight: 30,
    textAlign: 'center',
  },
});
