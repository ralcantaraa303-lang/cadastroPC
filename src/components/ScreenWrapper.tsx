import React from 'react';
import { View, type ViewProps } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

interface ScreenWrapperProps extends ViewProps {
  children: React.ReactNode;
  edges?: Edge[];
  className?: string;
}

export function ScreenWrapper({
  children,
  edges = ['left', 'right'],
  className = '',
  style,
  ...rest
}: ScreenWrapperProps) {
  return (
    <SafeAreaView
      edges={edges}
      className="flex-1 bg-surface"
    >
      <View className={`flex-1 bg-surface ${className}`} style={style} {...rest}>
        {children}
      </View>
    </SafeAreaView>
  );
}

