import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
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
  ArrowLeftRight,
  Check,
  ChevronRight,
  DollarSign,
  LayoutGrid,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react-native';

import { AppHeader } from '@/components/AppHeader';
import { CatalogCardSkeleton, CatalogSkeletonList } from '@/components/CatalogSkeleton';
import { CategoryIcon, HardwareThumbnail } from '@/components/HardwareThumbnail';
import { NeonCard } from '@/components/NeonCard';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { SpecBadge } from '@/components/SpecBadge';
import { EmptyState, ErrorState } from '@/components/StateViews';
import { useCurrencyFormatter } from '@/domain/currency';
import {
  ALL_HARDWARE_CATEGORIES,
  type HardwareCategory,
  type HardwareComponent,
} from '@/domain/hardware';
import { HardwareApiError, type CatalogSortOrder } from '@/services/hardwareApi';
import { notifyUser } from '@/services/platformActions';
import { useHardwareCatalog } from '@/services/useHardwareCatalog';
import { useRigStore } from '@/store/useRigStore';
import { GLOW_STYLES, TABULAR_NUMS_STYLE } from '@/theme/tokens';
import { useThemeColors } from '@/theme/useThemeColors';

const CATEGORY_PILLS: Array<HardwareCategory | 'all'> = ['all', ...ALL_HARDWARE_CATEGORIES];

const SORT_CYCLE: CatalogSortOrder[] = ['relevance', 'price_asc', 'price_desc', 'name_asc'];

interface HardwareCardProps {
  item: HardwareComponent;
  inBuildCount: number;
  isInCompare: boolean;
  isPickerMode: boolean;
  onViewSpecs: (id: string) => void;
  onAddToBuild: (item: HardwareComponent) => void;
  onToggleCompare: (item: HardwareComponent) => void;
}

const HardwareCatalogCard = React.memo(function HardwareCatalogCard({
  item,
  inBuildCount,
  isInCompare,
  isPickerMode,
  onViewSpecs,
  onAddToBuild,
  onToggleCompare,
}: HardwareCardProps) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const { formatPrice } = useCurrencyFormatter();
  const isInBuild = inBuildCount > 0;
  const isMultiSlot = item.category === 'ram' || item.category === 'storage';

  const priceDisplay = formatPrice(item.priceUsd);

  return (
    <NeonCard
      tone={isInBuild ? 'primary' : 'default'}
      className="p-3 mb-3 gap-3"
    >
      {/* Tapping the card header opens full technical specs (single entry point, no duplicate "View Specs" button) */}
      <Pressable
        onPress={() => onViewSpecs(item.id)}
        accessibilityRole="button"
        accessibilityLabel={`${item.brand} ${item.name} - ${t('catalog.viewSpecs')}`}
        className="flex-row items-center gap-3 active:opacity-85"
      >
        <HardwareThumbnail
          uri={item.imageUrl}
          category={item.category}
          className="w-20 h-20"
          iconSize={22}
        />

        <View className="flex-1 min-w-0 gap-1">
          <View className="flex-row items-center justify-between gap-2">
            <SpecBadge label={item.brand} variant="secondary" />
            <View className="flex-row items-center gap-1 shrink-0">
              <Text
                style={TABULAR_NUMS_STYLE}
                className={`font-mono-bold text-mono-md ${
                  item.priceUsd > 0 ? 'text-primary' : 'text-on-surface-variant'
                }`}
              >
                {priceDisplay}
              </Text>
              <ChevronRight size={15} color={colors.onSurfaceVariant} />
            </View>
          </View>

          <Text
            numberOfLines={2}
            className="font-title text-title-md text-on-surface"
          >
            {item.name}
          </Text>

          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            style={TABULAR_NUMS_STYLE}
            className="font-mono text-mono-sm text-on-surface-variant"
          >
            {item.summarySpec}
          </Text>
        </View>
      </Pressable>

      {/* Footer: Strictly distinct actions (Compare toggle + Add to Build) */}
      <View className="pt-2 border-t border-outline-variant flex-row items-center justify-end gap-2">
        {!isPickerMode ? (
          <Pressable
            onPress={() => onToggleCompare(item)}
            accessibilityRole="button"
            accessibilityLabel={t('catalog.compareAction')}
            accessibilityState={{ selected: isInCompare }}
            className={`min-h-[44px] px-3 rounded border flex-row items-center gap-1.5 active:opacity-80 ${
              isInCompare
                ? 'bg-secondary-container border-secondary/80'
                : 'bg-surface-container-high border-outline-variant'
            }`}
          >
            <ArrowLeftRight
              size={15}
              color={isInCompare ? colors.onSecondaryContainer : colors.onSurfaceVariant}
            />
            <Text
              numberOfLines={1}
              className={`font-label text-label-sm ${
                isInCompare ? 'text-on-secondary-container' : 'text-on-surface-variant'
              }`}
            >
              {t('catalog.compareAction')}
            </Text>
          </Pressable>
        ) : null}

        <Pressable
          onPress={() => onAddToBuild(item)}
          accessibilityRole="button"
          className={`flex-1 min-h-[44px] px-3.5 rounded flex-row items-center justify-center gap-1.5 border active:opacity-80 ${
            isInBuild && !isPickerMode
              ? 'bg-success-container border-success/60'
              : 'bg-primary-container border-primary/60'
          }`}
        >
          {isInBuild && !isPickerMode ? (
            <Check size={15} color={colors.onSuccessContainer} />
          ) : (
            <Plus size={15} color={colors.onPrimaryContainer} />
          )}
          <Text
            numberOfLines={1}
            className={`font-label text-label-md ${
              isInBuild && !isPickerMode
                ? 'text-on-success-container'
                : 'text-on-primary-container'
            }`}
          >
            {isPickerMode
              ? t('common.select')
              : isInBuild
                ? isMultiSlot && inBuildCount > 1
                  ? t('catalog.inBuildCount', { count: inBuildCount })
                  : t('catalog.addedToBuild')
                : t('catalog.addToBuild')}
          </Text>
        </Pressable>
      </View>
    </NeonCard>
  );
});

