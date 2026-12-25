import { Image, ImageStyle, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { BookOpen } from 'lucide-react-native';
import { radius } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';

interface Props {
  uri?: string | null;
  /** Set the width; the height follows, as covers are always shown whole at 2:3. */
  style?: StyleProp<ViewStyle>;
  iconSize?: number;
}

export function Cover({ uri, style, iconSize = 30 }: Props) {
  const { theme } = useTheme();
  if (uri) return <Image source={{ uri }} style={[styles.cover as ImageStyle, style as StyleProp<ImageStyle>]} />;
  return (
    <View style={[styles.cover, styles.placeholder, { backgroundColor: theme.surfaceContainerHigh }, style]}>
      <BookOpen size={iconSize} color={theme.accentText} strokeWidth={1.5} />
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { aspectRatio: 2 / 3, borderRadius: radius.sm },
  placeholder: { justifyContent: 'center', alignItems: 'center' },
});
