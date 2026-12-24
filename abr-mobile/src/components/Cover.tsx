import { Image, StyleProp, StyleSheet, View, ViewStyle, ImageStyle } from 'react-native';
import { BookOpen } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';

interface Props {
  uri?: string | null;
  style: StyleProp<ViewStyle>;
  iconSize?: number;
  resizeMode?: 'cover' | 'contain';
}

/** Novel cover, with a book placeholder when the novel has no image. */
export function Cover({ uri, style, iconSize = 32, resizeMode = 'cover' }: Props) {
  const { theme } = useTheme();
  if (uri) {
    return <Image source={{ uri }} style={style as StyleProp<ImageStyle>} resizeMode={resizeMode} />;
  }
  return (
    <View style={[style, styles.placeholder, { backgroundColor: theme.surfaceContainerHigh }]}>
      <BookOpen size={iconSize} color={theme.secondary} />
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: { justifyContent: 'center', alignItems: 'center' },
});
