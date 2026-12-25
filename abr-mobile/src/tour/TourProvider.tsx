import { createContext, ReactNode, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TourOverlay } from './TourOverlay';

const DONE_KEY = 'abr_tour_done';

/** In the order they are shown. Steps whose part is not on screen are left out. */
const STEP_ORDER = ['featured', 'categories', 'search', 'favorites', 'profile'] as const;
export type TourStepId = (typeof STEP_ORDER)[number];

interface Target {
  view: View | null;
  content: ReactNode;
  style: StyleProp<ViewStyle>;
}

export interface TourStep {
  id: TourStepId;
  index: number;
  count: number;
  rect: { x: number; y: number; width: number; height: number };
  content: ReactNode;
  style: StyleProp<ViewStyle>;
}

/** Scrolls a step's part into view before it is highlighted. */
type Reveal = (id: TourStepId) => void;

interface TourContextType {
  targets: Map<TourStepId, Target>;
  startTour: (reveal: Reveal) => void;
}

const TourContext = createContext<TourContextType>({ targets: new Map(), startTour: () => {} });

export const useTour = () => useContext(TourContext);

export const isTourDone = async () => (await AsyncStorage.getItem(DONE_KEY)) === '1';

/** The tour plays again the next time Home opens. */
export const resetTour = () => AsyncStorage.removeItem(DONE_KEY);

const SCROLL_SETTLE_MS = 200;

const measure = (view: View) =>
  new Promise<TourStep['rect']>((resolve) =>
    view.measureInWindow((x, y, width, height) => resolve({ x, y, width, height }))
  );

/** Wraps the app: blurs it during the tour and shows the highlighted part on top. */
export function TourProvider({ children }: { children: ReactNode }) {
  const root = useRef<View>(null);
  const targets = useRef(new Map<TourStepId, Target>()).current;
  const reveal = useRef<Reveal>(() => {});
  const [steps, setSteps] = useState<TourStepId[]>([]);
  const [current, setCurrent] = useState<TourStep | null>(null);

  const finish = useCallback(() => {
    setCurrent(null);
    AsyncStorage.setItem(DONE_KEY, '1');
  }, []);

  const show = useCallback(
    async (list: TourStepId[], index: number) => {
      const id = list[index];
      reveal.current(id);
      await new Promise((resolve) => setTimeout(resolve, SCROLL_SETTLE_MS));
      const target = targets.get(id);
      if (!target?.view || !root.current) {
        finish();
        return;
      }
      const [origin, rect] = await Promise.all([measure(root.current), measure(target.view)]);
      setCurrent({
        id,
        index,
        count: list.length,
        rect: { ...rect, x: rect.x - origin.x, y: rect.y - origin.y },
        content: target.content,
        style: target.style,
      });
    },
    [finish, targets]
  );

  const startTour = useCallback(
    (revealStep: Reveal) => {
      const list = STEP_ORDER.filter((id) => targets.get(id)?.view);
      if (list.length === 0) return;
      reveal.current = revealStep;
      setSteps(list);
      show(list, 0);
    },
    [show, targets]
  );

  const next = () => {
    if (!current || current.index + 1 >= steps.length) finish();
    else show(steps, current.index + 1);
  };

  const context = useMemo(() => ({ targets, startTour }), [targets, startTour]);

  return (
    <TourContext.Provider value={context}>
      <View style={styles.fill}>
        {/* Blur needs Android 12; older phones get the dark veil only */}
        <View
          ref={root}
          collapsable={false}
          style={[styles.fill, current && styles.blurred]}
          importantForAccessibility={current ? 'no-hide-descendants' : 'auto'}
        >
          {children}
        </View>
        {current && <TourOverlay step={current} onNext={next} onSkip={finish} />}
      </View>
    </TourContext.Provider>
  );
}

/** Marks a part of the screen that the tour can highlight. */
export function TourTarget({
  id,
  style,
  children,
}: {
  id: TourStepId;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const { targets } = useTour();
  const view = useRef<View>(null);

  useLayoutEffect(() => {
    targets.set(id, { view: view.current, content: children, style });
  });
  useLayoutEffect(
    () => () => {
      targets.delete(id);
    },
    [id, targets]
  );

  return (
    <View ref={view} collapsable={false} style={style}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  blurred: { filter: [{ blur: 7 }] },
});
