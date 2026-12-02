import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Settings } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';

import { GLOW_STYLES } from '@/theme/tokens';
import { useThemeColors } from '@/theme/useThemeColors';

interface AppHeaderProps {
  title: string;
  showBrandMark?: boolean;
  onBackPress?: () => void;
  rightAction?: React.ReactNode;
  showSettingsAction?: boolean;
}

function RigForgeLogoMark() {
  const colors = useThemeColors();
  return (
    <View
      className="w-9 h-9 rounded bg-primary-container border border-primary/60 items-center justify-center shrink-0"
      style={GLOW_STYLES.cyan}
    >
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
        <Path
          d="M4 7L12 3L20 7V17L12 21L4 17V7Z"
          stroke={colors.primary}
          strokeWidth={2}
          strokeLinejoin="miter"
        />
        <Path
          d="M12 12L20 7M12 12V21M12 12L4 7"
          stroke={colors.secondary}
          strokeWidth={1.75}
        />
      </Svg>
    </View>
  );
}

export function AppHeader({
  title,
  showBrandMark = false,
  onBackPress,
  rightAction,
  showSettingsAction = true,
}: AppHeaderProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useTranslation();
  const colors = useThemeColors();

  return (
    <View
      style={{ paddingTop: Math.max(insets.top, 8) }}
      className="bg-surface border-b border-outline-variant px-4 pb-2"
    >
      <View className="flex-row items-center justify-between gap-2 min-h-[48px]">
        {/* Left: Back button or Brand Mark + Title */}
        <View className="flex-row items-center gap-2.5 flex-1 min-w-0">
          {onBackPress ? (
            <Pressable
              onPress={onBackPress}
              accessibilityRole="button"
              accessibilityLabel={t('common.back')}
              className="w-11 h-11 rounded bg-surface-container-high border border-outline-variant items-center justify-center active:border-primary shrink-0"
            >
              <ArrowLeft size={20} color={colors.onSurfaceVariant} />
            </Pressable>
          ) : showBrandMark ? (
            <RigForgeLogoMark />
          ) : null}

          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.82}
            ellipsizeMode="tail"
            className="font-headline text-title-lg text-on-surface flex-shrink"
          >
            {title}
          </Text>
        </View>

        {/* Right: Single Settings button (or contextual screen action) */}
        <View className="flex-row items-center gap-2 shrink-0">
          {rightAction ? <View className="shrink-0">{rightAction}</View> : null}

          {showSettingsAction ? (
            <Pressable
              onPress={() => router.push('/settings')}
              accessibilityRole="button"
              accessibilityLabel={t('settings.title')}
              className="w-11 h-11 rounded bg-surface-container-high border border-outline-variant items-center justify-center active:border-primary shrink-0"
            >
              <Settings size={19} color={colors.onSurfaceVariant} />
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}
