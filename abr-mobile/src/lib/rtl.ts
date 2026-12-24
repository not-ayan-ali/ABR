import { I18nManager, Platform } from 'react-native';
import type { TextAlignment } from '../types';

// When RTL is forced, React Native swaps 'left' and 'right' on <Text>, so a
// literal textAlign: 'right' renders on the LEFT. Web and <TextInput> on Android
// do not swap. Go through this helper instead of hardcoding 'right' on <Text>.
const swapsSides = Platform.OS !== 'web' && I18nManager.isRTL;

export const alignTo = (side: TextAlignment): TextAlignment => {
  if (!swapsSides || side === 'center') return side;
  return side === 'right' ? 'left' : 'right';
};

/** Aligns text to the right edge of the screen, where Urdu lines begin. */
export const urduAlign = alignTo('right');
