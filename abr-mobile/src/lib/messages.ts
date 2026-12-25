import { Alert } from 'react-native';
import type { Strings } from '../i18n/strings';

export const showSaveFailed = (s: Strings) => Alert.alert(s.common.error, s.common.saveFailed);
