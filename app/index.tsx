import React from 'react';
import { Redirect } from 'expo-router';

import { WelcomeScreen } from '@/features/welcome/WelcomeScreen';
import { useAuthStore } from '@/store/useAuthStore';

export default function RootIndex() {
  const user = useAuthStore((s) => s.user);

  if (user) {
    return <Redirect href="/(tabs)/catalog" />;
  }

  return <WelcomeScreen />;
}
