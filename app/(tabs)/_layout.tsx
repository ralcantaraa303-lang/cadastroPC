import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { ArrowLeftRight, Bookmark, LayoutGrid, Wrench } from 'lucide-react-native';

import { evaluateRigCompatibility } from '@/domain/compatibilityEngine';
import { useRigStore } from '@/store/useRigStore';
import { TABULAR_NUMS_STYLE } from '@/theme/tokens';
import { useThemeColors } from '@/theme/useThemeColors';

function RigForgeTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const colors = useThemeColors();
  const activeBuild = useRigStore((s) => s.activeBuild);
  const compareCount = useRigStore((s) => s.compareItems.length);
  const savedCount = useRigStore((s) => s.savedRigs.length);

  const report = useMemo(() => evaluateRigCompatibility(activeBuild), [activeBuild]);

  const tabMeta: Record<
    string,
    {
      label: string;
      renderIcon: (color: string) => React.ReactNode;
      badge?: { text?: string; dotColor?: string };
    }
  > = {
    catalog: {
      label: t('tabs.catalog'),
      renderIcon: (color) => <LayoutGrid size={20} color={color} />,
    },
    builder: {
      label: t('tabs.builder'),
      renderIcon: (color) => <Wrench size={20} color={color} />,
      badge:
        report.selectedPartsCount > 0
          ? {
              dotColor:
                report.severity === 'ERROR'
                  ? colors.error
                  : report.severity === 'WARNING'
                    ? colors.warning
                    : colors.success,
            }
          : undefined,
    },
    saved: {
      label: t('tabs.saved'),
      renderIcon: (color) => <Bookmark size={20} color={color} />,
      badge: savedCount > 0 ? { text: String(savedCount) } : undefined,
    },
    compare: {
      label: t('tabs.compare'),
      renderIcon: (color) => <ArrowLeftRight size={20} color={color} />,
      badge: compareCount > 0 ? { text: String(compareCount) } : undefined,
    },
  };

  return (
    <View
      style={{ paddingBottom: Math.max(insets.bottom, 8) }}
      className="bg-surface-container border-t border-outline-variant pt-1.5 px-1 flex-row items-center"
    >
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const meta = tabMeta[route.name];
        if (!meta) return null;

        const color = isFocused ? colors.primary : colors.onSurfaceVariant;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            accessibilityRole="tab"
            accessibilityState={{ selected: isFocused }}
            accessibilityLabel={meta.label}
            className="flex-1 min-h-[48px] items-center justify-center py-1 px-1"
          >
            <View className="relative items-center justify-center">
              {meta.renderIcon(color)}
              {meta.badge?.dotColor ? (
                <View
                  style={{ backgroundColor: meta.badge.dotColor }}
                  className="w-2 h-2 rounded-full absolute -top-0.5 -right-1.5 border border-surface-container"
                />
              ) : null}
              {meta.badge?.text ? (
                <View className="absolute -top-1.5 -right-3 min-w-[16px] h-[16px] px-1 rounded-full bg-secondary-container border border-secondary/70 items-center justify-center">
                  <Text
                    style={TABULAR_NUMS_STYLE}
                    className="font-mono-bold text-[9px] text-on-secondary-container"
                  >
                    {meta.badge.text}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              ellipsizeMode="tail"
              style={{ color }}
              className="font-label text-label-sm mt-1 text-center"
            >
              {meta.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
      }}
      tabBar={(props) => <RigForgeTabBar {...props} />}
    >
      <Tabs.Screen name="catalog" />
      <Tabs.Screen name="builder" />
      <Tabs.Screen name="saved" />
      <Tabs.Screen name="compare" />
    </Tabs>
  );
}

