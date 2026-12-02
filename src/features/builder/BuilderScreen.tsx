import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Layers,
  Plus,
  RotateCcw,
  Save,
  X,
} from 'lucide-react-native';

import { AppHeader } from '@/components/AppHeader';
import { CategoryIcon, HardwareThumbnail } from '@/components/HardwareThumbnail';
import { NeonCard } from '@/components/NeonCard';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { SpecBadge } from '@/components/SpecBadge';
import { evaluateRigCompatibility } from '@/domain/compatibilityEngine';
import { useCurrencyFormatter } from '@/domain/currency';
import {
  type HardwareCategory,
  type HardwareComponent,
} from '@/domain/hardware';
import { confirmAction, notifyUser } from '@/services/platformActions';
import { computeBuildTotalPrice, useRigStore } from '@/store/useRigStore';
import { GLOW_STYLES, TABULAR_NUMS_STYLE } from '@/theme/tokens';
import { useThemeColors } from '@/theme/useThemeColors';

interface SingleSlotCardProps {
  category: HardwareCategory;
  label: string;
  item: HardwareComponent | null;
  detailText?: string;
  detailTone?: 'neutral' | 'success' | 'warning' | 'error';
  hasError?: boolean;
  onSelect: () => void;
  onRemove: () => void;
  onOpenSpecs: (id: string) => void;
}

function SingleSlotCard({
  category,
  label,
  item,
  detailText,
  detailTone = 'neutral',
  hasError = false,
  onSelect,
  onRemove,
  onOpenSpecs,
}: SingleSlotCardProps) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const { formatPrice } = useCurrencyFormatter();

  if (!item) {
    return (
      <Pressable
        onPress={onSelect}
        accessibilityRole="button"
        accessibilityLabel={`${label} - ${t('builder.selectComponent')}`}
        className="min-h-[68px] rounded-md bg-surface-container border border-dashed border-primary/60 p-3 flex-row items-center justify-between gap-3 active:bg-primary-container/20"
      >
        <View className="flex-row items-center gap-3 flex-1 min-w-0">
          <View className="w-11 h-11 rounded bg-surface border border-outline-variant items-center justify-center shrink-0">
            <CategoryIcon category={category} size={20} color={colors.primary} />
          </View>
          <View className="flex-1 min-w-0">
            <Text numberOfLines={1} className="font-label text-label-sm text-primary">
              {label}
            </Text>
            <Text numberOfLines={1} className="font-body text-body-sm text-on-surface-variant">
              {t('builder.emptySlot')}
            </Text>
          </View>
        </View>
        <Text numberOfLines={1} className="font-label text-label-md text-primary shrink-0">
          {t('builder.selectComponent')}
        </Text>
      </Pressable>
    );
  }

  const detailColorClass =
    detailTone === 'success'
      ? 'text-success'
      : detailTone === 'warning'
        ? 'text-warning'
        : detailTone === 'error'
          ? 'text-error'
          : 'text-on-surface-variant';

  return (
    <NeonCard tone={hasError ? 'error' : 'default'} className="p-3">
      <View className="flex-row items-center justify-between gap-2">
        <Pressable
          onPress={() => onOpenSpecs(item.id)}
          className="flex-row items-center gap-3 flex-1 min-w-0 active:opacity-80"
        >
          <HardwareThumbnail
            uri={item.imageUrl}
            category={item.category}
            className="w-12 h-12"
            iconSize={18}
            showCategoryCode={false}
          />
          <View className="flex-1 min-w-0 gap-0.5">
            <View className="flex-row items-center justify-between gap-1">
              <Text numberOfLines={1} className="font-label text-label-sm text-primary">
                {label}
              </Text>
              {item.priceUsd > 0 ? (
                <Text
                  style={TABULAR_NUMS_STYLE}
                  className="font-mono text-mono-sm text-on-surface-variant"
                >
                  {formatPrice(item.priceUsd)}
                </Text>
              ) : null}
            </View>
            <Text numberOfLines={1} className="font-title text-title-md text-on-surface">
              {item.name}
            </Text>
            <Text
              numberOfLines={1}
              style={TABULAR_NUMS_STYLE}
              className={`font-mono text-mono-sm ${detailColorClass}`}
            >
              {detailText ?? item.summarySpec}
            </Text>
          </View>
        </Pressable>

        <View className="flex-row items-center gap-1.5 shrink-0">
          <Pressable
            onPress={onSelect}
            accessibilityRole="button"
            accessibilityLabel={`${t('common.swap')} ${label}`}
            className="w-11 h-11 rounded bg-surface-container-high border border-outline-variant items-center justify-center active:border-primary"
          >
            <ArrowLeftRight size={17} color={colors.onSurfaceVariant} />
          </Pressable>
          <Pressable
            onPress={onRemove}
            accessibilityRole="button"
            accessibilityLabel={`${t('common.remove')} ${label}`}
            className="w-11 h-11 rounded bg-surface-container-high border border-outline-variant items-center justify-center active:border-error"
          >
            <X size={17} color={colors.onSurfaceVariant} />
          </Pressable>
        </View>
      </View>
    </NeonCard>
  );
}

