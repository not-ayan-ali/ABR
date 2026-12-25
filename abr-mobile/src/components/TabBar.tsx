import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Heart, Home, LucideIcon, Search, User } from 'lucide-react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '../i18n/LanguageProvider';
import { radius } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';
import { TourTarget, TourStepId } from '../tour/TourProvider';
import { T } from './T';
import { Tappable } from './Tappable';

type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];
type TabName = 'index' | 'search' | 'favorites' | 'profile';

const ICONS: Record<TabName, LucideIcon> = { index: Home, search: Search, favorites: Heart, profile: User };
const TOUR_STEPS: Partial<Record<TabName, TourStepId>> = {
  search: 'search',
  favorites: 'favorites',
  profile: 'profile',
};

/** Floating bar. Home is on the left in both languages. */
export function TabBar({ state, navigation }: TabBarProps) {
  const { theme } = useTheme();
  const { s } = useLanguage();
  const insets = useSafeAreaInsets();
  const labels: Record<TabName, string> = {
    index: s.tabs.home,
    search: s.tabs.search,
    favorites: s.tabs.favorites,
    profile: s.tabs.profile,
  };

  return (
    <View style={{ backgroundColor: theme.background, paddingBottom: insets.bottom + 10, paddingTop: 6 }}>
      <View style={[styles.bar, { backgroundColor: theme.surfaceContainer, borderColor: theme.outlineVariant }]}>
        {state.routes.map((route, index) => {
          const name = route.name as TabName;
          const focused = state.index === index;
          const tab = (
            <Tab
              icon={ICONS[name]}
              label={labels[name]}
              focused={focused}
              onPress={() => {
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
              }}
            />
          );
          const step = TOUR_STEPS[name];
          return step ? (
            <TourTarget key={route.key} id={step} style={styles.slot}>
              {tab}
            </TourTarget>
          ) : (
            <View key={route.key} style={styles.slot}>
              {tab}
            </View>
          );
        })}
      </View>
    </View>
  );
}

interface TabProps {
  icon: LucideIcon;
  label: string;
  focused: boolean;
  onPress: () => void;
}

function Tab({ icon: Icon, label, focused, onPress }: TabProps) {
  const { theme } = useTheme();
  const active = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    active.value = withSpring(focused ? 1 : 0, { damping: 20, stiffness: 240 });
  }, [active, focused]);
  const pill = useAnimatedStyle(() => ({
    opacity: active.value,
    transform: [{ scaleX: 0.5 + active.value * 0.5 }],
  }));

  return (
    <Tappable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: focused }}
      style={styles.tab}
    >
      <View style={styles.iconBox}>
        <Animated.View style={[styles.pill, { backgroundColor: theme.accentSoft }, pill]} />
        <Icon size={21} color={focused ? theme.accentText : theme.onSurfaceVariant} strokeWidth={focused ? 2.2 : 1.6} />
      </View>
      <T
        variant="caption"
        align="center"
        numberOfLines={1}
        color={focused ? 'accentText' : 'onSurfaceVariant'}
        style={styles.tabLabel}
      >
        {label}
      </T>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  bar: {
    direction: 'ltr',
    flexDirection: 'row',
    marginHorizontal: 16,
    padding: 6,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  slot: { flex: 1 },
  tab: { paddingTop: 4, paddingBottom: 4 },
  tabLabel: { alignSelf: 'stretch' },
  iconBox: { height: 32, alignItems: 'center', justifyContent: 'center' },
  pill: { position: 'absolute', width: 56, height: 32, borderRadius: radius.pill },
});
