import { Image, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface Props {
  uri?: string | null;
  /** Colour the picture fades into at the bottom. */
  fadeTo: string;
  /** Strength of that colour over the picture, 00 to ff. */
  veil?: string;
  /** Fade at the top as well, where the picture would end in a hard line. */
  fadeTop?: boolean;
}

/** A soft, out-of-focus cover used as a backdrop. Fills its parent. */
export function BlurredCover({ uri, fadeTo, veil = '66', fadeTop = false }: Props) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} blurRadius={24} resizeMode="cover" /> : null}
      <LinearGradient
        colors={fadeTop ? [fadeTo, `${fadeTo}${veil}`, fadeTo] : [`${fadeTo}${veil}`, fadeTo]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}
