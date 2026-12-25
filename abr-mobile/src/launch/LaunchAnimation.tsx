import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { T } from '../components/T';
import { useLanguage } from '../i18n/LanguageProvider';
import { darkTheme } from '../theme/colors';
import { BOOK_DASH, BOOK_PATH, LETTERS_PATH, LOGO_HEIGHT, LOGO_WIDTH } from './logoPaths';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const DRAW_MS = 1100;
const FILL_DELAY_MS = 850;
const LETTERS_DELAY_MS = 1150;
const LEAVE_DELAY_MS = 2300;

/**
 * Plays over the app when it opens: the quill and book are drawn in gold, the name
 * and tagline follow, then it all lifts away. Always navy, to match the system splash
 * screen shown just before it.
 */
export function LaunchAnimation({ onDone }: { onDone: () => void }) {
  const { s } = useLanguage();
  const draw = useSharedValue(0);
  const fill = useSharedValue(0);
  const letters = useSharedValue(0);
  const leave = useSharedValue(0);

  useEffect(() => {
    draw.value = withTiming(1, { duration: DRAW_MS, easing: Easing.inOut(Easing.cubic) });
    fill.value = withDelay(FILL_DELAY_MS, withTiming(1, { duration: 450 }));
    letters.value = withDelay(LETTERS_DELAY_MS, withTiming(1, { duration: 550, easing: Easing.out(Easing.cubic) }));
    leave.value = withDelay(
      LEAVE_DELAY_MS,
      withTiming(1, { duration: 450, easing: Easing.in(Easing.cubic) }, () => scheduleOnRN(onDone))
    );
  }, [draw, fill, leave, letters, onDone]);

  const outline = useAnimatedProps(() => ({ strokeDashoffset: BOOK_DASH * (1 - draw.value) }));
  const bookFill = useAnimatedProps(() => ({ fillOpacity: fill.value }));
  const lettersFill = useAnimatedProps(() => ({ fillOpacity: letters.value }));
  const tagline = useAnimatedStyle(() => ({
    opacity: letters.value,
    transform: [{ translateY: 14 * (1 - letters.value) }],
  }));
  const screen = useAnimatedStyle(() => ({ opacity: 1 - leave.value }));
  const logo = useAnimatedStyle(() => ({ transform: [{ scale: 1 + leave.value * 0.18 }] }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.screen, screen]}>
      <Animated.View style={logo}>
        <Svg width={LOGO_WIDTH} height={LOGO_HEIGHT} viewBox={`-2 -2 ${LOGO_WIDTH + 4} ${LOGO_HEIGHT + 4}`}>
          <AnimatedPath d={BOOK_PATH} fill={darkTheme.secondary} fillRule="evenodd" animatedProps={bookFill} />
          <AnimatedPath
            d={BOOK_PATH}
            fill="none"
            stroke={darkTheme.secondary}
            strokeWidth={1.4}
            strokeDasharray={[BOOK_DASH, BOOK_DASH]}
            animatedProps={outline}
          />
          <AnimatedPath d={LETTERS_PATH} fill={darkTheme.secondary} fillRule="evenodd" animatedProps={lettersFill} />
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.tagline, tagline]}>
        <View style={styles.rule} />
        <T align="center" style={{ color: darkTheme.onSurfaceVariant }}>
          {s.appTagline}
        </T>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: darkTheme.background, alignItems: 'center', justifyContent: 'center' },
  tagline: { alignSelf: 'stretch', marginTop: 28 },
  rule: { width: 48, height: 1, alignSelf: 'center', backgroundColor: darkTheme.secondary, marginBottom: 16 },
});
