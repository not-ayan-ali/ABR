import { Tabs } from 'expo-router';
import { TabBar } from '../../src/components/TabBar';
import { useLanguage } from '../../src/i18n/LanguageProvider';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function TabLayout() {
  const { theme } = useTheme();
  const { isRTL } = useLanguage();

  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        sceneStyle: { backgroundColor: theme.background, direction: isRTL ? 'rtl' : 'ltr' },
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="search" />
      <Tabs.Screen name="favorites" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
