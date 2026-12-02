import { formatCurrencyPrice } from './currency';
import {
  formatCapacityGb,
  type BetterDirection,
  type Case,
  type ComparisonFormatContext,
  type ComparisonMetricDefinition,
  type CPU,
  type CPUCooler,
  type GPU,
  type HardwareCategory,
  type HardwareComponent,
  type Motherboard,
  type PSU,
  type RAM,
  type Storage,
} from './hardware';

const posOrNull = (n: number): number | null => (Number.isFinite(n) && n > 0 ? n : null);
const fmtOrNa = (n: number, suffix: string, decimals = 0): string =>
  Number.isFinite(n) && n > 0 ? `${decimals > 0 ? n.toFixed(decimals) : Math.round(n)}${suffix}` : 'N/A';
const fmtPrice = (priceUsd: number, ctx?: ComparisonFormatContext): string =>
  formatCurrencyPrice(priceUsd, ctx?.language ?? 'en', undefined, ctx?.usdToBrlRate);

export interface EvaluatedComparisonRow {
  key: string;
  labelKey: string;
  betterDirection: BetterDirection;
  values: Array<{
    itemId: string;
    formatted: string;
    isWinner: boolean;
  }>;
  allEqual: boolean;
}

const GPU_METRICS: ComparisonMetricDefinition<GPU>[] = [
  {
    key: 'boostClock',
    labelKey: 'compare.metrics.boostClock',
    betterDirection: 'HIGHER',
    getNumericValue: (i) => posOrNull(i.boostClockMhz),
    formatValue: (i) => fmtOrNa(i.boostClockMhz, ' MHz'),
  },
  {
    key: 'vram',
    labelKey: 'compare.metrics.vram',
    betterDirection: 'HIGHER',
    getNumericValue: (i) => posOrNull(i.vramGb),
    formatValue: (i) => fmtOrNa(i.vramGb, ' GB'),
  },
  {
    key: 'memoryBus',
    labelKey: 'compare.metrics.memoryBus',
    betterDirection: 'HIGHER',
    getNumericValue: (i) => posOrNull(i.memoryBusBits),
    formatValue: (i) => fmtOrNa(i.memoryBusBits, '-bit'),
  },
  {
    key: 'lithography',
    labelKey: 'compare.metrics.lithography',
    betterDirection: 'LOWER',
    getNumericValue: (i) => posOrNull(i.lithographyNm),
    formatValue: (i) => fmtOrNa(i.lithographyNm, ' nm'),
  },
  {
    key: 'tdp',
    labelKey: 'compare.metrics.tdp',
    betterDirection: 'LOWER',
    getNumericValue: (i) => posOrNull(i.tdpWatts),
    formatValue: (i) => fmtOrNa(i.tdpWatts, 'W'),
  },
  {
    key: 'length',
    labelKey: 'compare.metrics.length',
    betterDirection: 'LOWER',
    getNumericValue: (i) => posOrNull(i.lengthMm),
    formatValue: (i) => fmtOrNa(i.lengthMm, ' mm'),
  },
  {
    key: 'interface',
    labelKey: 'compare.metrics.interface',
    betterDirection: 'NEUTRAL',
    getNumericValue: () => null,
    formatValue: (i) => i.pcieInterface,
  },
  {
    key: 'price',
    labelKey: 'compare.metrics.msrp',
    betterDirection: 'LOWER',
    getNumericValue: (i) => posOrNull(i.priceUsd),
    formatValue: (i, ctx) => fmtPrice(i.priceUsd, ctx),
  },
];

