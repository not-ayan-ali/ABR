import { ReactNode, useEffect } from 'react';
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
import { LOGO_IVORY } from '../brand/Logo';
import {
  BOOK,
  BOOK_PAGES,
  FEATHER,
  LETTER_R,
  LETTERS_AB,
  LOGO_HEIGHT,
  LOGO_WIDTH,
  RING_BOTTOM,
  RING_BOTTOM_LENGTH,
  RING_TOP,
  RING_TOP_LENGTH,
} from '../brand/logoPaths';
import { T } from '../components/T';
import { useLanguage } from '../i18n/LanguageProvider';
import { darkTheme } from '../theme/colors';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const LOGO_SIZE = 230;
const LOGO_BOX = { width: LOGO_SIZE, height: (LOGO_SIZE * LOGO_HEIGHT) / LOGO_WIDTH };
const GOLD = darkTheme.secondary;
const easeOut = Easing.out(Easing.cubic);

// When each part starts, in milliseconds
const BOOK_AT = 350;
const LETTERS_AT = 750;
const FEATHER_AT = 1150;
const TAGLINE_AT = 1450;
const LEAVE_AT = 2700;

/**
 * Plays over the app when it opens: the ring of the logo is drawn, the book, letters
 * and quill settle into it, the tagline follows, then it all lifts away. Always navy,
 * to match the system splash screen shown just before it.
 */
export function LaunchAnimation({ onDone }: { onDone: () => void }) {
  const { s } = useLanguage();
  const ring = useSharedValue(0);
  const book = useSharedValue(0);
  const letters = useSharedValue(0);
  const feather = useSharedValue(0);
  const tagline = useSharedValue(0);
  const leave = useSharedValue(0);

  useEffect(() => {
    ring.value = withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.cubic) });
    book.value = withDelay(BOOK_AT, withTiming(1, { duration: 650, easing: easeOut }));
    letters.value = withDelay(LETTERS_AT, withTiming(1, { duration: 650, easing: easeOut }));
    feather.value = withDelay(FEATHER_AT, withTiming(1, { duration: 700, easing: easeOut }));
    tagline.value = withDelay(TAGLINE_AT, withTiming(1, { duration: 600, easing: easeOut }));
    leave.value = withDelay(
      LEAVE_AT,
      withTiming(1, { duration: 450, easing: Easing.in(Easing.cubic) }, () => scheduleOnRN(onDone))
    );
  }, [book, feather, leave, letters, onDone, ring, tagline]);

  const ringTop = useAnimatedProps(() => ({
    strokeDashoffset: RING_TOP_LENGTH * (1 - ring.value),
    fillOpacity: Math.max(ring.value * 3 - 2, 0),
  }));
  const ringBottom = useAnimatedProps(() => ({
    strokeDashoffset: RING_BOTTOM_LENGTH * (1 - ring.value),
    fillOpacity: Math.max(ring.value * 3 - 2, 0),
  }));
  const bookIn = useAnimatedStyle(() => ({
    opacity: book.value,
    transform: [{ translateY: 16 * (1 - book.value) }],
  }));
  const lettersIn = useAnimatedStyle(() => ({
    opacity: letters.value,
    transform: [{ translateY: -12 * (1 - letters.value) }],
  }));
  const featherIn = useAnimatedStyle(() => ({
    opacity: feather.value,
    transform: [{ translateX: 34 * (1 - feather.value) }, { translateY: -44 * (1 - feather.value) }],
  }));
  const taglineIn = useAnimatedStyle(() => ({
    opacity: tagline.value,
    transform: [{ translateY: 14 * (1 - tagline.value) }],
  }));
  const screen = useAnimatedStyle(() => ({ opacity: 1 - leave.value }));
  const logo = useAnimatedStyle(() => ({ transform: [{ scale: 1 + leave.value * 0.18 }] }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.screen, screen]}>
      <Animated.View style={logo}>
        <LogoLayer>
          <AnimatedPath
            d={RING_TOP}
            fill={LOGO_IVORY}
            stroke={LOGO_IVORY}
            strokeWidth={2.5}
            strokeDasharray={[RING_TOP_LENGTH, RING_TOP_LENGTH]}
            animatedProps={ringTop}
          />
          <AnimatedPath
            d={RING_BOTTOM}
            fill={GOLD}
            stroke={GOLD}
            strokeWidth={2.5}
            strokeDasharray={[RING_BOTTOM_LENGTH, RING_BOTTOM_LENGTH]}
            animatedProps={ringBottom}
          />
        </LogoLayer>
        <Animated.View style={[styles.layer, bookIn]}>
          <LogoLayer>
            <Path d={BOOK} fill={LOGO_IVORY} fillRule="evenodd" />
            <Path d={BOOK_PAGES} fill={GOLD} fillRule="evenodd" />
          </LogoLayer>
        </Animated.View>
        <Animated.View style={[styles.layer, lettersIn]}>
          <LogoLayer>
            <Path d={LETTERS_AB} fill={LOGO_IVORY} fillRule="evenodd" />
            <Path d={LETTER_R} fill={GOLD} fillRule="evenodd" />
          </LogoLayer>
        </Animated.View>
        <Animated.View style={[styles.layer, featherIn]}>
          <LogoLayer>
            <Path d={FEATHER} fill={GOLD} fillRule="evenodd" />
          </LogoLayer>
        </Animated.View>
      </Animated.View>
      <Animated.View style={[styles.tagline, taglineIn]}>
        <View style={styles.rule} />
        <T variant="heading" align="center" style={{ color: darkTheme.onSurfaceVariant }}>
          {s.appTagline}
        </T>
      </Animated.View>
    </Animated.View>
  );
}

// The moving parts are separate layers: moving a group inside one drawing leaves it
// short of its place on Android.
function LogoLayer({ children }: { children: ReactNode }) {
  return (
    <Svg {...LOGO_BOX} viewBox={`-6 -6 ${LOGO_WIDTH + 12} ${LOGO_HEIGHT + 12}`}>
      {children}
    </Svg>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', top: 0, left: 0 },
  screen: { backgroundColor: darkTheme.background, alignItems: 'center', justifyContent: 'center' },
  tagline: { alignSelf: 'stretch', marginTop: 28 },
  rule: { width: 48, height: 1, alignSelf: 'center', backgroundColor: GOLD, marginBottom: 16 },
});
