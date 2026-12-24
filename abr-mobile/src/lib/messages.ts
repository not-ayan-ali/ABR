import { Alert } from 'react-native';

export const SAVE_FAILED = 'محفوظ نہیں ہو سکا، دوبارہ کوشش کریں۔';

export const showSaveFailed = () => Alert.alert('خرابی', SAVE_FAILED);
