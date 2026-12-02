import React from 'react';
import { View, type ViewProps } from 'react-native';

import { GLOW_STYLES } from '@/theme/tokens';

export type NeonCardTone = 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'error';

interface NeonCardProps extends ViewProps {
  children: React.ReactNode;
  tone?: NeonCardTone;
  glow?: boolean;
  className?: string;
}

const BORDER_BY_TONE: Record<NeonCardTone, string> = {
  default: 'border-outline-variant',
  primary: 'border-primary/60',
  secondary: 'border-secondary/60',
  success: 'border-success/60',
  warning: 'border-warning/60',
  error: 'border-error/70',
};

const GLOW_KEY_BY_TONE: Record<NeonCardTone, keyof typeof GLOW_STYLES> = {
  default: 'none',
  primary: 'cyan',
  secondary: 'purple',
  success: 'success',
  warning: 'warning',
  error: 'error',
};

export function NeonCard({
  children,
  tone = 'default',
  glow = false,
  className = '',
  style,
  ...rest
}: NeonCardProps) {
  const glowStyle = glow ? GLOW_STYLES[GLOW_KEY_BY_TONE[tone]] : undefined;

  return (
    <View
      className={`rounded-md bg-surface-container border ${BORDER_BY_TONE[tone]} ${className}`}
      style={[glowStyle, style]}
      {...rest}
    >
      {children}
    </View>
  );
}

