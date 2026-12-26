import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { radius } from '../theme/layout';

interface Props {
  index: number;
  /** The page being shown; between two whole numbers while a page turns. */
  position: SharedValue<number>;
  paper: string;
  edge: string;
  children: ReactNode;
}

/**
 * One leaf of the book. An Urdu book is bound on the right, so a leaf turns by lifting
 * its left edge and swinging over to the right.
 */
export function TurningPage({ index, position, paper, edge, children }: Props) {
  const leaf = useAnimatedStyle(() => {
    const turned = Math.min(Math.max(position.value - index, 0), 1);
    return {
      opacity: turned > 0.995 ? 0 : 1,
      transform: [{ perspective: 1800 }, { rotateY: `${turned * 90}deg` }],
    };
  });
  // The leaf darkens as it turns away from the light
  const shade = useAnimatedStyle(() => ({
    opacity: Math.min(Math.max(position.value - index, 0), 1) * 0.45,
  }));
  // The leaf above throws a shadow on this one until it is gone
  const cast = useAnimatedStyle(() => {
    const covered = Math.min(Math.max(index - position.value, 0), 1);
    return { opacity: covered * 0.5 };
  });

  return (
    <Animated.View pointerEvents="box-none" style={[styles.leaf, { backgroundColor: paper, borderColor: edge }, leaf]}>
      {children}
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.16)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.spine}
      />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, cast]}>
        <LinearGradient
          colors={['rgba(0,0,0,0.15)', 'rgba(0,0,0,0.75)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, shade]}>
        <LinearGradient
          colors={['rgba(0,0,0,0.25)', 'rgba(0,0,0,1)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </Animated.View>
  );
}

/** Edges of the pages still to come, at the left of the book. */
export function PageStack({ paper, edge }: { paper: string; edge: string }) {
  return (
    <>
      {[2, 1].map((depth) => (
        <View
          key={depth}
          style={[
            styles.leaf,
            { left: -3 * depth, top: 2 * depth, bottom: 2 * depth, backgroundColor: paper, borderColor: edge },
          ]}
        />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  leaf: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    transformOrigin: ['100%', '50%', 0],
    borderWidth: StyleSheet.hairlineWidth,
    borderTopLeftRadius: radius.md,
    borderBottomLeftRadius: radius.md,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    overflow: 'hidden',
  },
  spine: { position: 'absolute', top: 0, bottom: 0, right: 0, width: 34 },
});