const CPU_METRICS: ComparisonMetricDefinition<CPU>[] = [
  {
    key: 'cores',
    labelKey: 'compare.metrics.cores',
    betterDirection: 'HIGHER',
    getNumericValue: (i) => i.cores,
    formatValue: (i) => `${i.cores}C / ${i.threads}T`,
  },
  {
    key: 'boostClock',
    labelKey: 'compare.metrics.boostClock',
    betterDirection: 'HIGHER',
    getNumericValue: (i) => i.boostClockGhz,
    formatValue: (i) => `${i.boostClockGhz.toFixed(1)} GHz`,
  },
  {
    key: 'baseClock',
    labelKey: 'compare.metrics.baseClock',
    betterDirection: 'HIGHER',
    getNumericValue: (i) => i.baseClockGhz,
    formatValue: (i) => `${i.baseClockGhz.toFixed(1)} GHz`,
  },
  {
    key: 'l3Cache',
    labelKey: 'compare.metrics.l3Cache',
    betterDirection: 'HIGHER',
    getNumericValue: (i) => i.l3CacheMb,
    formatValue: (i) => `${i.l3CacheMb} MB`,
  },
  {
    key: 'lithography',
    labelKey: 'compare.metrics.lithography',
    betterDirection: 'LOWER',
    getNumericValue: (i) => i.lithographyNm,
    formatValue: (i) => `${i.lithographyNm} nm`,
  },
  {
    key: 'tdp',
    labelKey: 'compare.metrics.tdp',
    betterDirection: 'LOWER',
    getNumericValue: (i) => i.tdpWatts,
    formatValue: (i) => `${i.tdpWatts}W`,
  },
  {
    key: 'socket',
    labelKey: 'compare.metrics.socket',
    betterDirection: 'NEUTRAL',
    getNumericValue: () => null,
    formatValue: (i) => i.socket,
  },
  {
    key: 'price',
    labelKey: 'compare.metrics.msrp',
    betterDirection: 'LOWER',
    getNumericValue: (i) => posOrNull(i.priceUsd),
    formatValue: (i, ctx) => fmtPrice(i.priceUsd, ctx),
  },
];

const RAM_METRICS: ComparisonMetricDefinition<RAM>[] = [
  {
    key: 'capacity',
    labelKey: 'compare.metrics.capacity',
    betterDirection: 'HIGHER',
    getNumericValue: (i) => i.totalCapacityGb,
    formatValue: (i) => `${i.totalCapacityGb} GB`,
  },
  {
    key: 'speed',
    labelKey: 'compare.metrics.speed',
    betterDirection: 'HIGHER',
    getNumericValue: (i) => i.speedMts,
    formatValue: (i) => `${i.speedMts} MT/s`,
  },
  {
    key: 'casLatency',
    labelKey: 'compare.metrics.casLatency',
    betterDirection: 'LOWER',
    getNumericValue: (i) => i.casLatency,
    formatValue: (i) => `CL${i.casLatency}`,
  },
  {
    key: 'voltage',
    labelKey: 'compare.metrics.voltage',
    betterDirection: 'LOWER',
    getNumericValue: (i) => i.voltageV,
    formatValue: (i) => `${i.voltageV.toFixed(2)}V`,
  },
  {
    key: 'type',
    labelKey: 'compare.metrics.memoryType',
    betterDirection: 'NEUTRAL',
    getNumericValue: () => null,
    formatValue: (i) => i.memoryType,
  },
  {
    key: 'price',
    labelKey: 'compare.metrics.msrp',
    betterDirection: 'LOWER',
    getNumericValue: (i) => posOrNull(i.priceUsd),
    formatValue: (i, ctx) => fmtPrice(i.priceUsd, ctx),
  },
];

const MOBO_METRICS: ComparisonMetricDefinition<Motherboard>[] = [
  {
    key: 'socket',
    labelKey: 'compare.metrics.socket',
    betterDirection: 'NEUTRAL',
    getNumericValue: () => null,
    formatValue: (i) => i.socket,
  },
  {
    key: 'memoryType',
    labelKey: 'compare.metrics.memoryType',
    betterDirection: 'NEUTRAL',
    getNumericValue: () => null,
    formatValue: (i) => i.memoryType,
  },
  {
    key: 'memorySlots',
    labelKey: 'compare.metrics.dimmSlots',
    betterDirection: 'HIGHER',
    getNumericValue: (i) => i.memorySlots,
    formatValue: (i) => `${i.memorySlots}`,
  },
  {
    key: 'maxMemorySpeed',
    labelKey: 'compare.metrics.maxMemorySpeed',
    betterDirection: 'HIGHER',
    getNumericValue: (i) => i.maxMemorySpeedMts,
    formatValue: (i) => `${i.maxMemorySpeedMts} MT/s`,
  },
  {
    key: 'm2Slots',
    labelKey: 'compare.metrics.m2Slots',
    betterDirection: 'HIGHER',
    getNumericValue: (i) => i.m2Slots,
    formatValue: (i) => `${i.m2Slots}x M.2`,
  },
  {
    key: 'sataPorts',
    labelKey: 'compare.metrics.sataPorts',
    betterDirection: 'HIGHER',
    getNumericValue: (i) => i.sataPorts,
    formatValue: (i) => `${i.sataPorts}x SATA`,
  },
  {
    key: 'formFactor',
    labelKey: 'compare.metrics.formFactor',
    betterDirection: 'NEUTRAL',
    getNumericValue: () => null,
    formatValue: (i) => i.formFactor,
  },
  {
    key: 'price',
    labelKey: 'compare.metrics.msrp',
    betterDirection: 'LOWER',
    getNumericValue: (i) => posOrNull(i.priceUsd),
    formatValue: (i, ctx) => fmtPrice(i.priceUsd, ctx),
  },
];

