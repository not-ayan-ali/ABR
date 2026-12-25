import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '../src/components/Button';
import { T } from '../src/components/T';
import { useLanguage } from '../src/i18n/LanguageProvider';

export default function NotFoundScreen() {
  const { s } = useLanguage();
  const router = useRouter();

  return (
    <View style={styles.container}>
      <T variant="heading" align="center">
        {s.notFound.title}
      </T>
      <Button label={s.notFound.home} onPress={() => router.replace('/(tabs)')} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 32, gap: 24 },
});
