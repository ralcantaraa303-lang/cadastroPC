import '../global.css';
import '@/i18n';

import React, { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import {
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import {
  Ubuntu_400Regular,
  Ubuntu_500Medium,
  Ubuntu_700Bold,
} from '@expo-google-fonts/ubuntu';
import {
  SpaceMono_400Regular,
  SpaceMono_700Bold,
} from '@expo-google-fonts/space-mono';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { fetchLiveUsdToBrlRate } from '@/domain/currency';
import { subscribeToAuthState } from '@/services/authService';
import { useAuthStore } from '@/store/useAuthStore';
import { usePreferencesStore } from '@/store/usePreferencesStore';
import {
  DARK_THEME_CSS_VARS,
  getThemePalette,
  LIGHT_THEME_CSS_VARS,
  NATIVEWIND_THEME_VARS,
} from '@/theme/tokens';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const theme = usePreferencesStore((s) => s.theme);
  const palette = getThemePalette(theme);

  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            refetchOnWindowFocus: false,
            staleTime: 1000 * 60 * 5,
          },
        },
      })
  );

  const [fontsLoaded, fontError] = useFonts({
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
    Ubuntu_400Regular,
    Ubuntu_500Medium,
    Ubuntu_700Bold,
    SpaceMono_400Regular,
    SpaceMono_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    const store = useAuthStore.getState();
    void store.hydrateSession();
    const unsubscribe = subscribeToAuthState((nextUser) => {
      useAuthStore.getState().setSessionUser(nextUser);
    });
    void fetchLiveUsdToBrlRate().then((rate) => {
      if (rate) {
        usePreferencesStore.getState().setUsdToBrlRate(rate);
      }
    });
    return unsubscribe;
  }, []);

  // Sync CSS variables onto document root on Web so portaled Modals inherit theme seamlessly
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const root = document.documentElement;
      const cssVars = theme === 'light' ? LIGHT_THEME_CSS_VARS : DARK_THEME_CSS_VARS;
      Object.entries(cssVars).forEach(([key, val]) => {
        root.style.setProperty(key, val);
      });
      root.style.backgroundColor = palette.surface;
    }
  }, [theme, palette.surface]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: palette.surface }}>
      <View style={[{ flex: 1 }, NATIVEWIND_THEME_VARS[theme]]} className="bg-surface">
        <SafeAreaProvider>
          <QueryClientProvider client={queryClient}>
            <StatusBar
              style={theme === 'dark' ? 'light' : 'dark'}
              backgroundColor={palette.surface}
            />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: palette.surface },
                animation: 'slide_from_right',
              }}
            >
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen
                name="component/[id]"
                options={{
                  headerShown: false,
                  presentation: 'card',
                }}
              />
              <Stack.Screen
                name="login"
                options={{
                  headerShown: false,
                  presentation: 'card',
                }}
              />
              <Stack.Screen
                name="register"
                options={{
                  headerShown: false,
                  presentation: 'card',
                }}
              />
              <Stack.Screen
                name="settings"
                options={{
                  headerShown: false,
                  presentation: 'card',
                }}
              />
            </Stack>
          </QueryClientProvider>
        </SafeAreaProvider>
      </View>
    </GestureHandlerRootView>
  );
}
