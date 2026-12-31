import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../../store';

export default function TabsLayout() {
  const { theme, tr } = useStore();
  const icon = (name: keyof typeof Ionicons.glyphMap) => {
    const TabIcon = ({ color, size }: { color: any; size: number }) =>
      <Ionicons name={name} size={size} color={color} />;
    return TabIcon;
  };
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: theme.primary,
      tabBarInactiveTintColor: theme.text2,
      tabBarStyle: { backgroundColor: theme.surface, borderTopColor: theme.border, minHeight: 62 },
      tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
    }}>
      <Tabs.Screen name="index" options={{ title: tr('home'), tabBarIcon: icon('home-outline') }} />
      <Tabs.Screen name="gaariyan" options={{ title: tr('gaariyan'), tabBarIcon: icon('car-outline') }} />
      <Tabs.Screen name="roznamcha" options={{ title: tr('roznamcha'), tabBarIcon: icon('book-outline') }} />
      <Tabs.Screen name="settings" options={{ title: tr('settings'), tabBarIcon: icon('settings-outline') }} />
    </Tabs>
  );
}
