import { PixelRatio, TextStyle } from 'react-native';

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

// Android cuts off whatever leaves the text's box, and Nastaliq letters leave it: they
// rise above and drop below what the font itself declares (all in multiples of the size).
// - Below, the line height makes room, because Android may cut into bottom padding when
//   sizes round unevenly.
// - Above, padding is safe.
const FONT_ASCENT = 1.904;
const FONT_DESCENT = 0.596;
const REACH = {
  regular: { above: 2.09, below: 0.65 },
  bold: { above: 2.28, below: 0.73 },
};
// Space a line takes up in the layout. The rest is given back as negative margins.
const URDU_LINE_SPACE = 2.2;

const MAX_TEXT_SCALE = 1.4;

/**
 * The phone's text size setting. These styles apply it themselves, so text that uses
 * them must have allowFontScaling={false}: from Android 14 on, the system enlarges big
 * numbers less than small ones, so line heights fall behind the letters and cut them.
 */
const scaled = (size: number) => size * Math.min(PixelRatio.getFontScale(), MAX_TEXT_SCALE);

export const urduTextStyle = (size: number, fontFamily: string): TextStyle => {
  const fontSize = scaled(size);
  const { above, below } = /[67]00/.test(fontFamily) ? REACH.bold : REACH.regular;
  // Extra line height is split evenly above and below the letters
  const extra = below - FONT_DESCENT;
  const lineHeight = FONT_ASCENT + FONT_DESCENT + 2 * extra;
  const paddingTop = Math.ceil(fontSize * (above - FONT_ASCENT - extra));
  const giveBack = Math.floor((fontSize * (lineHeight - URDU_LINE_SPACE)) / 2);
  return {
    fontFamily,
    fontSize,
    lineHeight: Math.ceil(fontSize * lineHeight),
    paddingTop,
    marginTop: -paddingTop - giveBack,
    marginBottom: -giveBack,
  };
};

const latinTextStyle = (variant: TextVariant): TextStyle => {
  const fontSize = scaled(SIZES[variant].latin);
  return { fontFamily: LATIN_FONTS[variant], fontSize, lineHeight: Math.ceil(fontSize * 1.45) };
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
