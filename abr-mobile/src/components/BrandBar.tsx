import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Bell } from 'lucide-react-native';
import { BRAND_GOLD, BRAND_NAVY, LOGO_IVORY, Wordmark } from '../brand/Logo';
import { useLanguage } from '../i18n/LanguageProvider';
import { isUnseen, loadNotifications } from '../lib/notifications';
import { radius } from '../theme/layout';
import { Tappable } from './Tappable';

/** Navy bar over the four main tabs, with the ABR letters and the notifications. */
export function BrandBar() {
  const { s } = useLanguage();
  const router = useRouter();
  const [hasUnseen, setHasUnseen] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadNotifications().then(
        ({ notifications, seen }) => setHasUnseen(notifications.some((item) => isUnseen(item, seen))),
        () => {} // The notifications screen itself reports connection problems
      );
    }, [])
  );

  return (
    <View style={styles.bar}>
      <View style={styles.side} />
      <View accessible accessibilityRole="header" accessibilityLabel="ABR">
        <Wordmark height={38} />
      </View>
      <Tappable
        onPress={() => router.push('/notifications')}
        accessibilityLabel={hasUnseen ? s.notifications.unread : s.notifications.title}
        style={styles.side}
      >
        <Bell size={24} color={LOGO_IVORY} strokeWidth={1.8} />
        {hasUnseen && <View style={styles.dot} />}
      </Tappable>
    </View>
  );
}

const styles = StyleSheet.create({
  // The bell is on the right in both languages, like the bottom bar's order
  bar: {
    direction: 'ltr',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 60,
    paddingHorizontal: 10,
    backgroundColor: BRAND_NAVY,
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
  },
  side: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  dot: {
    position: 'absolute',
    top: 11,
    right: 12,
    width: 10,
    height: 10,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: BRAND_NAVY,
    backgroundColor: BRAND_GOLD,
  },
});
