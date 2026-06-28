import { Tabs } from 'expo-router';
import { Home, Calendar, BookOpen, BarChart2 } from 'lucide-react-native';
import { useTheme } from '@/utils/theme';
import { useTranslation } from '@/utils/i18n';

export default function TabLayout() {
  const t = useTheme();
  const tr = useTranslation();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: t.tabBar,
          borderTopWidth: 1,
          borderTopColor: t.tabBorder,
          paddingTop: 4,
        },
        tabBarActiveTintColor: t.accent,
        tabBarInactiveTintColor: t.textFaint,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: tr('tabs.today'), tabBarIcon: ({ color }) => <Home color={color} size={23} /> }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: tr('tabs.calendar'),
          tabBarIcon: ({ color }) => <Calendar color={color} size={23} />,
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: tr('tabs.progress'),
          tabBarIcon: ({ color }) => <BarChart2 color={color} size={23} />,
        }}
      />
      <Tabs.Screen
        name="subjects"
        options={{
          title: tr('tabs.subjects'),
          tabBarIcon: ({ color }) => <BookOpen color={color} size={23} />,
        }}
      />
      {/* Rules and Settings are accessible from header buttons, not tabs */}
      <Tabs.Screen name="rules" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ href: null }} />
    </Tabs>
  );
}
