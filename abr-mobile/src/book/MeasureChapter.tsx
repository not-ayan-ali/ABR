import { useRef } from 'react';
import { StyleSheet, Text, TextStyle, View } from 'react-native';

interface Props {
  paragraphs: string[];
  style: TextStyle;
  onMeasured: (lines: string[][]) => void;
}

/** Lays a chapter out invisibly to learn where its lines break. */
export function MeasureChapter({ paragraphs, style, onMeasured }: Props) {
  const measured = useRef(new Map<number, string[]>());

  return (
    <View style={styles.hidden} pointerEvents="none" importantForAccessibility="no-hide-descendants">
      {paragraphs.map((paragraph, index) => (
        <Text
          key={index}
          style={style}
          allowFontScaling={false}
          textBreakStrategy="simple"
          onTextLayout={(event) => {
            const wasDone = measured.current.size === paragraphs.length;
            measured.current.set(
              index,
              // The space or break a line ends with would only push it off centre
              event.nativeEvent.lines.map((line) => line.text.replace(/[ \n\u200B]+$/, ''))
            );
            if (!wasDone && measured.current.size === paragraphs.length) {
              onMeasured(paragraphs.map((_, position) => measured.current.get(position)!));
            }
          }}
        >
          {paragraph}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  hidden: { position: 'absolute', top: 0, left: 0, right: 0, opacity: 0 },
});
