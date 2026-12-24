import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'reading_font_size';
const STEP = 2;
export const MIN_FONT_SIZE = 14;
export const MAX_FONT_SIZE = 28;
const DEFAULT_FONT_SIZE = 20;

const clamp = (size: number) => Math.min(Math.max(size, MIN_FONT_SIZE), MAX_FONT_SIZE);

/** Reading text size, shared by the Reading screen and Settings. */
export const useReadingFontSize = () => {
  const [fontSize, setFontSize] = useState(DEFAULT_FONT_SIZE);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((saved) => {
      const parsed = saved ? parseInt(saved, 10) : NaN;
      if (!isNaN(parsed)) setFontSize(clamp(parsed));
    });
  }, []);

  const change = useCallback(
    (delta: number) => {
      const next = clamp(fontSize + delta);
      setFontSize(next);
      AsyncStorage.setItem(STORAGE_KEY, String(next));
    },
    [fontSize]
  );

  return { fontSize, increase: () => change(STEP), decrease: () => change(-STEP) };
};
