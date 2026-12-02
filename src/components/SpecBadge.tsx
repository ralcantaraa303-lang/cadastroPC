import React from 'react';
import { Text, View, type ViewProps } from 'react-native';

import { TABULAR_NUMS_STYLE } from '@/theme/tokens';

export type SpecBadgeVariant =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'warning'
  | 'error'
  | 'neutral';

interface SpecBadgeProps extends ViewProps {
  label: string;
  variant?: SpecBadgeVariant;
  mono?: boolean;
  pill?: boolean;
  icon?: React.ReactNode;
  className?: string;
}

const CONTAINER_STYLES: Record<SpecBadgeVariant, string> = {
  primary: 'bg-primary-container border-primary/50',
  secondary: 'bg-secondary-container border-secondary/50',
  success: 'bg-success-container border-success/50',
  warning: 'bg-warning-container border-warning/60',
  error: 'bg-error-container border-error/60',
  neutral: 'bg-surface-container-high border-outline-variant',
};

const TEXT_STYLES: Record<SpecBadgeVariant, string> = {
  primary: 'text-on-primary-container',
  secondary: 'text-on-secondary-container',
  success: 'text-on-success-container',
  warning: 'text-on-warning-container',
  error: 'text-on-error-container',
  neutral: 'text-on-surface-variant',
};

export function SpecBadge({
  label,
  variant = 'secondary',
  mono = false,
  pill = false,
  icon,
  className = '',
  ...rest
}: SpecBadgeProps) {
  return (
    <View
      className={`flex-row items-center gap-1 border px-2 py-0.5 self-start shrink ${
        pill ? 'rounded-full' : 'rounded-sm'
      } ${CONTAINER_STYLES[variant]} ${className}`}
      {...rest}
    >
      {icon ? <View className="shrink-0">{icon}</View> : null}
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.82}
        ellipsizeMode="tail"
        style={mono ? TABULAR_NUMS_STYLE : undefined}
        className={`${mono ? 'font-mono text-mono-sm' : 'font-label text-label-sm'} ${TEXT_STYLES[variant]}`}
      >
        {label}
      </Text>
    </View>
  );
}

