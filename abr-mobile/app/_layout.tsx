import { useCallback, useEffect, useState } from 'react';
import { I18nManager, Platform, View } from 'react-native';
import { Stack, useSegments } from 'expo-router';
import {
  useFonts,
  NotoNastaliqUrdu_400Regular,
  NotoNastaliqUrdu_500Medium,
  NotoNastaliqUrdu_600SemiBold,
  NotoNastaliqUrdu_700Bold,
} from '@expo-google-fonts/noto-nastaliq-urdu';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { PlayfairDisplay_600SemiBold, PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as Updates from 'expo-updates';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BRAND_NAVY } from '../src/brand/Logo';
import { LanguageProvider, useLanguage } from '../src/i18n/LanguageProvider';
import { LaunchAnimation } from '../src/launch/LaunchAnimation';
import { LaunchContext } from '../src/launch/LaunchContext';
import { RewardsProvider } from '../src/rewards/RewardsProvider';
import { RewardToast } from '../src/rewards/RewardToast';
import { ThemeProvider, useTheme } from '../src/theme/ThemeProvider';
import { TourProvider } from '../src/tour/TourProvider';

// Direction follows the language chosen in the app, through the `direction` style
// below, so that it can change without a restart. React Native's own setting must
// then stay left-to-right. Earlier versions forced it on; undo that once.
if (Platform.OS !== 'web') {
  I18nManager.allowRTL(false);
  if (I18nManager.isRTL) {
    I18nManager.forceRTL(false);
    Updates.reloadAsync().catch(() => {
      // Not available in Expo Go; there, it applies on the next manual reload.
    });
  }
}

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    NotoNastaliqUrdu_400Regular,
    NotoNastaliqUrdu_500Medium,
    NotoNastaliqUrdu_600SemiBold,
    NotoNastaliqUrdu_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    PlayfairDisplay_600SemiBold,
    PlayfairDisplay_700Bold,
  });

  if (!fontsLoaded && !fontError) return null;

  return (
    <ThemeProvider>
      <LanguageProvider>
        <RewardsProvider>
          <AppShell />
        </RewardsProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

function AppShell() {
  const { theme, isDark } = useTheme();
  const { isRTL } = useLanguage();
  const insets = useSafeAreaInsets();
  const [launchDone, setLaunchDone] = useState(false);
  // The navy bar over the main tabs continues behind the status bar
  const inTabs = useSegments()[0] === '(tabs)';
  const finishLaunch = useCallback(() => setLaunchDone(true), []);

  // The start animation is on screen by now and continues from the system splash
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <LaunchContext.Provider value={launchDone}>
      <View style={{ flex: 1, direction: isRTL ? 'rtl' : 'ltr', backgroundColor: theme.background }}>
        <TourProvider>
          {/* Android draws apps edge to edge, so keep clear of the status bar here once.
              Each screen handles the bottom inset itself. */}
          <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: inTabs ? BRAND_NAVY : theme.background }}>
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: theme.background, direction: isRTL ? 'rtl' : 'ltr' },
              }}
            />
          </View>
        </TourProvider>
        <RewardToast />
        {!launchDone && <LaunchAnimation onDone={finishLaunch} />}
        <StatusBar style={isDark || inTabs || !launchDone ? 'light' : 'dark'} />
      </View>
    </LaunchContext.Provider>
  );
}