const STORAGE_METRICS: ComparisonMetricDefinition<Storage>[] = [
  {
    key: 'capacity',
    labelKey: 'compare.metrics.capacity',
    betterDirection: 'HIGHER',
    getNumericValue: (i) => i.capacityGb,
    formatValue: (i) => formatCapacityGb(i.capacityGb),
  },
  {
    key: 'readSpeed',
    labelKey: 'compare.metrics.readSpeed',
    betterDirection: 'HIGHER',
    getNumericValue: (i) => i.readSpeedMbS,
    formatValue: (i) => `${i.readSpeedMbS} MB/s`,
  },
  {
    key: 'writeSpeed',
    labelKey: 'compare.metrics.writeSpeed',
    betterDirection: 'HIGHER',
    getNumericValue: (i) => i.writeSpeedMbS,
    formatValue: (i) => `${i.writeSpeedMbS} MB/s`,
  },
  {
    key: 'tbw',
    labelKey: 'compare.metrics.endurance',
    betterDirection: 'HIGHER',
    getNumericValue: (i) => i.tbw,
    formatValue: (i) => `${i.tbw} TBW`,
  },
  {
    key: 'interface',
    labelKey: 'compare.metrics.interface',
    betterDirection: 'NEUTRAL',
    getNumericValue: () => null,
    formatValue: (i) => i.interfaceType,
  },
  {
    key: 'price',
    labelKey: 'compare.metrics.msrp',
    betterDirection: 'LOWER',
    getNumericValue: (i) => posOrNull(i.priceUsd),
    formatValue: (i, ctx) => fmtPrice(i.priceUsd, ctx),
  },
];

const PSU_METRICS: ComparisonMetricDefinition<PSU>[] = [
  {
    key: 'wattage',
    labelKey: 'compare.metrics.wattage',
    betterDirection: 'HIGHER',
    getNumericValue: (i) => i.wattage,
    formatValue: (i) => `${i.wattage}W`,
  },
  {
    key: 'efficiency',
    labelKey: 'compare.metrics.efficiency',
    betterDirection: 'NEUTRAL',
    getNumericValue: () => null,
    formatValue: (i) => i.efficiencyRating,
  },
  {
    key: 'length',
    labelKey: 'compare.metrics.length',
    betterDirection: 'LOWER',
    getNumericValue: (i) => i.lengthMm,
    formatValue: (i) => `${i.lengthMm} mm`,
  },
  {
    key: 'warranty',
    labelKey: 'compare.metrics.warranty',
    betterDirection: 'HIGHER',
    getNumericValue: (i) => i.warrantyYears,
    formatValue: (i) => `${i.warrantyYears}Y`,
  },
  {
    key: 'standard',
    labelKey: 'compare.metrics.atxStandard',
    betterDirection: 'NEUTRAL',
    getNumericValue: () => null,
    formatValue: (i) => i.atxStandard,
  },
  {
    key: 'price',
    labelKey: 'compare.metrics.msrp',
    betterDirection: 'LOWER',
    getNumericValue: (i) => posOrNull(i.priceUsd),
    formatValue: (i, ctx) => fmtPrice(i.priceUsd, ctx),
  },
];

const COOLER_METRICS: ComparisonMetricDefinition<CPUCooler>[] = [
  {
    key: 'maxTdp',
    labelKey: 'compare.metrics.maxTdpRating',
    betterDirection: 'HIGHER',
    getNumericValue: (i) => i.maxTdpRatingWatts,
    formatValue: (i) => `${i.maxTdpRatingWatts}W`,
  },
  {
    key: 'noise',
    labelKey: 'compare.metrics.noiseLevel',
    betterDirection: 'LOWER',
    getNumericValue: (i) => i.noiseLevelDba,
    formatValue: (i) => `${i.noiseLevelDba} dBA`,
  },
  {
    key: 'height',
    labelKey: 'compare.metrics.height',
    betterDirection: 'LOWER',
    getNumericValue: (i) => i.heightMm,
    formatValue: (i) => `${i.heightMm} mm`,
  },
  {
    key: 'type',
    labelKey: 'compare.metrics.coolerType',
    betterDirection: 'NEUTRAL',
    getNumericValue: () => null,
    formatValue: (i) => i.coolerType,
  },
  {
    key: 'price',
    labelKey: 'compare.metrics.msrp',
    betterDirection: 'LOWER',
    getNumericValue: (i) => posOrNull(i.priceUsd),
    formatValue: (i, ctx) => fmtPrice(i.priceUsd, ctx),
  },
];

