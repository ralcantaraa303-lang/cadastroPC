import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { useTranslation } from 'react-i18next';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Check,
  Columns3,
  PlusCircle,
  Search,
  X,
} from 'lucide-react-native';

import { AppHeader } from '@/components/AppHeader';
import { CategoryIcon, HardwareThumbnail } from '@/components/HardwareThumbnail';
import { NeonCard } from '@/components/NeonCard';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { EmptyState, ErrorState } from '@/components/StateViews';
import { buildComparisonMatrix } from '@/domain/comparisonEngine';
import { useCurrencyFormatter } from '@/domain/currency';
import {
  ALL_HARDWARE_CATEGORIES,
  type HardwareComponent,
} from '@/domain/hardware';
import { useHardwareCatalog } from '@/services/useHardwareCatalog';
import { useRigStore } from '@/store/useRigStore';
import { GLOW_STYLES, TABULAR_NUMS_STYLE } from '@/theme/tokens';
import { useThemeColors } from '@/theme/useThemeColors';

const LABEL_COL_WIDTH = 112;
const ITEM_COL_WIDTH = 138;
const HEADER_HEIGHT = 160;
const ROW_HEIGHT = 54;

export function CompareScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const colors = useThemeColors();
  const { formatPrice, language, usdToBrlRate } = useCurrencyFormatter();

  const compareCategory = useRigStore((s) => s.compareCategory);
  const compareItems = useRigStore((s) => s.compareItems);
  const setCompareCategory = useRigStore((s) => s.setCompareCategory);
  const addToCompare = useRigStore((s) => s.addToCompare);
  const removeFromCompare = useRigStore((s) => s.removeFromCompare);

  const [differencesOnly, setDifferencesOnly] = useState(false);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');

  // Live online search across all 45,000+ components in the active category
  const {
    data: pickerData,
    isLoading: pickerLoading,
    isError: pickerError,
    refetch: refetchPicker,
    fetchNextPage: fetchMorePicker,
    hasNextPage: hasMorePicker,
    isFetchingNextPage: fetchingMorePicker,
  } = useHardwareCatalog({
    category: compareCategory,
    searchQuery: pickerSearch,
    sort: 'relevance',
    pageSize: 20,
    enabled: pickerVisible,
  });

  const categoryCandidates = useMemo(
    () => pickerData?.pages.flatMap((p) => p.items) ?? [],
    [pickerData]
  );

  const selectedIds = useMemo(
    () => new Set(compareItems.map((i) => i.id)),
    [compareItems]
  );

  const rows = useMemo(
    () =>
      buildComparisonMatrix(compareCategory, compareItems, differencesOnly, {
        language,
        usdToBrlRate,
      }),
    [compareCategory, compareItems, differencesOnly, language, usdToBrlRate]
  );

  const canAddMore = compareItems.length < 3;

  const handleOpenPicker = () => {
    setPickerSearch('');
    setPickerVisible(true);
  };

  const handlePickItem = useCallback(
    (item: HardwareComponent) => {
      if (selectedIds.has(item.id)) {
        removeFromCompare(item.id);
        return;
      }
      addToCompare(item);
      if (compareItems.length + 1 >= 3) {
        setPickerVisible(false);
      }
    },
    [selectedIds, removeFromCompare, addToCompare, compareItems.length]
  );

  return (
    <ScreenWrapper>
      <AppHeader title={t('compare.title')} />

      {/* Category Switcher & Differences Filter */}
      <View className="px-4 pt-3 pb-2.5 gap-2.5 bg-surface border-b border-outline-variant">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingRight: 8 }}
        >
          {ALL_HARDWARE_CATEGORIES.map((cat) => {
            const active = compareCategory === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => setCompareCategory(cat)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                className={`min-h-[40px] px-3 rounded-full flex-row items-center gap-1.5 border ${
                  active
                    ? 'bg-secondary-container border-secondary'
                    : 'bg-surface-container border-outline-variant'
                }`}
              >
                <CategoryIcon
                  category={cat}
                  size={14}
                  color={active ? colors.onSecondaryContainer : colors.onSurfaceVariant}
                />
                <Text
                  numberOfLines={1}
                  className={`font-label text-label-sm ${
                    active ? 'text-on-secondary-container' : 'text-on-surface-variant'
                  }`}
                >
                  {t(`categories.${cat}`)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View className="flex-row items-center justify-between gap-2">
          <Pressable
            onPress={() => setDifferencesOnly((prev) => !prev)}
            accessibilityRole="switch"
            accessibilityState={{ checked: differencesOnly }}
            style={differencesOnly ? GLOW_STYLES.cyan : undefined}
            className={`min-h-[44px] px-3.5 rounded-full border flex-row items-center gap-1.5 ${
              differencesOnly
                ? 'bg-primary-container border-primary'
                : 'bg-surface-container border-outline-variant'
            }`}
          >
            <Columns3
              size={15}
              color={differencesOnly ? colors.onPrimaryContainer : colors.onSurfaceVariant}
            />
            <Text
              numberOfLines={1}
              className={`font-label text-label-md ${
                differencesOnly ? 'text-on-primary-container' : 'text-on-surface-variant'
              }`}
            >
              {t('compare.differencesOnly')}
            </Text>
          </Pressable>

          {/* Status counter only — adding components happens strictly in the empty CTA or matrix +Add slot */}
          <Text
            numberOfLines={1}
            style={TABULAR_NUMS_STYLE}
            className="font-mono text-mono-sm text-primary"
          >
            {compareItems.length} / 3
          </Text>
        </View>
      </View>

      {/* Matrix Body: Sticky Left Metric Column + Synchronized Horizontal Scroll */}
      {compareItems.length === 0 ? (
        <EmptyState
          title={t('compare.emptyTitle')}
          subtitle={t('compare.emptySubtitle')}
          actionLabel={t('compare.pickFromCatalog')}
          onActionPress={handleOpenPicker}
          icon={<ArrowLeftRight size={26} color={colors.primary} />}
        />
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
          showsVerticalScrollIndicator={false}
        >
          <View className="rounded-md bg-surface-container border border-outline-variant overflow-hidden flex-row">
            {/* STICKY LEFT COLUMN: Metric Header + Spec Labels */}
            <View
              style={{ width: LABEL_COL_WIDTH }}
              className="bg-surface-container-high border-r border-outline-variant z-10"
            >
              <View
                style={{ height: HEADER_HEIGHT }}
                className="p-2.5 justify-end border-b border-outline-variant"
              >
                <Text className="font-headline text-label-lg text-on-surface">
                  {t('compare.metricHeader')}
                </Text>
                <Text
                  numberOfLines={1}
                  className="font-mono text-mono-sm text-primary mt-1"
                >
                  {t('compare.swipeHint')}
                </Text>
              </View>

              {rows.map((row) => (
                <View
                  key={`label-${row.key}`}
                  style={{ height: ROW_HEIGHT }}
                  className="px-2.5 justify-center border-b border-outline-variant"
                >
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.85}
                    className="font-body text-body-sm text-on-surface"
                  >
                    {t(row.labelKey)}
                  </Text>
                  {row.betterDirection !== 'NEUTRAL' ? (
                    <View className="flex-row items-center gap-0.5 mt-0.5">
                      {row.betterDirection === 'HIGHER' ? (
                        <ArrowUp size={10} color={colors.primary} />
                      ) : (
                        <ArrowDown size={10} color={colors.success} />
                      )}
                      <Text className="font-mono text-[10px] text-on-surface-variant">
                        {row.betterDirection === 'HIGHER'
                          ? t('compare.higherWins')
                          : t('compare.lowerWins')}
                      </Text>
                    </View>
                  ) : null}
                </View>
              ))}
            </View>

            {/* SYNCHRONIZED HORIZONTAL SCROLL: Component Headers + Aligned Spec Columns */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              bounces={false}
              className="flex-1"
            >
              <View>
                {/* Component Header Cards Row */}
                <View
                  style={{ height: HEADER_HEIGHT }}
                  className="flex-row border-b border-outline-variant"
                >
                  {compareItems.map((item, idx) => (
                    <View
                      key={item.id}
                      style={{ width: ITEM_COL_WIDTH }}
                      className={`p-2 justify-between border-r border-outline-variant ${
                        idx === 0 ? 'bg-primary-container/15' : 'bg-surface-container'
                      }`}
                    >
                      <View className="flex-row items-start justify-between gap-1">
                        <Pressable
                          onPress={() =>
                            router.push({ pathname: '/component/[id]', params: { id: item.id } })
                          }
                          className="flex-1"
                        >
                          <HardwareThumbnail
                            uri={item.imageUrl}
                            category={item.category}
                            className="w-full h-14"
                            iconSize={20}
                            showCategoryCode={false}
                          />
                        </Pressable>
                        <Pressable
                          onPress={() => removeFromCompare(item.id)}
                          accessibilityRole="button"
                          accessibilityLabel={`${t('common.remove')} ${item.name}`}
                          className="w-8 h-8 rounded bg-surface border border-outline-variant items-center justify-center ml-1 active:border-error"
                        >
                          <X size={14} color={colors.onSurfaceVariant} />
                        </Pressable>
                      </View>

                      <View className="mt-1">
                        <Text
                          numberOfLines={1}
                          className={`font-label text-label-sm ${
                            idx === 0 ? 'text-primary' : 'text-on-secondary-container'
                          }`}
                        >
                          {item.brand}
                        </Text>
                        <Text
                          numberOfLines={2}
                          className="font-title text-label-md text-on-surface"
                        >
                          {item.name}
                        </Text>
                      </View>

                      <Text
                        style={TABULAR_NUMS_STYLE}
                        className="font-mono text-mono-sm text-on-surface-variant"
                      >
                        {formatPrice(item.priceUsd)}
                      </Text>
                    </View>
                  ))}

                  {canAddMore ? (
                    <Pressable
                      onPress={handleOpenPicker}
                      style={{ width: 112 }}
                      accessibilityRole="button"
                      className="p-2.5 items-center justify-center bg-surface border-r border-outline-variant gap-1.5 active:bg-primary-container/20"
                    >
                      <PlusCircle size={22} color={colors.primary} />
                      <Text
                        numberOfLines={2}
                        className="font-label text-label-sm text-primary text-center"
                      >
                        {t('compare.addComponent')}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>

                {/* Aligned Metric Value Rows */}
                {rows.length === 0 ? (
                  <View className="p-5 items-center justify-center">
                    <Text className="font-body text-body-sm text-on-surface-variant">
                      {t('compare.noDifferences')}
                    </Text>
                  </View>
                ) : (
                  rows.map((row) => (
                    <View
                      key={`values-${row.key}`}
                      style={{ height: ROW_HEIGHT }}
                      className="flex-row border-b border-outline-variant"
                    >
                      {row.values.map((cell) => (
                        <View
                          key={`${row.key}-${cell.itemId}`}
                          style={{ width: ITEM_COL_WIDTH }}
                          className="px-2 items-center justify-center border-r border-outline-variant"
                        >
                          <View
                            style={cell.isWinner ? GLOW_STYLES.cyan : undefined}
                            className={`px-2 py-1 rounded-sm ${
                              cell.isWinner
                                ? 'bg-primary-container border border-primary/70'
                                : ''
                            }`}
                          >
                            <Text
                              numberOfLines={1}
                              adjustsFontSizeToFit
                              minimumFontScale={0.82}
                              style={TABULAR_NUMS_STYLE}
                              className={`font-mono text-mono-sm ${
                                cell.isWinner
                                  ? 'text-on-primary-container font-mono-bold'
                                  : row.allEqual
                                    ? 'text-on-surface-variant'
                                    : 'text-on-surface'
                              }`}
                            >
                              {cell.formatted}
                            </Text>
                          </View>
                        </View>
                      ))}

                      {canAddMore ? (
                        <View
                          style={{ width: 112 }}
                          className="items-center justify-center border-r border-outline-variant"
                        >
                          <Text className="font-mono text-mono-sm text-outline">--</Text>
                        </View>
                      ) : null}
                    </View>
                  ))
                )}
              </View>
            </ScrollView>
          </View>
        </ScrollView>
      )}

      {/* Online Searchable Modal Picker to Add 2nd or 3rd Component from Same Category */}
      <Modal
        visible={pickerVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPickerVisible(false)}
      >
        <View className="flex-1 bg-black/80 justify-end">
          <NeonCard
            tone="primary"
            className="h-[80%] rounded-t-lg rounded-b-none p-4 gap-3"
          >
            <View className="flex-row items-center justify-between gap-2 pb-2 border-b border-outline-variant">
              <Text className="font-headline text-title-lg text-on-surface flex-1">
                {t('compare.selectModalTitle', {
                  category: t(`categories.${compareCategory}`),
                })}
              </Text>
              <Pressable
                onPress={() => setPickerVisible(false)}
                accessibilityRole="button"
                accessibilityLabel={t('common.close')}
                className="w-11 h-11 rounded bg-surface-container-high border border-outline-variant items-center justify-center"
              >
                <X size={18} color={colors.onSurfaceVariant} />
              </Pressable>
            </View>

            {/* Live Online Search Input inside Compare Modal */}
            <View className="flex-row items-center gap-2 px-3 rounded-md bg-surface border border-primary/50">
              <Search size={16} color={colors.primary} />
              <TextInput
                value={pickerSearch}
                onChangeText={setPickerSearch}
                placeholder={t('compare.searchCategoryPlaceholder', {
                  category: t(`categories.${compareCategory}`),
                })}
                placeholderTextColor={colors.onSurfaceVariant}
                autoCapitalize="none"
                autoCorrect={false}
                className="flex-1 min-h-[42px] font-body text-body-md text-on-surface py-0"
              />
              {pickerSearch.length > 0 ? (
                <Pressable
                  onPress={() => setPickerSearch('')}
                  className="w-9 h-9 items-center justify-center"
                >
                  <X size={15} color={colors.onSurfaceVariant} />
                </Pressable>
              ) : null}
            </View>

            {pickerLoading ? (
              <View className="flex-1 items-center justify-center">
                <ActivityIndicator size="large" color={colors.primary} />
              </View>
            ) : pickerError ? (
              <ErrorState
                title={t('catalog.errorTitle')}
                subtitle={t('catalog.errorSubtitle')}
                retryLabel={t('common.retry')}
                onRetry={() => void refetchPicker()}
              />
            ) : categoryCandidates.length === 0 ? (
              <EmptyState
                title={t('catalog.emptyTitle')}
                subtitle={t('catalog.emptySubtitle')}
              />
            ) : (
              <View className="flex-1">
                <FlashList
                  data={categoryCandidates}
                  keyExtractor={(item) => item.id}
                  estimatedItemSize={78}
                  onEndReached={() => {
                    if (hasMorePicker && !fetchingMorePicker) {
                      void fetchMorePicker();
                    }
                  }}
                  onEndReachedThreshold={0.45}
                  contentContainerStyle={{ paddingBottom: 20 }}
                  renderItem={({ item: candidate }) => {
                    const isSelected = selectedIds.has(candidate.id);
                    return (
                      <Pressable
                        onPress={() => handlePickItem(candidate)}
                        className={`p-3 mb-2.5 rounded-md border flex-row items-center justify-between gap-3 ${
                          isSelected
                            ? 'bg-primary-container/30 border-primary'
                            : 'bg-surface border-outline-variant'
                        }`}
                      >
                        <View className="flex-row items-center gap-3 flex-1 min-w-0">
                          <HardwareThumbnail
                            uri={candidate.imageUrl}
                            category={candidate.category}
                            className="w-12 h-12"
                            iconSize={18}
                            showCategoryCode={false}
                          />
                          <View className="flex-1 min-w-0">
                            <Text
                              numberOfLines={1}
                              className="font-title text-title-md text-on-surface"
                            >
                              {candidate.name}
                            </Text>
                            <Text
                              numberOfLines={1}
                              style={TABULAR_NUMS_STYLE}
                              className="font-mono text-mono-sm text-on-surface-variant"
                            >
                              {candidate.summarySpec} •{' '}
                              {formatPrice(candidate.priceUsd)}
                            </Text>
                          </View>
                        </View>
                        <View
                          className={`w-9 h-9 rounded-full items-center justify-center border ${
                            isSelected
                              ? 'bg-primary border-primary'
                              : 'bg-surface-container-high border-outline'
                          }`}
                        >
                          {isSelected ? (
                            <Check size={16} color={colors.onPrimary} />
                          ) : (
                            <PlusCircle size={16} color={colors.primary} />
                          )}
                        </View>
                      </Pressable>
                    );
                  }}
                  ListFooterComponent={
                    fetchingMorePicker ? (
                      <View className="py-3 items-center">
                        <ActivityIndicator size="small" color={colors.primary} />
                      </View>
                    ) : null
                  }
                />
              </View>
            )}
          </NeonCard>
        </View>
      </Modal>
    </ScreenWrapper>
  );
}
