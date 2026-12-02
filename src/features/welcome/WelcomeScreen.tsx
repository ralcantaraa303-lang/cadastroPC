import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeftRight,
  Cpu,
  Database,
  LogIn,
  Settings,
  ShieldCheck,
  UserPlus,
} from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';

import { NeonCard } from '@/components/NeonCard';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { SpecBadge } from '@/components/SpecBadge';
import { GLOW_STYLES } from '@/theme/tokens';
import { useThemeColors } from '@/theme/useThemeColors';

function HeroLogoMark() {
  const colors = useThemeColors();
  return (
    <View
      className="w-12 h-12 rounded-md bg-primary-container border border-primary/70 items-center justify-center shrink-0"
      style={GLOW_STYLES.cyan}
    >
      <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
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

export function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const colors = useThemeColors();

  const features = [
    {
      key: 'catalog',
      icon: <Cpu size={18} color={colors.primary} />,
      title: t('welcome.featureCatalogTitle'),
      desc: t('welcome.featureCatalogDesc'),
    },
    {
      key: 'compat',
      icon: <ShieldCheck size={18} color={colors.success} />,
      title: t('welcome.featureCompatTitle'),
      desc: t('welcome.featureCompatDesc'),
    },
    {
      key: 'compare',
      icon: <ArrowLeftRight size={18} color={colors.secondary} />,
      title: t('welcome.featureCompareTitle'),
      desc: t('welcome.featureCompareDesc'),
    },
  ];

  return (
    <ScreenWrapper edges={['left', 'right']}>
      {/* Clean Top Bar: Brand + Single Settings Icon */}
      <View
        style={{ paddingTop: Math.max(insets.top, 12) }}
        className="px-4 pb-2 flex-row items-center justify-between gap-2"
      >
        <View className="flex-row items-center gap-2.5">
          <HeroLogoMark />
          <View>
            <Text className="font-headline text-headline-md text-on-surface">
              {t('brand.name')}
            </Text>
            <Text numberOfLines={1} className="font-mono text-[10px] text-primary">
              PC TELEMETRY
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() => router.push('/settings')}
          accessibilityRole="button"
          accessibilityLabel={t('settings.title')}
          className="w-11 h-11 rounded bg-surface-container-high border border-outline-variant items-center justify-center active:border-primary"
        >
          <Settings size={19} color={colors.onSurfaceVariant} />
        </Pressable>
      </View>

      {/* Main Content */}
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 24,
          gap: 16,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="gap-2.5">
          <SpecBadge label={t('welcome.eyebrow')} variant="primary" mono pill />
          <Text className="font-display text-display-lg-mobile text-on-surface">
            {t('welcome.headline')}
          </Text>
          <Text className="font-body text-body-md text-on-surface-variant leading-5">
            {t('welcome.description')}
          </Text>
        </View>

        <View className="gap-2.5">
          {features.map((feat) => (
            <NeonCard key={feat.key} className="p-3.5 flex-row items-start gap-3">
              <View className="w-10 h-10 rounded bg-surface border border-outline-variant items-center justify-center shrink-0">
                {feat.icon}
              </View>
              <View className="flex-1 min-w-0 gap-0.5">
                <Text className="font-title text-title-md text-on-surface">
                  {feat.title}
                </Text>
                <Text className="font-body text-body-sm text-on-surface-variant">
                  {feat.desc}
                </Text>
              </View>
            </NeonCard>
          ))}
        </View>
      </ScrollView>

      {/* Bottom Primary Actions: Entrar + Cadastrar */}
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
        className="px-4 pt-3 bg-surface border-t border-outline-variant gap-2.5"
      >
        <Pressable
          onPress={() =>
            router.push({ pathname: '/auth', params: { mode: 'signIn' } })
          }
          accessibilityRole="button"
          style={GLOW_STYLES.cyan}
          className="min-h-[52px] rounded-md bg-primary flex-row items-center justify-center gap-2 active:opacity-85"
        >
          <LogIn size={19} color={colors.onPrimary} />
          <Text className="font-headline text-title-md text-on-primary">
            {t('welcome.signInCta')}
          </Text>
        </Pressable>

        <Pressable
          onPress={() =>
            router.push({ pathname: '/auth', params: { mode: 'signUp' } })
          }
          accessibilityRole="button"
          style={GLOW_STYLES.purple}
          className="min-h-[52px] rounded-md bg-secondary-container border border-secondary flex-row items-center justify-center gap-2 active:opacity-85"
        >
          <UserPlus size={19} color={colors.onSecondaryContainer} />
          <Text className="font-headline text-title-md text-on-secondary-container">
            {t('welcome.signUpCta')}
          </Text>
        </Pressable>

        <View className="flex-row items-center justify-center gap-1.5 pt-1">
          <Database size={12} color={colors.onSurfaceVariant} />
          <Text className="font-mono text-mono-sm text-on-surface-variant text-center">
            {t('welcome.supabaseNote')}
          </Text>
        </View>
      </View>
    </ScreenWrapper>
  );
}
