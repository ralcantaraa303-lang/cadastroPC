import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeftRight,
  Check,
  PlusCircle,
  Share2,
} from 'lucide-react-native';

import { AppHeader } from '@/components/AppHeader';
import { HardwareThumbnail } from '@/components/HardwareThumbnail';
import { NeonCard } from '@/components/NeonCard';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { SpecBadge } from '@/components/SpecBadge';
import { EmptyState } from '@/components/StateViews';
import { useCurrencyFormatter } from '@/domain/currency';
import { getComponentSpecSections } from '@/domain/hardware';
import { notifyUser, shareText } from '@/services/platformActions';
import { useHardwareDetail } from '@/services/useHardwareCatalog';
import { useRigStore } from '@/store/useRigStore';
import { GLOW_STYLES, TABULAR_NUMS_STYLE } from '@/theme/tokens';
import { useThemeColors } from '@/theme/useThemeColors';

export function ComponentSpecsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { t } = useTranslation();
  const colors = useThemeColors();
  const { formatPrice } = useCurrencyFormatter();

  const { data: item, isLoading } = useHardwareDetail(id);
  const addComponentToBuild = useRigStore((s) => s.addComponentToBuild);
  const addToCompare = useRigStore((s) => s.addToCompare);

  const [addedFeedback, setAddedFeedback] = useState(false);
  const [sharedFeedback, setSharedFeedback] = useState(false);

  const sections = useMemo(
    () => (item ? getComponentSpecSections(item) : []),
    [item]
  );

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/catalog');
    }
  };

  const handleAddToBuild = () => {
    if (!item) return;
    addComponentToBuild(item);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  const handleCompare = () => {
    if (!item) return;
    const status = addToCompare(item);
    if (status === 'max_reached') {
      notifyUser(t('compare.title'), t('compare.maxReached'));
      return;
    }
    router.navigate('/(tabs)/compare');
  };

  const handleShare = async () => {
    if (!item) return;
    const lines = [
      `RigForge Specs — ${item.brand} ${item.name}`,
      `${item.summarySpec} | MSRP: ${formatPrice(item.priceUsd)}`,
      '--------------------------------',
      ...sections.flatMap((section) => [
        `[${t(section.titleKey)}]`,
        ...section.rows.map((row) => `• ${t(row.labelKey)}: ${row.value}`),
      ]),
    ];

    const outcome = await shareText({
      title: `${item.brand} ${item.name}`,
      message: lines.join('\n'),
    });
    if (outcome === 'copied') {
      setSharedFeedback(true);
      setTimeout(() => setSharedFeedback(false), 1800);
    }
  };

  return (
    <ScreenWrapper>
      <AppHeader
        title={t('specs.title')}
        onBackPress={handleBack}
        showSettingsAction={false}
        rightAction={
          item ? (
            <Pressable
              onPress={() => void handleShare()}
              accessibilityRole="button"
              accessibilityLabel={t('common.share')}
              className={`w-11 h-11 rounded border items-center justify-center active:border-primary ${
                sharedFeedback
                  ? 'bg-success-container border-success/60'
                  : 'bg-surface-container-high border-outline-variant'
              }`}
            >
              {sharedFeedback ? (
                <Check size={18} color={colors.onSuccessContainer} />
              ) : (
                <Share2 size={18} color={colors.onSurfaceVariant} />
              )}
            </Pressable>
          ) : null
        }
      />

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : !item ? (
        <EmptyState
          title={t('specs.notFoundTitle')}
          subtitle={t('specs.notFoundSubtitle')}
          actionLabel={t('specs.backToCatalog')}
          onActionPress={handleBack}
        />
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 36 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Hero Product Card */}
          <NeonCard className="p-3.5 gap-3.5">
            <View className="relative">
              <HardwareThumbnail
                uri={item.imageUrl}
                category={item.category}
                className="w-full h-44"
                iconSize={40}
              />
              <View className="absolute top-2 left-2">
                <SpecBadge label={item.seriesBadge} variant="secondary" />
              </View>
            </View>

            <View className="gap-1">
              <View className="flex-row items-start justify-between gap-2">
                <Text className="font-headline text-headline-md text-on-surface flex-1">
                  {item.brand} {item.name}
                </Text>
                <Text
                  style={TABULAR_NUMS_STYLE}
                  className={`font-mono-bold text-mono-lg shrink-0 ${
                    item.priceUsd > 0 ? 'text-primary' : 'text-on-surface-variant'
                  }`}
                >
                  {formatPrice(item.priceUsd)}
                </Text>
              </View>
              <Text
                style={TABULAR_NUMS_STYLE}
                className="font-mono text-mono-sm text-on-surface-variant"
              >
                {item.summarySpec}
              </Text>
            </View>

            {/* Primary & Secondary Quick Actions */}
            <View className="flex-row gap-2.5">
              <Pressable
                onPress={handleAddToBuild}
                accessibilityRole="button"
                style={GLOW_STYLES.cyan}
                className={`flex-1 min-h-[46px] px-3 rounded flex-row items-center justify-center gap-1.5 active:opacity-85 ${
                  addedFeedback ? 'bg-success' : 'bg-primary'
                }`}
              >
                {addedFeedback ? (
                  <Check size={17} color={colors.onSuccess} />
                ) : (
                  <PlusCircle size={17} color={colors.onPrimary} />
                )}
                <Text
                  numberOfLines={1}
                  className="font-label text-label-lg text-on-primary"
                >
                  {addedFeedback ? t('common.added') : t('specs.addToBuilder')}
                </Text>
              </Pressable>

              <Pressable
                onPress={handleCompare}
                accessibilityRole="button"
                className="flex-1 min-h-[46px] px-3 rounded bg-surface-container-high border border-outline flex-row items-center justify-center gap-1.5 active:border-primary"
              >
                <ArrowLeftRight size={17} color={colors.onSurface} />
                <Text
                  numberOfLines={1}
                  className="font-label text-label-lg text-on-surface"
                >
                  {t('specs.compare')}
                </Text>
              </Pressable>
            </View>
          </NeonCard>

          {/* Grouped Technical Spec Tables */}
          {sections.map((section) => (
            <View key={section.titleKey} className="gap-2">
              <View className="flex-row items-center justify-between px-1">
                <Text className="font-title text-title-md text-on-surface">
                  {t(section.titleKey)}
                </Text>
                {section.badgeText ? (
                  <Text
                    style={TABULAR_NUMS_STYLE}
                    className="font-mono text-mono-sm text-primary"
                  >
                    {section.badgeText}
                  </Text>
                ) : null}
              </View>

              <NeonCard className="overflow-hidden">
                {section.rows.map((row, idx) => (
                  <View
                    key={row.labelKey}
                    className={`flex-row items-center justify-between gap-3 px-3.5 py-2.5 ${
                      idx > 0 ? 'border-t border-outline-variant' : ''
                    }`}
                  >
                    <Text
                      numberOfLines={1}
                      className="font-body text-body-sm text-on-surface-variant flex-shrink"
                    >
                      {t(row.labelKey)}
                    </Text>
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.85}
                      style={TABULAR_NUMS_STYLE}
                      className={`font-mono text-mono-md text-right ${
                        row.highlight ? 'text-primary font-mono-bold' : 'text-on-surface'
                      }`}
                    >
                      {row.value}
                    </Text>
                  </View>
                ))}
              </NeonCard>
            </View>
          ))}
        </ScrollView>
      )}
    </ScreenWrapper>
  );
}

