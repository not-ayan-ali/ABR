import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { FACEBOOK_ICON, GMAIL_ICON, WHATSAPP_ICON } from '../brand/linkIcons';
import { useLanguage } from '../i18n/LanguageProvider';
import { openWriterLink, WriterLink } from '../lib/writer';
import { radius } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';
import { T } from './T';
import { Tappable } from './Tappable';

const LINKS: { id: WriterLink; icon: string }[] = [
  { id: 'whatsapp', icon: WHATSAPP_ICON },
  { id: 'facebook', icon: FACEBOOK_ICON },
  { id: 'gmail', icon: GMAIL_ICON },
];

function LinkIcon({ path, size }: { path: string; size: number }) {
  const { theme } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={path} fill={theme.accentText} />
    </Svg>
  );
}

/** WhatsApp, Facebook and Gmail, as a row of icons or as labelled buttons. */
export function WriterLinks({ labelled = false }: { labelled?: boolean }) {
  const { theme } = useTheme();
  const { s } = useLanguage();

  return (
    <View style={labelled ? styles.list : styles.row}>
      {LINKS.map(({ id, icon }) => (
        <Tappable
          key={id}
          accessibilityRole="link"
          accessibilityLabel={s.writer[id]}
          onPress={() => openWriterLink(id, s)}
          style={
            labelled
              ? [styles.button, { backgroundColor: theme.surfaceContainer, borderColor: theme.outlineVariant }]
              : [styles.icon, { backgroundColor: theme.accentSoft }]
          }
        >
          <LinkIcon path={icon} size={labelled ? 22 : 19} />
          {labelled && (
            <T variant="label" numberOfLines={1} style={styles.label}>
              {s.writer[id]}
            </T>
          )}
        </Tappable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  icon: { width: 44, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  list: { gap: 10 },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 58,
    paddingHorizontal: 18,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  label: { flex: 1 },
});
