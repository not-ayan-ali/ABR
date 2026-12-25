import { useEffect } from 'react';
import { BackHandler, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedProps,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Line, Rect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { T } from '../components/T';
import { Tappable } from '../components/Tappable';
import { useLanguage } from '../i18n/LanguageProvider';
import { radius } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';
import type { TourStep } from './TourProvider';

const AnimatedRect = Animated.createAnimatedComponent(Rect);

const FRAME_GAP = 8; // between the highlighted part and its outline
const CONNECTOR = 40; // length of the dotted line to the card
const DOTS = [1, 9]; // with round caps, these dashes are drawn as dots
const DOT_PERIOD = DOTS[0] + DOTS[1];
const EDGE = 16;
const CARD_HEIGHT = 230; // about; keeps the card on screen on short phones

interface Props {
  step: TourStep;
  onNext: () => void;
  onSkip: () => void;
}

export function TourOverlay({ step, onNext, onSkip }: Props) {
  const { theme, isDark } = useTheme();
  const { s, isRTL } = useLanguage();
  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onSkip();
      return true;
    });
    return () => subscription.remove();
  }, [onSkip]);

  // The dots travel slowly around the outline
  const travel = useSharedValue(0);
  useEffect(() => {
    travel.value = withRepeat(withTiming(-DOT_PERIOD, { duration: 900, easing: Easing.linear }), -1);
  }, [travel]);
  const travelling = useAnimatedProps(() => ({ strokeDashoffset: travel.value }));

  const { rect } = step;
  const left = Math.max(rect.x - FRAME_GAP, 4);
  const top = rect.y - FRAME_GAP;
  const right = Math.min(rect.x + rect.width + FRAME_GAP, screenWidth - 4);
  const bottom = rect.y + rect.height + FRAME_GAP;
  const cardBelow = (top + bottom) / 2 < screenHeight / 2;
  const middle = (left + right) / 2;
  const lineStart = cardBelow ? bottom : top;
  const lineEnd = cardBelow ? bottom + CONNECTOR : top - CONNECTOR;
  const cardPosition = cardBelow
    ? { top: Math.min(lineEnd, screenHeight - insets.bottom - CARD_HEIGHT) }
    : { bottom: screenHeight - lineEnd };
  const text = s.tour.steps[step.id];
  const last = step.index === step.count - 1;

  return (
    <Animated.View
      entering={FadeIn.duration(250)}
      accessibilityViewIsModal
      style={[
        StyleSheet.absoluteFill,
        styles.overlay,
        { backgroundColor: isDark ? 'rgba(4, 12, 40, 0.72)' : 'rgba(42, 36, 24, 0.5)' },
      ]}
    >
      <Animated.View key={step.id} entering={FadeIn.duration(300)} style={StyleSheet.absoluteFill}>
        {/* A sharp copy of the highlighted part, over the blurred original */}
        <View
          style={[
            styles.spotlight,
            { left, top, width: right - left, height: bottom - top, backgroundColor: theme.background },
          ]}
        />
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: rect.x,
            top: rect.y,
            width: rect.width,
            height: rect.height,
            direction: isRTL ? 'rtl' : 'ltr',
          }}
        >
          <View style={[step.style, styles.copy]}>{step.content}</View>
        </View>

        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
          <AnimatedRect
            x={left}
            y={top}
            width={right - left}
            height={bottom - top}
            rx={radius.lg}
            fill="none"
            stroke={theme.secondary}
            strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray={DOTS}
            animatedProps={travelling}
          />
          <Line
            x1={middle}
            y1={lineStart}
            x2={middle}
            y2={lineEnd}
            stroke={theme.secondary}
            strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray={DOTS}
          />
          <Circle cx={middle} cy={lineStart} r={5} fill={theme.secondary} />
        </Svg>

        <Animated.View
          entering={FadeInDown.delay(120).duration(350)}
          style={[
            styles.card,
            cardPosition,
            {
              direction: isRTL ? 'rtl' : 'ltr',
              backgroundColor: theme.surfaceContainerHigh,
              borderColor: theme.outlineVariant,
            },
          ]}
        >
          <T variant="heading" color="accentText">
            {text.title}
          </T>
          <T style={styles.cardText}>{text.text}</T>
          <View style={styles.actions}>
            <View style={styles.dots}>
              {Array.from({ length: step.count }, (_, index) => (
                <View
                  key={index}
                  style={[
                    styles.dot,
                    { backgroundColor: index === step.index ? theme.secondary : theme.outline },
                    index === step.index && styles.activeDot,
                  ]}
                />
              ))}
            </View>
            {!last && (
              <Tappable onPress={onSkip} style={styles.skip}>
                <T variant="caption" align="center" color="onSurfaceVariant" numberOfLines={1}>
                  {s.tour.skip}
                </T>
              </Tappable>
            )}
            <Button label={last ? s.tour.done : s.tour.next} onPress={onNext} style={styles.next} />
          </View>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Positions here are measured from the left, whatever the language
  overlay: { direction: 'ltr' },
  spotlight: { position: 'absolute', borderRadius: radius.lg },
  copy: { width: '100%', height: '100%', margin: 0, marginHorizontal: 0, marginBottom: 0 },
  card: {
    position: 'absolute',
    left: EDGE,
    right: EDGE,
    padding: 20,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  cardText: { marginTop: 6, marginBottom: 14 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dots: { flex: 1, flexDirection: 'row', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: radius.pill },
  activeDot: { width: 20 },
  next: { minWidth: 120, minHeight: 48 },
  skip: { minWidth: 72, minHeight: 48, justifyContent: 'center' },
});
