import { Tabs } from 'expo-router';
import { useTheme } from '../../src/theme/ThemeProvider';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Home, Search, Heart, User } from 'lucide-react-native';

export default function TabLayout() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: theme.secondary,
      tabBarInactiveTintColor: theme.onSurfaceVariant,
      tabBarStyle: {
        backgroundColor: theme.surface,
        borderTopWidth: 1,
        borderTopColor: theme.outlineVariant,
        height: 64 + insets.bottom,
      },
      tabBarLabelStyle: {
        fontFamily: 'NotoNastaliqUrdu_400Regular',
        fontSize: 12,
        lineHeight: 26,
      },
    }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'ہوم',
          tabBarIcon: ({ color }) => <Home size={22} color={color as string} />
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: 'تلاش',
          tabBarIcon: ({ color }) => <Search size={22} color={color as string} />
        }}
      />
      <Tabs.Screen
        name="favorites"
        options={{
          title: 'پسندیدہ',
          tabBarIcon: ({ color }) => <Heart size={22} color={color as string} />
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'پروفائل',
          tabBarIcon: ({ color }) => <User size={22} color={color as string} />
        }}
      />
    </Tabs>
  );
}
