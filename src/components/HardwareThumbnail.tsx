import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Image } from 'expo-image';
import {
  Box,
  CircuitBoard,
  Cpu,
  Fan,
  HardDrive,
  MemoryStick,
  MonitorPlay,
  Zap,
} from 'lucide-react-native';

import type { HardwareCategory } from '@/domain/hardware';
import { useThemeColors } from '@/theme/useThemeColors';

interface HardwareThumbnailProps {
  uri: string;
  category: HardwareCategory;
  className?: string;
  contentFit?: 'cover' | 'contain';
  iconSize?: number;
  showCategoryCode?: boolean;
}

const CATEGORY_SHORT_CODE: Record<HardwareCategory, string> = {
  motherboard: 'MOBO',
  cpu: 'CPU',
  gpu: 'GPU',
  ram: 'RAM',
  storage: 'SSD',
  psu: 'PSU',
  cpuCooler: 'COOL',
  case: 'CASE',
};

export function CategoryIcon({
  category,
  size = 18,
  color,
}: {
  category: HardwareCategory;
  size?: number;
  color?: string;
}) {
  const colors = useThemeColors();
  const resolvedColor = color ?? colors.primary;
  switch (category) {
    case 'motherboard':
      return <CircuitBoard size={size} color={resolvedColor} />;
    case 'cpu':
      return <Cpu size={size} color={resolvedColor} />;
    case 'gpu':
      return <MonitorPlay size={size} color={resolvedColor} />;
    case 'ram':
      return <MemoryStick size={size} color={resolvedColor} />;
    case 'storage':
      return <HardDrive size={size} color={resolvedColor} />;
    case 'psu':
      return <Zap size={size} color={resolvedColor} />;
    case 'cpuCooler':
      return <Fan size={size} color={resolvedColor} />;
    case 'case':
      return <Box size={size} color={resolvedColor} />;
  }
}

export function HardwareThumbnail({
  uri,
  category,
  className = 'w-20 h-20',
  contentFit = 'cover',
  iconSize = 24,
  showCategoryCode = true,
}: HardwareThumbnailProps) {
  const [hasError, setHasError] = useState(false);
  const colors = useThemeColors();

  if (!uri || hasError) {
    const accent =
      category === 'motherboard' || category === 'ram'
        ? colors.secondary
        : category === 'psu'
          ? colors.warning
          : category === 'case'
            ? colors.onSurfaceVariant
            : colors.primary;
    return (
      <View
        className={`${className} rounded bg-surface border border-outline-variant items-center justify-center overflow-hidden shrink-0 relative`}
      >
        <View
          style={{ backgroundColor: accent, opacity: 0.12 }}
          className="absolute inset-0"
        />
        <CategoryIcon category={category} size={iconSize} color={accent} />
        {showCategoryCode && iconSize >= 20 ? (
          <Text
            numberOfLines={1}
            className="font-mono-bold text-[9px] text-on-surface-variant mt-1 tracking-wider"
          >
            {CATEGORY_SHORT_CODE[category]}
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <View
      className={`${className} rounded bg-surface border border-outline-variant overflow-hidden shrink-0`}
    >
      <Image
        source={{ uri }}
        cachePolicy="disk"
        contentFit={contentFit}
        transition={180}
        onError={() => setHasError(true)}
        style={{ width: '100%', height: '100%' }}
      />
    </View>
  );
}
