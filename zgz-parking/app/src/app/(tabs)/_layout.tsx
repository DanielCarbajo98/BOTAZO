import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import { useTheme } from '../../components/theme';

type Icon = ComponentProps<typeof Ionicons>['name'];
const TABS: { name: string; title: string; icon: Icon }[] = [
  { name: 'index', title: 'Aparcar', icon: 'car' },
  { name: 'multas', title: 'Multas', icon: 'document-text' },
  { name: 'parkings', title: 'Parkings', icon: 'business' },
  { name: 'cuenta', title: 'Cuenta', icon: 'person-circle' },
];

export default function TabsLayout() {
  const t = useTheme();
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: t.blue,
      tabBarInactiveTintColor: t.mute,
      tabBarStyle: { backgroundColor: t.card, borderTopColor: t.line },
    }}>
      {TABS.map((x) => (
        <Tabs.Screen key={x.name} name={x.name} options={{
          title: x.title,
          tabBarIcon: ({ color, size }) => <Ionicons name={x.icon} color={String(color)} size={size} />,
        }} />
      ))}
    </Tabs>
  );
}