const CASE_METRICS: ComparisonMetricDefinition<Case>[] = [
  {
    key: 'maxGpu',
    labelKey: 'compare.metrics.maxGpuLength',
    betterDirection: 'HIGHER',
    getNumericValue: (i) => i.maxGpuLengthMm,
    formatValue: (i) => `${i.maxGpuLengthMm} mm`,
  },
  {
    key: 'maxCooler',
    labelKey: 'compare.metrics.maxCoolerHeight',
    betterDirection: 'HIGHER',
    getNumericValue: (i) => i.maxCoolerHeightMm,
    formatValue: (i) => `${i.maxCoolerHeightMm} mm`,
  },
  {
    key: 'maxRadiator',
    labelKey: 'compare.metrics.maxRadiatorSize',
    betterDirection: 'HIGHER',
    getNumericValue: (i) => i.maxRadiatorSizeMm,
    formatValue: (i) => `${i.maxRadiatorSizeMm} mm`,
  },
  {
    key: 'fans',
    labelKey: 'compare.metrics.includedFans',
    betterDirection: 'HIGHER',
    getNumericValue: (i) => i.includedFans,
    formatValue: (i) => `${i.includedFans}`,
  },
  {
    key: 'price',
    labelKey: 'compare.metrics.msrp',
    betterDirection: 'LOWER',
    getNumericValue: (i) => posOrNull(i.priceUsd),
    formatValue: (i, ctx) => fmtPrice(i.priceUsd, ctx),
  },
];

function getMetricDefinitions(category: HardwareCategory): ComparisonMetricDefinition[] {
  switch (category) {
    case 'gpu':
      return GPU_METRICS as ComparisonMetricDefinition[];
    case 'cpu':
      return CPU_METRICS as ComparisonMetricDefinition[];
    case 'ram':
      return RAM_METRICS as ComparisonMetricDefinition[];
    case 'motherboard':
      return MOBO_METRICS as ComparisonMetricDefinition[];
    case 'storage':
      return STORAGE_METRICS as ComparisonMetricDefinition[];
    case 'psu':
      return PSU_METRICS as ComparisonMetricDefinition[];
    case 'cpuCooler':
      return COOLER_METRICS as ComparisonMetricDefinition[];
    case 'case':
      return CASE_METRICS as ComparisonMetricDefinition[];
  }
}

export function buildComparisonMatrix(
  category: HardwareCategory,
  items: HardwareComponent[],
  differencesOnly: boolean,
  formatContext?: ComparisonFormatContext
): EvaluatedComparisonRow[] {
  if (items.length === 0) return [];
  const definitions = getMetricDefinitions(category);

  const rows: EvaluatedComparisonRow[] = definitions.map((def) => {
    const rawEntries = items.map((item) => ({
      itemId: item.id,
      formatted: def.formatValue(item, formatContext),
      numeric: def.getNumericValue(item),
    }));

    const distinctFormatted = new Set(rawEntries.map((e) => e.formatted));
    const allEqual = distinctFormatted.size <= 1;

    let winningValue: number | null = null;
    if (!allEqual && items.length >= 2 && def.betterDirection !== 'NEUTRAL') {
      const validNums = rawEntries
        .map((e) => e.numeric)
        .filter((n): n is number => n !== null && Number.isFinite(n));
      if (validNums.length >= 2) {
        winningValue =
          def.betterDirection === 'HIGHER' ? Math.max(...validNums) : Math.min(...validNums);
      }
    }

    return {
      key: def.key,
      labelKey: def.labelKey,
      betterDirection: def.betterDirection,
      allEqual,
      values: rawEntries.map((entry) => ({
        itemId: entry.itemId,
        formatted: entry.formatted,
        isWinner:
          winningValue !== null &&
          entry.numeric !== null &&
          entry.numeric === winningValue,
      })),
    };
  });

  return differencesOnly ? rows.filter((row) => !row.allEqual) : rows;
}

