import * as Crypto from 'expo-crypto';
import AsyncStorage from '@react-native-async-storage/async-storage';

const DEVICE_ID_KEY = 'abr_device_id';

let pending: Promise<string> | null = null;

const loadOrCreate = async (): Promise<string> => {
  const saved = await AsyncStorage.getItem(DEVICE_ID_KEY);
  if (saved) return saved;
  const created = Crypto.randomUUID();
  await AsyncStorage.setItem(DEVICE_ID_KEY, created);
  return created;
};

// The promise is shared so that simultaneous first calls cannot each create
// their own ID and split one reader's data across two devices.
export const getDeviceId = (): Promise<string> => {
  if (!pending) {
    pending = loadOrCreate().catch((error) => {
      pending = null;
      throw error;
    });
  }
  return pending;
};

export const clearDeviceId = async () => {
  await AsyncStorage.removeItem(DEVICE_ID_KEY);
  pending = null;
};
