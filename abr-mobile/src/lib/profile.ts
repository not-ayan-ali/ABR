import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearDeviceId, getDeviceId } from './deviceId';
import { SEEN_KEY } from './notifications';
import { supabase } from './supabase';

const NAME_KEY = 'username';
const ONBOARDED_KEY = 'abr_onboarded';

export const MAX_NAME_LENGTH = 40;

export const getName = async () => (await AsyncStorage.getItem(NAME_KEY)) ?? '';

/** Saves on the server first, so a name is never kept only on the phone. */
export const saveName = async (name: string) => {
  const { error } = await supabase
    .from('readers')
    .upsert({ device_id: await getDeviceId(), username: name });
  if (error) throw error;
  await AsyncStorage.setItem(NAME_KEY, name);
};

export const isOnboarded = async () => (await AsyncStorage.getItem(ONBOARDED_KEY)) === '1';

export const setOnboarded = () => AsyncStorage.setItem(ONBOARDED_KEY, '1');

/** Removes everything linked to this device, on the server and then on the phone. */
export const deleteReaderData = async () => {
  const deviceId = await getDeviceId();
  for (const table of ['favorites', 'reading_progress', 'ratings', 'readers']) {
    const { error } = await supabase.from(table).delete().eq('device_id', deviceId);
    if (error) throw error;
  }
  await AsyncStorage.multiRemove([NAME_KEY, ONBOARDED_KEY, SEEN_KEY]);
  await clearDeviceId();
};
