import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../theme/ThemeProvider';
import {
  BOOK,
  BOOK_PAGES,
  FEATHER,
  LETTER_R,
  LETTERS_AB,
  LOGO_HEIGHT,
  LOGO_WIDTH,
  RING_BOTTOM,
  RING_TOP,
} from './logoPaths';

export const BRAND_NAVY = '#06132c';
/** The logo's navy parts, as drawn on a dark background. */
export const LOGO_IVORY = '#f3ead8';
const LOGO_NAVY = '#10233d';
export const BRAND_GOLD = '#dcb777';

/** The full logo. */
export function Logo({ width }: { width: number }) {
  const { theme, isDark } = useTheme();
  const ink = isDark ? LOGO_IVORY : LOGO_NAVY;
  return (
    <Svg width={width} height={(width * LOGO_HEIGHT) / LOGO_WIDTH} viewBox={`0 0 ${LOGO_WIDTH} ${LOGO_HEIGHT}`}>
      {[RING_TOP, BOOK, LETTERS_AB].map((path) => (
        <Path key={path} d={path} fill={ink} fillRule="evenodd" />
      ))}
      {[RING_BOTTOM, BOOK_PAGES, LETTER_R, FEATHER].map((path) => (
        <Path key={path} d={path} fill={theme.secondary} fillRule="evenodd" />
      ))}
    </Svg>
  );
}

const WORDMARK = { top: 126, height: 446 };

/** Only the letters ABR and the quill, in gold. */
export function Wordmark({ height }: { height: number }) {
  return (
    <Svg
      width={(height * LOGO_WIDTH) / WORDMARK.height}
      height={height}
      viewBox={`0 ${WORDMARK.top} ${LOGO_WIDTH} ${WORDMARK.height}`}
    >
      {[LETTERS_AB, LETTER_R, FEATHER].map((path) => (
        <Path key={path} d={path} fill={BRAND_GOLD} fillRule="evenodd" />
      ))}
    </Svg>
  );
}
