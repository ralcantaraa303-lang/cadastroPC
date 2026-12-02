import React, { useCallback, useState } from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  Bookmark,
  Check,
  CheckCircle2,
  Cpu,
  MonitorPlay,
  Share2,
  Trash2,
  WifiOff,
  Wrench,
} from 'lucide-react-native';

import { AppHeader } from '@/components/AppHeader';
import { NeonCard } from '@/components/NeonCard';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { SpecBadge } from '@/components/SpecBadge';
import { EmptyState } from '@/components/StateViews';
import { useCurrencyFormatter } from '@/domain/currency';
import { type SavedRigRecord } from '@/domain/hardware';
import { confirmAction, shareText } from '@/services/platformActions';
import { useRigStore } from '@/store/useRigStore';
import { TABULAR_NUMS_STYLE } from '@/theme/tokens';
import { useThemeColors } from '@/theme/useThemeColors';

function formatSavedDate(iso: string, locale: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleDateString(locale === 'pt' ? 'pt-BR' : 'en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

export function SavedRigsScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const colors = useThemeColors();
  const { formatPrice } = useCurrencyFormatter();

  const savedRigs = useRigStore((s) => s.savedRigs);
  const loadSavedRig = useRigStore((s) => s.loadSavedRig);
  const deleteSavedRig = useRigStore((s) => s.deleteSavedRig);
  const [copiedRigId, setCopiedRigId] = useState<string | null>(null);

  const handleLoad = useCallback(
    (rig: SavedRigRecord) => {
      loadSavedRig(rig.id);
      router.navigate('/(tabs)/builder');
    },
    [loadSavedRig, router]
  );

  const handleShare = useCallback(
    async (rig: SavedRigRecord) => {
      const lines = [
        `${t('saved.shareTitle')} — ${rig.name}`,
        `Power: ${rig.estimatedWattage}W | Est. Total: ${formatPrice(rig.totalPriceUsd)}`,
        '--------------------------------',
        ...rig.partMetadataSnapshot.map(
          (part) =>
            `• [${part.category.toUpperCase()}] ${part.brand} ${part.name} (${part.summarySpec}) — ${formatPrice(part.priceUsd)}`
        ),
      ];

      const outcome = await shareText({
        title: rig.name,
        message: lines.join('\n'),
      });
      if (outcome === 'copied') {
        setCopiedRigId(rig.id);
        setTimeout(() => setCopiedRigId((prev) => (prev === rig.id ? null : prev)), 1800);
      }
    },
    [t, formatPrice]
  );

  const handleDelete = useCallback(
    (rig: SavedRigRecord) => {
      confirmAction({
        title: t('saved.deleteConfirmTitle'),
        message: t('saved.deleteConfirmMessage', { name: rig.name }),
        confirmLabel: t('common.delete'),
        cancelLabel: t('common.cancel'),
        destructive: true,
        onConfirm: () => deleteSavedRig(rig.id),
      });
    },
    [deleteSavedRig, t]
  );

  const lang = i18n.language?.startsWith('en') ? 'en' : 'pt';

  return (
    <ScreenWrapper>
      <AppHeader title={t('saved.title')} />

      {savedRigs.length === 0 ? (
        <EmptyState
          title={t('saved.emptyTitle')}
          subtitle={t('saved.emptySubtitle')}
          actionLabel={t('saved.goToBuilder')}
          onActionPress={() => router.navigate('/(tabs)/builder')}
          icon={<Bookmark size={26} color={colors.primary} />}
        />
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Local Storage Summary */}
          <View className="flex-row items-center justify-between gap-2">
            <Text className="font-label text-label-md text-on-surface-variant">
              {t('saved.storedOnDevice')}
            </Text>
            <Text
              style={TABULAR_NUMS_STYLE}
              className="font-mono text-mono-sm text-primary"
            >
              {savedRigs.length === 1
                ? t('saved.buildsCountSingle')
                : t('saved.buildsCount', { count: savedRigs.length })}
            </Text>
          </View>

          {savedRigs.map((rig) => {
            const cpuPart = rig.partMetadataSnapshot.find((p) => p.category === 'cpu');
            const gpuPart = rig.partMetadataSnapshot.find((p) => p.category === 'gpu');
            const severityVariant =
              rig.compatibilitySeverity === 'ERROR'
                ? 'error'
                : rig.compatibilitySeverity === 'WARNING'
                  ? 'warning'
                  : 'success';

            return (
              <NeonCard key={rig.id} className="p-3.5 gap-3">
                {/* Header */}
                <View className="flex-row items-start justify-between gap-2">
                  <View className="flex-1 min-w-0 gap-1">
                    <Text
                      numberOfLines={1}
                      className="font-title text-title-lg text-on-surface"
                    >
                      {rig.name}
                    </Text>
                    <View className="flex-row flex-wrap items-center gap-2">
                      <Text
                        style={TABULAR_NUMS_STYLE}
                        className="font-mono text-mono-sm text-on-surface-variant"
                      >
                        {formatSavedDate(rig.createdAt, lang)}
                      </Text>
                      <SpecBadge
                        label={t('saved.cachedOffline')}
                        variant="success"
                        pill
                        icon={<WifiOff size={11} color={colors.onSuccessContainer} />}
                      />
                    </View>
                  </View>

                  <View className="items-end gap-1 shrink-0">
                    <SpecBadge
                      label={`${rig.estimatedWattage}W`}
                      variant="primary"
                      mono
                    />
                    <Text
                      style={TABULAR_NUMS_STYLE}
                      className="font-mono text-mono-sm text-on-surface-variant"
                    >
                      {formatPrice(rig.totalPriceUsd)}
                    </Text>
                  </View>
                </View>

                {/* CPU & GPU Miniature Telemetry Badges */}
                <View className="flex-row gap-2">
                  <View className="flex-1 flex-row items-center gap-2 p-2 rounded bg-surface border border-outline-variant min-w-0">
                    <Cpu size={15} color={colors.primary} />
                    <Text
                      numberOfLines={1}
                      className="font-mono text-mono-sm text-on-surface flex-1"
                    >
                      {cpuPart?.name ?? t('common.na')}
                    </Text>
                  </View>
                  <View className="flex-1 flex-row items-center gap-2 p-2 rounded bg-surface border border-outline-variant min-w-0">
                    <MonitorPlay size={15} color={colors.secondary} />
                    <Text
                      numberOfLines={1}
                      className="font-mono text-mono-sm text-on-surface flex-1"
                    >
                      {gpuPart?.name ?? t('common.na')}
                    </Text>
                  </View>
                </View>

                {/* Metadata strip */}
                <View className="flex-row items-center justify-between gap-2">
                  <Text
                    style={TABULAR_NUMS_STYLE}
                    className="font-mono text-mono-sm text-on-surface-variant"
                  >
                    {t('saved.partsCount', { count: rig.partMetadataSnapshot.length })}
                  </Text>
                  <SpecBadge
                    label={rig.compatibilitySeverity}
                    variant={severityVariant}
                    mono
                    icon={
                      rig.compatibilitySeverity === 'OK' ? (
                        <CheckCircle2 size={11} color={colors.onSuccessContainer} />
                      ) : undefined
                    }
                  />
                </View>

                {/* Actions Footer (3 distinct actions: Load, Share, Delete) */}
                <View className="pt-2.5 border-t border-outline-variant flex-row items-center justify-between gap-2">
                  <Pressable
                    onPress={() => handleLoad(rig)}
                    accessibilityRole="button"
                    className="flex-1 min-h-[44px] px-3 rounded bg-primary flex-row items-center justify-center gap-1.5 active:opacity-85"
                  >
                    <Wrench size={15} color={colors.onPrimary} />
                    <Text
                      numberOfLines={1}
                      className="font-label text-label-md text-on-primary"
                    >
                      {t('saved.loadIntoBuilder')}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => void handleShare(rig)}
                    accessibilityRole="button"
                    className={`min-h-[44px] px-3 rounded border flex-row items-center justify-center gap-1.5 active:border-primary ${
                      copiedRigId === rig.id
                        ? 'bg-success-container border-success/60'
                        : 'bg-surface-container-high border-outline-variant'
                    }`}
                  >
                    {copiedRigId === rig.id ? (
                      <Check size={15} color={colors.onSuccessContainer} />
                    ) : (
                      <Share2 size={15} color={colors.onSurfaceVariant} />
                    )}
                    <Text
                      numberOfLines={1}
                      className={`font-label text-label-sm ${
                        copiedRigId === rig.id ? 'text-on-success-container' : 'text-on-surface'
                      }`}
                    >
                      {t('saved.shareSpec')}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => handleDelete(rig)}
                    accessibilityRole="button"
                    accessibilityLabel={`${t('common.delete')} ${rig.name}`}
                    className="w-11 h-11 rounded bg-error-container border border-error/50 items-center justify-center active:opacity-80 shrink-0"
                  >
                    <Trash2 size={17} color={colors.onErrorContainer} />
                  </Pressable>
                </View>
              </NeonCard>
            );
          })}
        </ScrollView>
      )}
    </ScreenWrapper>
  );
}
