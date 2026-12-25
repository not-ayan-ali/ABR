import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Sparkles, Trophy } from 'lucide-react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { T } from '../components/T';
import { useLanguage } from '../i18n/LanguageProvider';
import { radius } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';
import { useRewards } from './RewardsProvider';

const VISIBLE_MS = 2600;

/** "+10 points", or the new level, at the top of the screen for a moment. */
export function RewardToast() {
  const { earned } = useRewards();
  const { theme } = useTheme();
  const { s } = useLanguage();
  const insets = useSafeAreaInsets();
  const [hiddenId, setHiddenId] = useState(0);

  useEffect(() => {
    if (!earned) return;
    const timer = setTimeout(() => setHiddenId(earned.id), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [earned]);

  if (!earned || earned.id === hiddenId) return null;
  const Icon = earned.newLevel === null ? Sparkles : Trophy;
  const text =
    earned.newLevel === null
      ? `+${s.rewards.points(earned.points)}`
      : `${s.rewards.newLevel}: ${s.rewards.levels[earned.newLevel]}`;

  return (
    <View pointerEvents="none" style={[styles.layer, { top: insets.top + 64 }]}>
      <Animated.View
        key={earned.id}
        entering={FadeInUp.duration(350)}
        exiting={FadeOutUp.duration(250)}
        accessibilityLiveRegion="polite"
        style={[styles.toast, { backgroundColor: theme.secondary }]}
      >
        <Icon size={18} color={theme.onSecondary} />
        <T variant="label" align="center" color="onSecondary" numberOfLines={1}>
          {text}
        </T>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 46,
    paddingHorizontal: 22,
    borderRadius: radius.pill,
    boxShadow: '0px 8px 22px rgba(0, 0, 0, 0.3)',
  },
});