export function BuilderScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const colors = useThemeColors();
  const { formatPrice, formatZero } = useCurrencyFormatter();

  const activeBuild = useRigStore((s) => s.activeBuild);
  const setPickerTargetCategory = useRigStore((s) => s.setPickerTargetCategory);
  const removeSingleSlot = useRigStore((s) => s.removeSingleSlot);
  const removeRamAtIndex = useRigStore((s) => s.removeRamAtIndex);
  const removeStorageAtIndex = useRigStore((s) => s.removeStorageAtIndex);
  const resetActiveBuild = useRigStore((s) => s.resetActiveBuild);
  const saveCurrentBuild = useRigStore((s) => s.saveCurrentBuild);

  const [drawerOpen, setDrawerOpen] = useState(true);
  const [saveModalVisible, setSaveModalVisible] = useState(false);
  const [rigNameInput, setRigNameInput] = useState('');
  const [justSaved, setJustSaved] = useState(false);

  const report = useMemo(() => evaluateRigCompatibility(activeBuild), [activeBuild]);
  const totalPrice = useMemo(() => computeBuildTotalPrice(activeBuild), [activeBuild]);

  const openPickerFor = (category: HardwareCategory) => {
    setPickerTargetCategory(category);
    router.navigate('/(tabs)/catalog');
  };

  const openSpecs = (id: string) => {
    router.push({ pathname: '/component/[id]', params: { id } });
  };

  const handleConfirmReset = () => {
    if (report.isEmpty) return;
    confirmAction({
      title: t('builder.resetConfirmTitle'),
      message: t('builder.resetConfirmMessage'),
      confirmLabel: t('builder.resetBuild'),
      cancelLabel: t('common.cancel'),
      destructive: true,
      onConfirm: () => resetActiveBuild(),
    });
  };

  const handleOpenSaveModal = () => {
    if (report.isEmpty) {
      notifyUser(t('builder.saveModalTitle'), t('builder.noPartsToSave'));
      return;
    }
    const defaultName = activeBuild.cpu
      ? `${activeBuild.cpu.brand} ${activeBuild.gpu ? 'Custom Rig' : 'Build'}`
      : 'RigForge Build';
    setRigNameInput(defaultName);
    setSaveModalVisible(true);
  };

  const handleConfirmSave = () => {
    saveCurrentBuild(rigNameInput);
    setSaveModalVisible(false);
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2000);
  };

  const severityConfig = useMemo(() => {
    if (report.isEmpty) {
      return {
        pillBg: 'bg-surface-container-high border-outline',
        pillText: 'text-on-surface',
        drawerBorder: 'border-outline-variant',
        headerColor: 'text-primary',
        headerText: t('builder.readyToBuild'),
        pillLabel: t('builder.progressLabel', { filled: 0 }),
        icon: <Layers size={15} color={colors.primary} />,
        barColor: colors.outline,
      };
    }
    if (report.severity === 'ERROR') {
      const count = report.errors.length;
      return {
        pillBg: 'bg-error-container border-error/70',
        pillText: 'text-on-error-container',
        drawerBorder: 'border-error/60',
        headerColor: 'text-error',
        headerText: t('compatibility.drawerHeaderError'),
        pillLabel:
          count === 1
            ? t('compatibility.status.ERROR', { count })
            : t('compatibility.status.ERROR_plural', { count }),
        icon: <AlertCircle size={15} color={colors.error} />,
        barColor: colors.error,
      };
    }
    if (report.severity === 'WARNING') {
      const count = report.warnings.length;
      return {
        pillBg: 'bg-warning-container border-warning/70',
        pillText: 'text-on-warning-container',
        drawerBorder: 'border-warning/60',
        headerColor: 'text-warning',
        headerText: t('compatibility.drawerHeaderWarning'),
        pillLabel:
          count === 1
            ? t('compatibility.status.WARNING', { count })
            : t('compatibility.status.WARNING_plural', { count }),
        icon: <AlertTriangle size={15} color={colors.warning} />,
        barColor: colors.warning,
      };
    }
    return {
      pillBg: 'bg-success-container border-success/60',
      pillText: 'text-on-success-container',
      drawerBorder: 'border-success/50',
      headerColor: 'text-success',
      headerText: t('compatibility.drawerHeaderOk'),
      pillLabel: t('compatibility.status.OK'),
      icon: <CheckCircle2 size={15} color={colors.success} />,
      barColor: colors.primary,
    };
  }, [report.isEmpty, report.severity, report.errors.length, report.warnings.length, t, colors]);

  const meterPercent = useMemo(() => {
    if (report.isEmpty) return 0;
    if (report.wattage.psuWattage <= 0) {
      return Math.min(100, Math.round((report.wattage.totalEstimatedWatts / 1000) * 100));
    }
    return Math.min(100, Math.round(report.wattage.loadRatio * 100));
  }, [report.isEmpty, report.wattage]);

  const caseClearanceDetail = useMemo(() => {
    const { gpu, pcCase } = activeBuild;
    if (!pcCase) return undefined;
    if (!gpu) return pcCase.summarySpec;
    const margin = pcCase.maxGpuLengthMm - gpu.lengthMm;
    if (margin < 0) {
      return {
        text: t('builder.gpuFitError', { gpu: gpu.lengthMm, max: pcCase.maxGpuLengthMm }),
        tone: 'error' as const,
      };
    }
    if (margin <= 20) {
      return {
        text: t('builder.gpuFitTight', {
          gpu: gpu.lengthMm,
          max: pcCase.maxGpuLengthMm,
          margin,
        }),
        tone: 'warning' as const,
      };
    }
    return {
      text: t('builder.gpuFitOk', { gpu: gpu.lengthMm, max: pcCase.maxGpuLengthMm }),
      tone: 'success' as const,
    };
  }, [activeBuild, t]);

  const dimmCells = useMemo(() => {
    const totalSlotsToShow = Math.max(report.ramSlotsAvailable, report.ramSlotsUsed);
    const perStickCapacities: number[] = [];
    for (const kit of activeBuild.ram) {
      for (let i = 0; i < kit.moduleCount; i += 1) {
        perStickCapacities.push(kit.capacityPerModuleGb);
      }
    }
    return Array.from({ length: totalSlotsToShow }).map((_, idx) => {
      const cap = perStickCapacities[idx];
      const isOverflow = idx >= report.ramSlotsAvailable;
      return {
        slotName: `${idx < 2 ? 'A' : 'B'}${(idx % 2) + 1}`,
        label: cap ? `${cap}G` : '--',
        occupied: Boolean(cap),
        isOverflow,
      };
    });
  }, [activeBuild.ram, report.ramSlotsAvailable, report.ramSlotsUsed]);

  const errorCategories = useMemo(
    () => new Set(report.errors.map((e) => e.category)),
    [report.errors]
  );

  return (
    <ScreenWrapper>
      <AppHeader title={t('builder.title')} />

      {/* Sticky Wattage & Compatibility Telemetry Bar */}
      <View className="bg-surface-container border-b border-outline-variant px-4 py-3 gap-2.5">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-1 min-w-0">
            <View className="flex-row items-center gap-2">
              <Text numberOfLines={1} className="font-label text-label-sm text-on-surface-variant">
                {t('builder.estimatedLoad')}
              </Text>
              {!report.isEmpty ? (
                <Text
                  style={TABULAR_NUMS_STYLE}
                  className="font-mono text-mono-sm text-on-surface-variant"
                >
                  • {t('builder.progressLabel', { filled: report.filledCategoriesCount })}
                </Text>
              ) : null}
            </View>
            <View className="flex-row items-baseline gap-2">
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
                style={TABULAR_NUMS_STYLE}
                className="font-mono-bold text-mono-lg text-primary"
              >
                {report.wattage.totalEstimatedWatts}W /{' '}
                {report.wattage.psuWattage > 0 ? `${report.wattage.psuWattage}W` : '--W'}
              </Text>
              <Text
                numberOfLines={1}
                style={TABULAR_NUMS_STYLE}
                className="font-mono text-mono-sm text-on-surface-variant"
              >
                {totalPrice > 0 ? formatPrice(totalPrice) : formatZero()}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => setDrawerOpen((prev) => !prev)}
            accessibilityRole="button"
            accessibilityState={{ expanded: drawerOpen }}
            className={`min-h-[44px] px-3 rounded-full border flex-row items-center gap-1.5 shrink-0 ${severityConfig.pillBg}`}
          >
            {severityConfig.icon}
            <Text
              numberOfLines={1}
              className={`font-label text-label-sm ${severityConfig.pillText}`}
            >
              {severityConfig.pillLabel}
            </Text>
            {drawerOpen ? (
              <ChevronUp size={14} color={colors.onSurface} />
            ) : (
              <ChevronDown size={14} color={colors.onSurface} />
            )}
          </Pressable>
        </View>

        {/* Wattage Meter Bar */}
        <View className="w-full h-2 rounded-full bg-surface border border-outline-variant overflow-hidden">
          <View
            style={{
              width: `${meterPercent}%`,
              backgroundColor: severityConfig.barColor,
            }}
            className="h-full rounded-full"
          />
        </View>

        {/* Expandable Compatibility Details Drawer */}
        {drawerOpen ? (
          <View
            className={`rounded bg-surface border p-2.5 gap-1.5 ${severityConfig.drawerBorder}`}
          >
            {report.isEmpty ? (
              <Text className="font-body text-body-sm text-on-surface-variant">
                {t('builder.readyToBuildHint')}
              </Text>
            ) : (
              <>
                <View className="flex-row items-center justify-between gap-2">
                  <Text
                    numberOfLines={1}
                    className={`font-label text-label-sm flex-1 ${severityConfig.headerColor}`}
                  >
                    {severityConfig.headerText}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={TABULAR_NUMS_STYLE}
                    className="font-mono text-mono-sm text-on-surface-variant"
                  >
                    {report.wattage.psuWattage > 0
                      ? t('compatibility.psuHeadroom', {
                          percent: Math.max(0, report.wattage.headroomPercent),
                        })
                      : t('compatibility.psuMissing')}
                  </Text>
                </View>

                {report.issues.map((issue) => (
                  <View key={issue.id} className="flex-row items-start gap-1.5">
                    <View
                      className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${
                        issue.severity === 'ERROR' ? 'bg-error' : 'bg-warning'
                      }`}
                    />
                    <Text className="font-body text-body-sm text-on-surface flex-1">
                      {t(issue.messageKey, issue.params)}
                    </Text>
                  </View>
                ))}
              </>
            )}
          </View>
        ) : null}
      </View>

      {/* Main 8-Slot Builder List */}
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        <SingleSlotCard
          category="cpu"
          label={t('builder.slots.cpu')}
          item={activeBuild.cpu}
          hasError={errorCategories.has('cpu')}
          onSelect={() => openPickerFor('cpu')}
          onRemove={() => removeSingleSlot('cpu')}
          onOpenSpecs={openSpecs}
        />

        <SingleSlotCard
          category="cpuCooler"
          label={t('builder.slots.cpuCooler')}
          item={activeBuild.cpuCooler}
          hasError={errorCategories.has('cpuCooler')}
          onSelect={() => openPickerFor('cpuCooler')}
          onRemove={() => removeSingleSlot('cpuCooler')}
          onOpenSpecs={openSpecs}
        />

        <SingleSlotCard
          category="motherboard"
          label={t('builder.slots.motherboard')}
          item={activeBuild.motherboard}
          hasError={errorCategories.has('motherboard')}
          onSelect={() => openPickerFor('motherboard')}
          onRemove={() => removeSingleSlot('motherboard')}
          onOpenSpecs={openSpecs}
        />

        <SingleSlotCard
          category="gpu"
          label={t('builder.slots.gpu')}
          item={activeBuild.gpu}
          hasError={errorCategories.has('gpu')}
          onSelect={() => openPickerFor('gpu')}
          onRemove={() => removeSingleSlot('gpu')}
          onOpenSpecs={openSpecs}
        />

        {/* Multi-Slot RAM Card: Compact when empty, expanded DIMM visualizer once RAM or Mobo is picked */}
        {activeBuild.ram.length === 0 ? (
          <Pressable
            onPress={() => openPickerFor('ram')}
            accessibilityRole="button"
            className="min-h-[68px] rounded-md bg-surface-container border border-dashed border-primary/60 p-3 flex-row items-center justify-between gap-3 active:bg-primary-container/20"
          >
            <View className="flex-row items-center gap-3 flex-1 min-w-0">
              <View className="w-11 h-11 rounded bg-surface border border-outline-variant items-center justify-center shrink-0">
                <CategoryIcon category="ram" size={20} color={colors.primary} />
              </View>
              <View className="flex-1 min-w-0">
                <Text numberOfLines={1} className="font-label text-label-sm text-primary">
                  {activeBuild.motherboard
                    ? t('builder.dimmUsage', {
                        used: 0,
                        available: report.ramSlotsAvailable,
                      })
                    : t('builder.slots.ram')}
                </Text>
                <Text numberOfLines={1} className="font-body text-body-sm text-on-surface-variant">
                  {t('builder.emptySlot')}
                </Text>
              </View>
            </View>
            <Text numberOfLines={1} className="font-label text-label-md text-primary shrink-0">
              {t('builder.selectComponent')}
            </Text>
          </Pressable>
        ) : (
          <NeonCard
            tone={
              report.ramSlotsUsed > report.ramSlotsAvailable || errorCategories.has('ram')
                ? 'error'
                : 'default'
            }
            className="p-3 gap-2.5"
          >
            <View className="flex-row items-center justify-between gap-2">
              <Text numberOfLines={1} className="font-label text-label-sm text-primary flex-1">
                {t('builder.dimmUsage', {
                  used: report.ramSlotsUsed,
                  available: report.ramSlotsAvailable,
                })}
              </Text>
              {report.ramSlotsUsed > report.ramSlotsAvailable ? (
                <SpecBadge
                  label={t('builder.slotExcess', {
                    used: report.ramSlotsUsed,
                    available: report.ramSlotsAvailable,
                  })}
                  variant="error"
                  mono
                />
              ) : null}
            </View>

            {activeBuild.ram.map((kit, index) => (
              <View
                key={`${kit.id}-${index}`}
                className="flex-row items-center justify-between gap-2 pt-1.5 border-t border-outline-variant"
              >
                <Pressable
                  onPress={() => openSpecs(kit.id)}
                  className="flex-row items-center gap-3 flex-1 min-w-0"
                >
                  <HardwareThumbnail
                    uri={kit.imageUrl}
                    category="ram"
                    className="w-11 h-11"
                    iconSize={18}
                    showCategoryCode={false}
                  />
                  <View className="flex-1 min-w-0">
                    <Text numberOfLines={1} className="font-title text-title-md text-on-surface">
                      {kit.name}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={TABULAR_NUMS_STYLE}
                      className="font-mono text-mono-sm text-on-surface-variant"
                    >
                      {kit.summarySpec} • {kit.tdpWatts}W
                    </Text>
                  </View>
                </Pressable>
                <Pressable
                  onPress={() => removeRamAtIndex(index)}
                  accessibilityRole="button"
                  accessibilityLabel={t('common.remove')}
                  className="w-11 h-11 rounded bg-surface-container-high border border-outline-variant items-center justify-center active:border-error shrink-0"
                >
                  <X size={17} color={colors.onSurfaceVariant} />
                </Pressable>
              </View>
            ))}

            {/* DIMM Slot Visualizer */}
            <View className="flex-row flex-wrap gap-1.5 pt-1 border-t border-outline-variant">
              {dimmCells.map((cell, idx) => (
                <View
                  key={`dimm-${idx}`}
                  className={`flex-1 min-w-[68px] py-1 px-1.5 rounded-sm border items-center ${
                    cell.isOverflow
                      ? 'bg-error-container border-error/70'
                      : cell.occupied
                        ? 'bg-primary-container border-primary/50'
                        : 'bg-surface border-dashed border-outline'
                  }`}
                >
                  <Text
                    numberOfLines={1}
                    style={TABULAR_NUMS_STYLE}
                    className={`font-mono text-mono-sm ${
                      cell.isOverflow
                        ? 'text-on-error-container'
                        : cell.occupied
                          ? 'text-on-primary-container'
                          : 'text-on-surface-variant'
                    }`}
                  >
                    {cell.slotName}: {cell.label}
                  </Text>
                </View>
              ))}
            </View>

            <Pressable
              onPress={() => openPickerFor('ram')}
              accessibilityRole="button"
              className="min-h-[44px] rounded bg-surface border border-dashed border-primary/70 px-3 flex-row items-center justify-center gap-1.5 active:bg-primary-container/20"
            >
              <Plus size={15} color={colors.primary} />
              <Text className="font-label text-label-md text-primary">
                {t('builder.addAnotherRam')}
              </Text>
            </Pressable>
          </NeonCard>
        )}

        {/* Multi-Slot Storage Card: Compact when empty, full multi-drive list when populated */}
        {activeBuild.storage.length === 0 ? (
          <Pressable
            onPress={() => openPickerFor('storage')}
            accessibilityRole="button"
            className="min-h-[68px] rounded-md bg-surface-container border border-dashed border-primary/60 p-3 flex-row items-center justify-between gap-3 active:bg-primary-container/20"
          >
            <View className="flex-row items-center gap-3 flex-1 min-w-0">
              <View className="w-11 h-11 rounded bg-surface border border-outline-variant items-center justify-center shrink-0">
                <CategoryIcon category="storage" size={20} color={colors.primary} />
              </View>
              <View className="flex-1 min-w-0">
                <Text numberOfLines={1} className="font-label text-label-sm text-primary">
                  {t('builder.slots.storage')}
                </Text>
                <Text numberOfLines={1} className="font-body text-body-sm text-on-surface-variant">
                  {t('builder.emptySlot')}
                </Text>
              </View>
            </View>
            <Text numberOfLines={1} className="font-label text-label-md text-primary shrink-0">
              {t('builder.selectComponent')}
            </Text>
          </Pressable>
        ) : (
          <NeonCard
            tone={
              report.m2SlotsUsed > report.m2SlotsAvailable ||
              report.sataPortsUsed > report.sataPortsAvailable
                ? 'error'
                : 'default'
            }
            className="p-3 gap-2.5"
          >
            <View className="flex-row items-center justify-between gap-2">
              <Text numberOfLines={1} className="font-label text-label-sm text-primary flex-1">
                {t('builder.storageUsage', {
                  m2Used: report.m2SlotsUsed,
                  m2Avail: report.m2SlotsAvailable,
                  sataUsed: report.sataPortsUsed,
                  sataAvail: report.sataPortsAvailable,
                })}
              </Text>
            </View>

            {activeBuild.storage.map((drive, index) => (
              <View
                key={`${drive.id}-${index}`}
                className="flex-row items-center justify-between gap-2 pt-1.5 border-t border-outline-variant"
              >
                <Pressable
                  onPress={() => openSpecs(drive.id)}
                  className="flex-row items-center gap-3 flex-1 min-w-0"
                >
                  <HardwareThumbnail
                    uri={drive.imageUrl}
                    category="storage"
                    className="w-11 h-11"
                    iconSize={18}
                    showCategoryCode={false}
                  />
                  <View className="flex-1 min-w-0">
                    <Text numberOfLines={1} className="font-title text-title-md text-on-surface">
                      {drive.name}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={TABULAR_NUMS_STYLE}
                      className="font-mono text-mono-sm text-on-surface-variant"
                    >
                      {drive.interfaceType} • {drive.readSpeedMbS} MB/s
                    </Text>
                  </View>
                </Pressable>
                <Pressable
                  onPress={() => removeStorageAtIndex(index)}
                  accessibilityRole="button"
                  accessibilityLabel={t('common.remove')}
                  className="w-11 h-11 rounded bg-surface-container-high border border-outline-variant items-center justify-center active:border-error shrink-0"
                >
                  <X size={17} color={colors.onSurfaceVariant} />
                </Pressable>
              </View>
            ))}

            <Pressable
              onPress={() => openPickerFor('storage')}
              accessibilityRole="button"
              className="min-h-[44px] rounded bg-surface border border-dashed border-primary/70 px-3 flex-row items-center justify-center gap-1.5 active:bg-primary-container/20"
            >
              <Plus size={15} color={colors.primary} />
              <Text className="font-label text-label-md text-primary">
                {t('builder.addAnotherStorage')}
              </Text>
            </Pressable>
          </NeonCard>
        )}

        <SingleSlotCard
          category="psu"
          label={t('builder.slots.psu')}
          item={activeBuild.psu}
          hasError={errorCategories.has('psu')}
          onSelect={() => openPickerFor('psu')}
          onRemove={() => removeSingleSlot('psu')}
          onOpenSpecs={openSpecs}
        />

        <SingleSlotCard
          category="case"
          label={t('builder.slots.case')}
          item={activeBuild.pcCase}
          detailText={
            typeof caseClearanceDetail === 'string'
              ? caseClearanceDetail
              : caseClearanceDetail?.text
          }
          detailTone={
            typeof caseClearanceDetail === 'object' ? caseClearanceDetail.tone : 'neutral'
          }
          hasError={errorCategories.has('case') || errorCategories.has('gpu')}
          onSelect={() => openPickerFor('case')}
          onRemove={() => removeSingleSlot('pcCase')}
          onOpenSpecs={openSpecs}
        />
      </ScrollView>

      {/* Floating Action Bar: only show Reset & bright Save FAB once user adds parts */}
      {!report.isEmpty ? (
        <View
          pointerEvents="box-none"
          className="absolute bottom-4 left-4 right-4 flex-row items-center justify-between gap-2"
        >
          <Pressable
            onPress={handleConfirmReset}
            accessibilityRole="button"
            className="min-h-[46px] px-4 rounded-full bg-surface-container border border-outline-variant flex-row items-center gap-1.5 active:border-error"
          >
            <RotateCcw size={16} color={colors.onSurfaceVariant} />
            <Text numberOfLines={1} className="font-label text-label-md text-on-surface-variant">
              {t('builder.resetBuild')}
            </Text>
          </Pressable>

          <Pressable
            onPress={handleOpenSaveModal}
            accessibilityRole="button"
            style={GLOW_STYLES.cyan}
            className={`min-h-[46px] px-5 rounded-full flex-row items-center gap-2 active:opacity-85 ${
              justSaved ? 'bg-success' : 'bg-primary'
            }`}
          >
            <Save size={17} color={colors.onPrimary} />
            <Text numberOfLines={1} className="font-label text-label-lg text-on-primary">
              {justSaved ? t('builder.savedToDevice') : t('builder.saveRigLocally')}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {/* Save Rig Modal */}
      <Modal
        visible={saveModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSaveModalVisible(false)}
      >
        <View className="flex-1 bg-black/75 items-center justify-center px-5">
          <NeonCard tone="primary" glow className="w-full max-w-[380px] p-4 gap-4">
            <View className="gap-1">
              <Text className="font-headline text-title-lg text-on-surface">
                {t('builder.saveModalTitle')}
              </Text>
              <Text className="font-body text-body-sm text-on-surface-variant">
                {t('builder.saveModalSubtitle')}
              </Text>
            </View>

            <View className="gap-1.5">
              <Text className="font-label text-label-sm text-primary">
                {t('builder.rigNameLabel')}
              </Text>
              <TextInput
                value={rigNameInput}
                onChangeText={setRigNameInput}
                placeholder={t('builder.rigNamePlaceholder')}
                placeholderTextColor={colors.onSurfaceVariant}
                autoFocus
                className="min-h-[44px] px-3 rounded bg-surface border border-primary/60 font-body text-body-md text-on-surface"
              />
            </View>

            <View className="flex-row items-center justify-end gap-2">
              <Pressable
                onPress={() => setSaveModalVisible(false)}
                className="min-h-[44px] px-4 rounded bg-surface-container-high border border-outline-variant items-center justify-center"
              >
                <Text className="font-label text-label-md text-on-surface-variant">
                  {t('common.cancel')}
                </Text>
              </Pressable>
              <Pressable
                onPress={handleConfirmSave}
                className="min-h-[44px] px-5 rounded bg-primary items-center justify-center"
              >
                <Text className="font-label text-label-md text-on-primary">
                  {t('builder.confirmSave')}
                </Text>
              </Pressable>
            </View>
          </NeonCard>
        </View>
      </Modal>
    </ScreenWrapper>
  );
}
