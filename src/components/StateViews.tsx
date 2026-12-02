import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { AlertTriangle, RefreshCw, SearchX } from 'lucide-react-native';

import { GLOW_STYLES } from '@/theme/tokens';
import { useThemeColors } from '@/theme/useThemeColors';

interface EmptyStateProps {
  title: string;
  subtitle: string;
  actionLabel?: string;
  onActionPress?: () => void;
  icon?: React.ReactNode;
}

export function EmptyState({
  title,
  subtitle,
  actionLabel,
  onActionPress,
  icon,
}: EmptyStateProps) {
  const colors = useThemeColors();
  return (
    <View className="flex-1 items-center justify-center px-6 py-12">
      <View className="w-14 h-14 rounded-lg bg-surface-container border border-outline-variant items-center justify-center mb-4">
        {icon ?? <SearchX size={26} color={colors.primary} />}
      </View>
      <Text className="font-headline text-title-lg text-on-surface text-center mb-1.5">
        {title}
      </Text>
      <Text className="font-body text-body-md text-on-surface-variant text-center mb-5 max-w-[280px]">
        {subtitle}
      </Text>
      {actionLabel && onActionPress ? (
        <Pressable
          onPress={onActionPress}
          accessibilityRole="button"
          className="min-h-[44px] px-5 py-2.5 rounded bg-primary-container border border-primary/60 items-center justify-center active:opacity-80"
          style={GLOW_STYLES.cyan}
        >
          <Text className="font-label text-label-lg text-on-primary-container">
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

interface ErrorStateProps {
  title: string;
  subtitle: string;
  retryLabel: string;
  onRetry: () => void;
}

export function ErrorState({ title, subtitle, retryLabel, onRetry }: ErrorStateProps) {
  const colors = useThemeColors();
  return (
    <View className="flex-1 items-center justify-center px-6 py-12">
      <View className="w-14 h-14 rounded-lg bg-error-container border border-error/60 items-center justify-center mb-4">
        <AlertTriangle size={26} color={colors.error} />
      </View>
      <Text className="font-headline text-title-lg text-on-surface text-center mb-1.5">
        {title}
      </Text>
      <Text className="font-body text-body-md text-on-surface-variant text-center mb-5 max-w-[290px]">
        {subtitle}
      </Text>
      <Pressable
        onPress={onRetry}
        accessibilityRole="button"
        className="min-h-[44px] flex-row items-center gap-2 px-5 py-2.5 rounded bg-primary items-center justify-center active:opacity-80"
        style={GLOW_STYLES.cyan}
      >
        <RefreshCw size={16} color={colors.onPrimary} />
        <Text className="font-label text-label-lg text-on-primary">{retryLabel}</Text>
      </Pressable>
    </View>
  );
}

