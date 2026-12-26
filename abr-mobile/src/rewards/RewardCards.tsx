import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Flame, Trophy } from 'lucide-react-native';
import { ProgressLine } from '../components/ProgressLine';
import { T } from '../components/T';
import { Tappable } from '../components/Tappable';
import { useLanguage } from '../i18n/LanguageProvider';
import { radius } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';
import { currentStreak, dayKey, levelIndex, LEVELS } from './rewards';
import { useRewards } from './RewardsProvider';

const WEEK = [6, 5, 4, 3, 2, 1, 0]; // days ago, oldest first

/** Small streak and points badge for Home. */
export function StreakBadge() {
  const { rewards } = useRewards();
  const { theme } = useTheme();
  const { s } = useLanguage();
  const router = useRouter();
  const streak = currentStreak(rewards);

  return (
    <Tappable
      onPress={() => router.push('/rewards')}
      accessibilityLabel={`${s.rewards.streak(streak)}, ${s.rewards.points(rewards.points)}`}
      style={[styles.badge, { backgroundColor: theme.accentSoft }]}
    >
      <Flame size={17} color={theme.accentText} fill={streak > 0 ? theme.accentText : 'transparent'} />
      <T variant="label" color="accentText">
        {streak}
      </T>
      <View style={[styles.divider, { backgroundColor: theme.accentText }]} />
      <Trophy size={16} color={theme.accentText} />
      <T variant="label" color="accentText">
        {rewards.points}
      </T>
    </Tappable>
  );
}

/** Level, progress to the next one, and the last seven days. */
export function RewardSummary() {
  const { rewards } = useRewards();
  const { theme } = useTheme();
  const { s } = useLanguage();
  const level = levelIndex(rewards.points);
  const next = LEVELS[level + 1];
  const percent = next ? ((rewards.points - LEVELS[level]) / (next - LEVELS[level])) * 100 : 100;
  const streak = currentStreak(rewards);

  return (
    <View style={[styles.card, { backgroundColor: theme.surfaceContainer, borderColor: theme.outlineVariant }]}>
      <View style={styles.row}>
        <View style={[styles.medal, { backgroundColor: theme.accentSoft, borderColor: theme.secondary }]}>
          <Trophy size={24} color={theme.accentText} strokeWidth={1.7} />
        </View>
        <View style={styles.fill}>
          <T variant="caption" color="accentText" numberOfLines={1}>
            {`${s.rewards.level(level + 1)} · ${s.rewards.points(rewards.points)}`}
          </T>
          <T variant="heading" numberOfLines={1}>
            {s.rewards.levels[level]}
          </T>
        </View>
      </View>
      <ProgressLine percent={percent} style={styles.progress} />
      <T variant="caption" color="onSurfaceVariant">
        {next ? s.rewards.toNext(next - rewards.points, s.rewards.levels[level + 1]) : s.rewards.topLevel}
      </T>

      <View style={[styles.line, { backgroundColor: theme.outlineVariant }]} />
      <View style={styles.row}>
        <Flame size={22} color={theme.accentText} fill={streak > 0 ? theme.accentText : 'transparent'} />
        <T variant="label" numberOfLines={1} style={styles.fill}>
          {streak > 0 ? s.rewards.streak(streak) : s.rewards.startStreak}
        </T>
      </View>
      <View style={styles.week} importantForAccessibility="no-hide-descendants">
        {WEEK.map((daysAgo) => {
          const read = rewards.days.includes(dayKey(daysAgo));
          return (
            <View
              key={daysAgo}
              style={[
                styles.day,
                { borderColor: daysAgo === 0 || read ? theme.secondary : theme.outlineVariant },
                read && { backgroundColor: theme.secondary },
              ]}
            >
              {read && <Flame size={15} color={theme.onSecondary} fill={theme.onSecondary} />}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
  },
  divider: { width: 1, height: 16, opacity: 0.4, marginHorizontal: 4 },
  card: { padding: 18, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  fill: { flex: 1 },
  medal: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progress: { marginTop: 14, marginBottom: 8, height: 8 },
  line: { height: StyleSheet.hairlineWidth, marginVertical: 14 },
  week: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  day: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