export function CatalogScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const colors = useThemeColors();

  const pickerTargetCategory = useRigStore((s) => s.pickerTargetCategory);
  const setPickerTargetCategory = useRigStore((s) => s.setPickerTargetCategory);
  const activeBuild = useRigStore((s) => s.activeBuild);
  const compareCategory = useRigStore((s) => s.compareCategory);
  const compareItems = useRigStore((s) => s.compareItems);
  const addComponentToBuild = useRigStore((s) => s.addComponentToBuild);
  const toggleCompareItem = useRigStore((s) => s.toggleCompareItem);

  const [selectedCategory, setSelectedCategory] = useState<HardwareCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<CatalogSortOrder>('relevance');
  const [onlyWithPrice, setOnlyWithPrice] = useState(false);

  useEffect(() => {
    if (pickerTargetCategory) {
      setSelectedCategory(pickerTargetCategory);
    }
  }, [pickerTargetCategory]);

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isRefetching,
  } = useHardwareCatalog({
    category: selectedCategory,
    searchQuery,
    sort: sortOrder,
    onlyWithPrice,
  });

  const items = useMemo(
    () => data?.pages.flatMap((page) => page.items) ?? [],
    [data]
  );

  const totalCount = data?.pages[0]?.totalCount ?? 0;
  const source = data?.pages[0]?.source ?? 'online_dataset';

  const formattedCount = useMemo(() => {
    const locale = i18n.language?.startsWith('en') ? 'en-US' : 'pt-BR';
    return totalCount.toLocaleString(locale);
  }, [totalCount, i18n.language]);

  const buildCounts = useMemo(() => {
    const counts = new Map<string, number>();
    const bump = (id?: string) => {
      if (!id) return;
      counts.set(id, (counts.get(id) ?? 0) + 1);
    };
    bump(activeBuild.cpu?.id);
    bump(activeBuild.cpuCooler?.id);
    bump(activeBuild.motherboard?.id);
    bump(activeBuild.gpu?.id);
    bump(activeBuild.psu?.id);
    bump(activeBuild.pcCase?.id);
    activeBuild.ram.forEach((r) => bump(r.id));
    activeBuild.storage.forEach((s) => bump(s.id));
    return counts;
  }, [activeBuild]);

  const compareIds = useMemo(
    () => new Set(compareItems.map((i) => i.id)),
    [compareItems]
  );

  const handleViewSpecs = useCallback(
    (id: string) => {
      router.push({ pathname: '/component/[id]', params: { id } });
    },
    [router]
  );

  const handleAddToBuild = useCallback(
    (item: HardwareComponent) => {
      const wasPicker = pickerTargetCategory !== null;
      addComponentToBuild(item);
      if (wasPicker) {
        router.navigate('/(tabs)/builder');
      }
    },
    [addComponentToBuild, pickerTargetCategory, router]
  );

  const handleToggleCompare = useCallback(
    (item: HardwareComponent) => {
      const result = toggleCompareItem(item);
      if (result === 'max_reached') {
        notifyUser(t('compare.title'), t('compare.maxReached'));
      }
    },
    [toggleCompareItem, t]
  );

  const handleCycleSort = useCallback(() => {
    setSortOrder((prev) => {
      const nextIndex = (SORT_CYCLE.indexOf(prev) + 1) % SORT_CYCLE.length;
      return SORT_CYCLE[nextIndex];
    });
  }, []);

  const handleResetFilters = useCallback(() => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSortOrder('relevance');
    setOnlyWithPrice(false);
    setPickerTargetCategory(null);
  }, [setPickerTargetCategory]);

  const sortLabel =
    sortOrder === 'price_asc'
      ? t('catalog.sortPriceAsc')
      : sortOrder === 'price_desc'
        ? t('catalog.sortPriceDesc')
        : sortOrder === 'name_asc'
          ? t('catalog.sortNameAsc')
          : t('catalog.sortRelevance');

  const errorSubtitle =
    error instanceof HardwareApiError && error.isRateLimited
      ? t('catalog.rateLimited')
      : t('catalog.errorSubtitle');

  const renderItem = useCallback(
    ({ item }: { item: HardwareComponent }) => (
      <HardwareCatalogCard
        item={item}
        inBuildCount={buildCounts.get(item.id) ?? 0}
        isInCompare={compareIds.has(item.id)}
        isPickerMode={pickerTargetCategory !== null}
        onViewSpecs={handleViewSpecs}
        onAddToBuild={handleAddToBuild}
        onToggleCompare={handleToggleCompare}
      />
    ),
    [
      buildCounts,
      compareIds,
      pickerTargetCategory,
      handleViewSpecs,
      handleAddToBuild,
      handleToggleCompare,
    ]
  );

  const showCompareTray = !pickerTargetCategory && compareItems.length > 0;

  return (
    <ScreenWrapper>
      <AppHeader title={t('catalog.title')} showBrandMark />

      {/* Picker Mode Banner when launched from PC Builder */}
      {pickerTargetCategory ? (
        <View className="bg-primary-container border-b border-primary/50 px-4 py-2 flex-row items-center justify-between gap-2">
          <Text
            numberOfLines={1}
            className="font-label text-label-md text-on-primary-container flex-1"
          >
            {t('catalog.pickerBanner', {
              category: t(`categories.${pickerTargetCategory}`),
            })}
          </Text>
          <Pressable
            onPress={() => setPickerTargetCategory(null)}
            accessibilityRole="button"
            className="min-h-[36px] px-3 rounded bg-surface border border-primary/50 items-center justify-center"
          >
            <Text className="font-label text-label-sm text-primary">
              {t('catalog.pickerCancel')}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {/* Search & Filter Header */}
      <View className="px-4 pt-3 pb-2 gap-2.5 bg-surface">
        <View
          className="flex-row items-center gap-2 pl-3 pr-1.5 py-1 rounded-md bg-surface-container border border-primary/50"
          style={GLOW_STYLES.cyan}
        >
          <Search size={18} color={colors.primary} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={t('catalog.searchPlaceholder')}
            placeholderTextColor={colors.onSurfaceVariant}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            accessibilityLabel={t('catalog.searchPlaceholder')}
            className="flex-1 min-h-[42px] font-body text-body-md text-on-surface py-0"
          />
          {searchQuery.length > 0 ? (
            <Pressable
              onPress={() => setSearchQuery('')}
              accessibilityRole="button"
              accessibilityLabel={t('common.clear')}
              className="w-10 h-10 rounded items-center justify-center"
            >
              <X size={16} color={colors.onSurfaceVariant} />
            </Pressable>
          ) : null}
          <Pressable
            onPress={handleCycleSort}
            accessibilityRole="button"
            accessibilityLabel={t('catalog.sortLabel')}
            className="min-h-[42px] px-2.5 rounded bg-surface-container-high border border-outline-variant flex-row items-center gap-1.5 active:border-primary"
          >
            <SlidersHorizontal size={15} color={colors.primary} />
            <Text
              numberOfLines={1}
              className="font-mono text-mono-sm text-on-surface"
            >
              {sortLabel}
            </Text>
          </Pressable>
        </View>

        {/* Horizontal Category Pills (44dp touch targets, bilingual-safe) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingRight: 8 }}
        >
          {CATEGORY_PILLS.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => {
                  setSelectedCategory(cat);
                  if (pickerTargetCategory && cat !== pickerTargetCategory) {
                    setPickerTargetCategory(null);
                  }
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                style={isSelected ? GLOW_STYLES.cyan : undefined}
                className={`min-h-[44px] px-3.5 rounded-full flex-row items-center gap-1.5 border ${
                  isSelected
                    ? 'bg-primary-container border-primary'
                    : 'bg-surface-container border-outline-variant'
                }`}
              >
                {cat === 'all' ? (
                  <LayoutGrid
                    size={15}
                    color={isSelected ? colors.onPrimaryContainer : colors.onSurfaceVariant}
                  />
                ) : (
                  <CategoryIcon
                    category={cat}
                    size={15}
                    color={isSelected ? colors.onPrimaryContainer : colors.onSurfaceVariant}
                  />
                )}
                <Text
                  numberOfLines={1}
                  className={`font-label text-label-md ${
                    isSelected ? 'text-on-primary-container' : 'text-on-surface-variant'
                  }`}
                >
                  {t(`categories.${cat}`)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Section Header + Priced Filter */}
        <View className="flex-row items-center justify-between gap-2 pt-0.5">
          <Text
            numberOfLines={1}
            className="font-headline text-title-lg text-on-surface flex-1"
          >
            {selectedCategory === 'all'
              ? t('catalog.featuredTitle')
              : t(`categories.${selectedCategory}`)}
          </Text>

          <View className="flex-row items-center gap-2 shrink-0">
            <Pressable
              onPress={() => setOnlyWithPrice((prev) => !prev)}
              accessibilityRole="switch"
              accessibilityState={{ checked: onlyWithPrice }}
              className={`min-h-[32px] px-2.5 rounded-full border flex-row items-center gap-1 ${
                onlyWithPrice
                  ? 'bg-primary-container border-primary/70'
                  : 'bg-surface-container border-outline-variant'
              }`}
            >
              <DollarSign
                size={12}
                color={onlyWithPrice ? colors.onPrimaryContainer : colors.onSurfaceVariant}
              />
              <Text
                numberOfLines={1}
                className={`font-mono text-mono-sm ${
                  onlyWithPrice ? 'text-on-primary-container' : 'text-on-surface-variant'
                }`}
              >
                {t('catalog.pricedOnly')}
              </Text>
            </Pressable>

            <Text
              numberOfLines={1}
              style={TABULAR_NUMS_STYLE}
              className="font-mono text-mono-sm text-primary shrink-0"
            >
              {source === 'custom_api'
                ? t('catalog.liveApiBadge', { total: formattedCount })
                : t('catalog.onlineDbBadge', { total: formattedCount })}
            </Text>
          </View>
        </View>
      </View>

      {/* Main List Body */}
      {isLoading ? (
        <CatalogSkeletonList count={4} />
      ) : isError ? (
        <ErrorState
          title={t('catalog.errorTitle')}
          subtitle={errorSubtitle}
          retryLabel={t('common.retry')}
          onRetry={() => void refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title={t('catalog.emptyTitle')}
          subtitle={t('catalog.emptySubtitle')}
          actionLabel={t('catalog.clearFilters')}
          onActionPress={handleResetFilters}
        />
      ) : (
        <View className="flex-1">
          <FlashList
            data={items}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            estimatedItemSize={154}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingTop: 4,
              paddingBottom: showCompareTray ? 84 : 24,
            }}
            onEndReached={() => {
              if (hasNextPage && !isFetchingNextPage) {
                void fetchNextPage();
              }
            }}
            onEndReachedThreshold={0.45}
            refreshing={isRefetching && !isFetchingNextPage}
            onRefresh={() => void refetch()}
            ListFooterComponent={
              isFetchingNextPage ? (
                <View className="pt-1">
                  <View className="flex-row items-center justify-between mb-2">
                    <Text className="font-label text-label-sm text-on-surface-variant">
                      {t('catalog.syncingFeed')}
                    </Text>
                    <RefreshCw size={14} color={colors.primary} />
                  </View>
                  <CatalogCardSkeleton />
                </View>
              ) : !hasNextPage && items.length > 0 ? (
                <View className="py-3 items-center">
                  <Text
                    style={TABULAR_NUMS_STYLE}
                    className="font-mono text-mono-sm text-on-surface-variant"
                  >
                    {t('catalog.endOfList', { total: formattedCount })}
                  </Text>
                </View>
              ) : null
            }
          />
        </View>
      )}

      {/* Non-intrusive Floating Compare Tray when items are queued */}
      {showCompareTray ? (
        <View className="absolute bottom-3 left-4 right-4">
          <Pressable
            onPress={() => router.navigate('/(tabs)/compare')}
            accessibilityRole="button"
            style={GLOW_STYLES.purple}
            className="min-h-[48px] px-4 rounded-full bg-secondary-container border border-secondary flex-row items-center justify-between gap-2 active:opacity-85"
          >
            <View className="flex-row items-center gap-2 flex-1 min-w-0">
              <ArrowLeftRight size={16} color={colors.onSecondaryContainer} />
              <Text
                numberOfLines={1}
                className="font-label text-label-md text-on-secondary-container flex-1"
              >
                {t('catalog.compareTray', {
                  count: compareItems.length,
                  category: t(`categories.${compareCategory}`),
                })}
              </Text>
            </View>
            <Text
              numberOfLines={1}
              className="font-mono-bold text-mono-sm text-primary shrink-0"
            >
              {t('catalog.openCompare')} →
            </Text>
          </Pressable>
        </View>
      ) : null}
    </ScreenWrapper>
  );
}
