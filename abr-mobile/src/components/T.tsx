import { Children, ReactNode } from 'react';
import { Platform, StyleProp, Text, TextProps, TextStyle } from 'react-native';
import { useLanguage } from '../i18n/LanguageProvider';
import type { Theme } from '../theme/colors';
import { useTheme } from '../theme/ThemeProvider';
import { isUrduText, protectSwings, rightToLeft, textStyle, TextVariant } from '../theme/typography';
import type { TextAlignment } from '../types';

interface Props extends Omit<TextProps, 'style'> {
  variant?: TextVariant;
  color?: keyof Theme;
  /** 'start' follows the app's language; 'content' follows the text's own, for Urdu prose. */
  align?: 'start' | 'content' | TextAlignment;
  style?: StyleProp<TextStyle>;
  children: ReactNode;
}

/**
 * React Native swaps 'left' and 'right' on text inside a right-to-left layout, so
 * pass the side you want to see and the layout's direction. Web does not swap.
 */
export const alignTo = (side: TextAlignment, layoutIsRTL: boolean): TextAlignment => {
  if (side === 'center' || !layoutIsRTL || Platform.OS === 'web') return side;
  return side === 'right' ? 'left' : 'right';
};

/**
 * All text in the app. Picks the Urdu or Latin font from the content, because Urdu
 * titles also appear in the English interface, and keeps Nastaliq from being cut off.
 */
export function T({ variant = 'body', color = 'onSurface', align = 'start', style, children, ...rest }: Props) {
  const { theme } = useTheme();
  const { isRTL } = useLanguage();

  const parts = Children.toArray(children);
  const plain = parts.every((part) => typeof part === 'string' || typeof part === 'number') ? parts.join('') : null;
  const urdu = plain === null ? isRTL : isUrduText(plain);

  let side: TextAlignment;
  if (align === 'start') side = isRTL ? 'right' : 'left';
  else if (align === 'content') side = urdu ? 'right' : 'left';
  else side = align;

  let content: ReactNode = children;
  if (plain !== null) {
    // Marks keep "13+" and "4.7 (120)" from being reordered in the Urdu interface
    let text = urdu ? rightToLeft(plain) : `${isRTL ? '\u200E' : ''}${plain}`;
    if (urdu && side === 'right') text = protectSwings(text);
    // Android measures Nastaliq words a little narrower than it wraps them, and then
    // hides the last word of a one-line text. Without places to wrap, it cannot.
    if (rest.numberOfLines === 1) text = text.replace(/\u200B/g, '').replace(/ /g, '\u00A0');
    content = text;
  }

  return (
    <Text
      {...rest}
      allowFontScaling={false} // textStyle applies the phone's text size
      style={[textStyle(variant, urdu), { color: theme[color], textAlign: alignTo(side, isRTL) }, style]}
    >
      {content}
    </Text>
  );
}
