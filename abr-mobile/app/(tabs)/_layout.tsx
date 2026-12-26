import { View } from 'react-native';
import { Tabs } from 'expo-router';
import { BrandBar } from '../../src/components/BrandBar';
import { TabBar } from '../../src/components/TabBar';
import { useLanguage } from '../../src/i18n/LanguageProvider';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function TabLayout() {
  const { theme } = useTheme();
  const { isRTL } = useLanguage();

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <BrandBar />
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
    </View>
  );
}
