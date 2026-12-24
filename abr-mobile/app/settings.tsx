import { View, Text, Pressable, StyleSheet, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Shield, Trash2 } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TopBar } from '../src/components/TopBar';
import { useTheme } from '../src/theme/ThemeProvider';
import { typography } from '../src/theme/typography';
import { clearDeviceId, getDeviceId } from '../src/lib/deviceId';
import { useReadingFontSize } from '../src/lib/readingFontSize';
import { urduAlign } from '../src/lib/rtl';
import { supabase } from '../src/lib/supabase';

export default function SettingsScreen() {
  const router = useRouter();
  const { themeMode, setThemeMode, theme } = useTheme();
  const { fontSize, increase, decrease } = useReadingFontSize();
  const insets = useSafeAreaInsets();

  const handleDeleteData = () => {
    Alert.alert(
      'ڈیٹا حذف کریں',
      'کیا آپ واقعی اس ڈیوائس سے متعلق تمام ڈیٹا (پسندیدہ، پڑھنے کی پیش رفت، ریٹنگز اور نام) حذف کرنا چاہتے ہیں؟ یہ عمل واپس نہیں ہو سکتا۔',
      [
        { text: 'منسوخ کریں', style: 'cancel' },
        {
          text: 'حذف کریں',
          style: 'destructive',
          onPress: async () => {
            try {
              const deviceId = await getDeviceId();

              // Delete rows from Supabase matching device_id
              const { error: err1 } = await supabase.from('favorites').delete().eq('device_id', deviceId);
              const { error: err2 } = await supabase.from('reading_progress').delete().eq('device_id', deviceId);
              const { error: err3 } = await supabase.from('ratings').delete().eq('device_id', deviceId);
              const { error: err4 } = await supabase.from('readers').delete().eq('device_id', deviceId);

              if (err1 || err2 || err3 || err4) {
                throw new Error('ڈیٹا حذف کرنے میں خرابی پیش آگئی۔ براہ کرم دوبارہ کوشش کریں۔');
              }

              await AsyncStorage.removeItem('username');
              await clearDeviceId();

              // Return to Name Prompt screen
              if (router.canDismiss()) router.dismissAll();
              router.replace('/name-prompt');
            } catch (e: any) {
              Alert.alert('خرابی', e.message || 'ڈیٹا حذف کرنے میں ناکامی ہوئی۔');
            }
          }
        }
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <TopBar title="ترتیبات" />

      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: 32 + insets.bottom }]}>
        <Text style={[typography.headlineMd, { color: theme.onSurface, marginBottom: 16, textAlign: urduAlign }]}>تھیم</Text>
      
      {(['system', 'dark', 'light'] as const).map((mode) => (
        <Pressable
          key={mode}
          style={[
            styles.option,
            { borderColor: theme.outlineVariant, backgroundColor: theme.surfaceContainer },
            themeMode === mode && { borderColor: theme.secondary }
          ]}
          onPress={() => setThemeMode(mode)}
        >
          <Text style={[typography.urduMd, { color: theme.onSurface, textAlign: urduAlign }]}>
            {mode === 'system' ? 'سسٹم ڈیفالٹ' : mode === 'dark' ? 'ڈارک موڈ' : 'لائٹ موڈ'}
          </Text>
        </Pressable>
      ))}

      <View style={[styles.section, { borderColor: theme.outlineVariant }]}>
        <Text style={[typography.headlineMd, { color: theme.onSurface, marginBottom: 12, textAlign: urduAlign }]}>حروف کا سائز</Text>
        <Text
          style={[typography.bodyLg, { color: theme.onSurface, fontSize, lineHeight: fontSize * 2, textAlign: 'center' }]}
        >
          یہ پڑھنے کے متن کا نمونہ ہے۔
        </Text>
        <View style={styles.sizeRow}>
          <Pressable
            onPress={decrease}
            accessibilityRole="button"
            accessibilityLabel="حروف چھوٹے کریں"
            style={[styles.sizeButton, { borderColor: theme.secondary }]}
          >
            <Text style={[typography.labelMd, { color: theme.secondary }]}>A-</Text>
          </Pressable>
          <Text style={[typography.labelMd, { color: theme.onSurface }]}>{fontSize}</Text>
          <Pressable
            onPress={increase}
            accessibilityRole="button"
            accessibilityLabel="حروف بڑے کریں"
            style={[styles.sizeButton, { borderColor: theme.secondary }]}
          >
            <Text style={[typography.labelMd, { color: theme.secondary }]}>A+</Text>
          </Pressable>
        </View>
      </View>

      <View style={[styles.section, { borderColor: theme.outlineVariant }]}>
        <Text style={[typography.headlineMd, { color: theme.onSurface, marginBottom: 12, textAlign: urduAlign }]}>معلومات</Text>
        <Text style={[typography.bodyMd, { color: theme.onSurfaceVariant, marginBottom: 8, textAlign: urduAlign }]}>
          ABR (Urdu Serialized Novel Reader) v{Constants.expoConfig?.version}
        </Text>
        <Text style={[typography.bodyMd, { color: theme.onSurfaceVariant, textAlign: urduAlign }]}>
          پریمیم اردو ناولز کا بہترین مجموعہ۔ جملہ حقوق محفوظ ہیں۔
        </Text>
      </View>

      <View style={[styles.section, { borderColor: theme.outlineVariant }]}>
        <Text style={[typography.headlineMd, { color: theme.onSurface, marginBottom: 12, textAlign: urduAlign }]}>پرائیویسی</Text>
        <Pressable
          style={[styles.policyButton, { borderColor: theme.secondary, backgroundColor: theme.surfaceContainerLow }]}
          onPress={() => router.push('/privacy')}
        >
          <Shield size={20} color={theme.secondary} />
          <Text style={[typography.urduMd, { color: theme.onSurface, marginStart: 8 }]}>پرائیویسی پالیسی</Text>
        </Pressable>
      </View>

      <View style={[styles.section, { borderColor: theme.outlineVariant }]}>
        <Text style={[typography.headlineMd, { color: theme.onSurface, marginBottom: 12, textAlign: urduAlign }]}>ڈیٹا مینجمنٹ</Text>
        <Pressable
          style={[styles.deleteButton, { borderColor: theme.error, backgroundColor: theme.surfaceContainerLow }]}
          onPress={handleDeleteData}
        >
          <Trash2 size={20} color={theme.error} />
          <Text style={[typography.urduMd, { color: theme.error, marginStart: 8 }]}>میرا ڈیٹا حذف کریں</Text>
        </Pressable>
      </View>
    </ScrollView>
  </View>
);
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 16 },
  option: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 6, borderWidth: 1, marginBottom: 12 },
  section: { marginTop: 24, padding: 16, borderRadius: 6, borderWidth: 1 },
  sizeRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 24, marginTop: 12 },
  sizeButton: { width: 56, height: 48, borderRadius: 4, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  policyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 6,
    borderWidth: 1,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 6,
    borderWidth: 1,
  }
});
