import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { isOnboarded } from '../src/lib/profile';

/** Decides where to begin, behind the start animation. */
export default function Index() {
  const [onboarded, setOnboarded] = useState<boolean | null>(null);

  useEffect(() => {
    isOnboarded().then(setOnboarded, () => setOnboarded(false));
  }, []);

  if (onboarded === null) return null;
  return <Redirect href={onboarded ? '/(tabs)' : '/onboarding'} />;
}
