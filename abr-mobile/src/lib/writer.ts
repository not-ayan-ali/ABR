import { Alert, Linking } from 'react-native';
import type { Strings } from '../i18n/strings';

export const WRITER_LINKS = {
  whatsapp: 'https://whatsapp.com/channel/0029VbDWjFG84OmCr62JgW2h',
  facebook: 'https://www.facebook.com/share/158t8rxZiYP/',
  gmail: 'mailto:ahsanchaudhary.k504@gmail.com',
};
export type WriterLink = keyof typeof WRITER_LINKS;

export const openWriterLink = (link: WriterLink, s: Strings) =>
  Linking.openURL(WRITER_LINKS[link]).catch(() => Alert.alert(s.common.error, s.writer.openFailed));
