import { ScrollView, StyleSheet, View } from 'react-native';
import { BookOpenCheck, CalendarCheck, Flame, Lock, Trophy } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { T } from '../src/components/T';
import { TopBar } from '../src/components/TopBar';
import { useLanguage } from '../src/i18n/LanguageProvider';
import { RewardSummary } from '../src/rewards/RewardCards';
import { levelIndex, LEVELS, POINTS } from '../src/rewards/rewards';
import { useRewards } from '../src/rewards/RewardsProvider';
import { radius, SCREEN_PADDING } from '../src/theme/layout';
import { useTheme } from '../src/theme/ThemeProvider';

export default function RewardsScreen() {
  const { theme } = useTheme();
  const { s } = useLanguage();
  const { rewards } = useRewards();
  const insets = useSafeAreaInsets();
  const reached = levelIndex(rewards.points);

  const ways = [
    { icon: CalendarCheck, label: s.rewards.daily, points: POINTS.daily },
    { icon: BookOpenCheck, label: s.rewards.finished, points: POINTS.finished },
    { icon: Flame, label: s.rewards.week, points: POINTS.week },
  ];
  const row = [styles.row, { backgroundColor: theme.surfaceContainer, borderColor: theme.outlineVariant }];

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <TopBar title={s.rewards.title} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: 32 + insets.bottom }]}
      >
        <RewardSummary />
        <T variant="caption" color="onSurfaceVariant" align="center" style={styles.best}>
          {s.rewards.best(rewards.bestStreak)}
        </T>

        <T variant="heading" style={styles.heading}>
          {s.rewards.howTo}
        </T>
        {ways.map(({ icon: Icon, label, points }) => (
          <View key={label} style={row}>
            <Icon size={22} color={theme.accentText} strokeWidth={1.7} />
            <T style={styles.label}>{label}</T>
            <T variant="label" color="accentText">{`+${points}`}</T>
          </View>
        ))}

        <T variant="heading" style={styles.heading}>
          {s.rewards.allLevels}
        </T>
        {LEVELS.map((needed, index) => {
          const Icon = index <= reached ? Trophy : Lock;
          return (
            <View
              key={needed}
              style={[row, index === reached && { borderColor: theme.secondary, backgroundColor: theme.accentSoft }]}
            >
              <Icon size={20} color={index <= reached ? theme.accentText : theme.outline} strokeWidth={1.7} />
              <T
                variant="label"
                color={index <= reached ? 'onSurface' : 'onSurfaceVariant'}
                numberOfLines={1}
                style={styles.label}
              >
                {s.rewards.levels[index]}
              </T>
              <T variant="label" color="onSurfaceVariant">
                {needed}
              </T>
            </View>
          );
        })}
        <T variant="caption" color="onSurfaceVariant" align="center" style={styles.best}>
          {s.rewards.onPhone}
        </T>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: SCREEN_PADDING, paddingTop: 12 },
  best: { marginTop: 14 },
  heading: { marginTop: 28, marginBottom: 12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 58,
    paddingHorizontal: 18,
    paddingVertical: 6,
    marginBottom: 10,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  label: { flex: 1 },
});
