import type { TextStyle } from 'react-native';

export type TextVariant = 'display' | 'title' | 'heading' | 'body' | 'label' | 'caption';

const SIZES: Record<TextVariant, { urdu: number; latin: number }> = {
  display: { urdu: 32, latin: 34 },
  title: { urdu: 24, latin: 26 },
  heading: { urdu: 19, latin: 20 },
  body: { urdu: 16, latin: 16 },
  label: { urdu: 15, latin: 15 },
  caption: { urdu: 12, latin: 12.5 },
};

const URDU_FONTS: Record<TextVariant, string> = {
  display: 'NotoNastaliqUrdu_700Bold',
  title: 'NotoNastaliqUrdu_700Bold',
  heading: 'NotoNastaliqUrdu_600SemiBold',
  body: 'NotoNastaliqUrdu_400Regular',
  label: 'NotoNastaliqUrdu_500Medium',
  caption: 'NotoNastaliqUrdu_400Regular',
};

const LATIN_FONTS: Record<TextVariant, string> = {
  display: 'PlayfairDisplay_700Bold',
  title: 'PlayfairDisplay_700Bold',
  heading: 'PlayfairDisplay_600SemiBold',
  body: 'Inter_400Regular',
  label: 'Inter_600SemiBold',
  caption: 'Inter_500Medium',
};

const URDU_LINE_HEIGHT = 2.2;

// Measured from the font: Nastaliq letters rise up to 2.23x the font size above the
// baseline and drop 0.68x below it, which is more than any comfortable line height.
// Android cuts off whatever leaves the text's box, so the box gets padding to hold
// the letters, and an equal negative margin so that the layout does not grow.
// Fonts split the shortfall evenly: line box = ascent 1.904 + descent 0.596, minus 0.3.
const URDU_PAD_TOP = 0.48;
const URDU_PAD_BOTTOM = 0.26;

export const urduTextStyle = (fontSize: number, fontFamily: string): TextStyle => {
  const top = Math.ceil(fontSize * URDU_PAD_TOP);
  const bottom = Math.ceil(fontSize * URDU_PAD_BOTTOM);
  return {
    fontFamily,
    fontSize,
    lineHeight: Math.ceil(fontSize * URDU_LINE_HEIGHT),
    paddingTop: top,
    marginTop: -top,
    paddingBottom: bottom,
    marginBottom: -bottom,
  };
};

const latinTextStyle = (variant: TextVariant): TextStyle => {
  const fontSize = SIZES[variant].latin;
  return { fontFamily: LATIN_FONTS[variant], fontSize, lineHeight: Math.round(fontSize * 1.45) };
};

export const isUrduText = (text: string) => /[\u0600-\u06FF]/.test(text);

/** Keeps an Urdu sentence right to left when it happens to start with a Latin word. */
export const rightToLeft = (text: string) =>
  /^[^A-Za-z\u0600-\u06FF]*[A-Za-z]/.test(text) && isUrduText(text) ? `\u200F${text}` : text;

// Words starting with kaf or gaf, and short ones ending in ye or bari ye such as سے, swing
// out past the right edge when they start a line, and Android cuts off that part.
const SWINGING_WORD = /(^|[^\S\n])(?=[’‘(•]*(?:[کگ]|[\u0600-\u06FF]{0,2}[یے](?![\u0621-\u06D3])))/g;
const INDENT = '\u00A0\u00A0';

/**
 * Gives those words room. The line can still break before the word (zero-width space),
 * but the no-break spaces stay with the word and so indent it when it starts a line.
 */
export const protectSwings = (text: string) =>
  text.replace(SWINGING_WORD, (space) => (space ? `\u200B${INDENT}` : INDENT));

export const textStyle = (variant: TextVariant, urdu: boolean): TextStyle =>
  urdu ? urduTextStyle(SIZES[variant].urdu, URDU_FONTS[variant]) : latinTextStyle(variant);

/** Font only, for text inputs: they clip a set line height, so they use the font's own. */
export const inputFont = (urdu: boolean): TextStyle => ({
  fontFamily: urdu ? 'NotoNastaliqUrdu_400Regular' : 'Inter_400Regular',
  fontSize: 16,
});
