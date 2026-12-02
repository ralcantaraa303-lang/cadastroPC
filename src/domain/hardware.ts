export type HardwareCategory =
  | 'motherboard'
  | 'cpu'
  | 'gpu'
  | 'ram'
  | 'storage'
  | 'psu'
  | 'cpuCooler'
  | 'case';

export type MemoryType = 'DDR4' | 'DDR5';
export type FormFactor = 'ATX' | 'mATX' | 'Mini-ITX' | 'E-ATX';
export type StorageInterface = 'M.2 NVMe' | 'SATA SSD' | 'SATA HDD';
export type CoolerType = 'AIO' | 'Air';

export interface BaseHardwareComponent {
  id: string;
  category: HardwareCategory;
  name: string;
  brand: string;
  seriesBadge: string;
  priceUsd: number;
  tdpWatts: number;
  imageUrl: string;
  summarySpec: string;
  releaseYear: number;
}

export interface Motherboard extends BaseHardwareComponent {
  category: 'motherboard';
  socket: string;
  chipset: string;
  formFactor: FormFactor;
  memoryType: MemoryType;
  memorySlots: number;
  maxMemoryGb: number;
  maxMemorySpeedMts: number;
  m2Slots: number;
  sataPorts: number;
  pcieVersion: string;
  biosVersion: string;
  requiresBiosUpdateFor?: string[];
  vrmPhases: string;
}

export interface CPU extends BaseHardwareComponent {
  category: 'cpu';
  socket: string;
  architecture: string;
  lithographyNm: number;
  cores: number;
  threads: number;
  baseClockGhz: number;
  boostClockGhz: number;
  l3CacheMb: number;
  supportedMemory: MemoryType[];
  maxMemoryGb: number;
  pcieLanes: number;
  pcieVersion: string;
  tjMaxC: number;
  recommendedCooling: string;
  minBiosChipsets?: Record<string, string>;
}

export interface GPU extends BaseHardwareComponent {
  category: 'gpu';
  architecture: string;
  lithographyNm: number;
  vramGb: number;
  vramType: string;
  memoryBusBits: number;
  baseClockMhz: number;
  boostClockMhz: number;
  lengthMm: number;
  slotWidth: number;
  pcieInterface: string;
  recommendedPsuWatts: number;
  powerConnector: string;
}

export interface RAM extends BaseHardwareComponent {
  category: 'ram';
  memoryType: MemoryType;
  totalCapacityGb: number;
  moduleCount: number;
  capacityPerModuleGb: number;
  speedMts: number;
  casLatency: number;
  voltageV: number;
  heightMm: number;
  profileSupport: string;
}

export interface Storage extends BaseHardwareComponent {
  category: 'storage';
  interfaceType: StorageInterface;
  formFactor: string;
  capacityGb: number;
  readSpeedMbS: number;
  writeSpeedMbS: number;
  pcieGeneration: string;
  tbw: number;
  hasHeatsink: boolean;
}

export interface PSU extends BaseHardwareComponent {
  category: 'psu';
  wattage: number;
  efficiencyRating: string;
  modular: 'Full' | 'Semi' | 'Non';
  atxStandard: string;
  lengthMm: number;
  pcie5Connector: boolean;
  warrantyYears: number;
}

export interface CPUCooler extends BaseHardwareComponent {
  category: 'cpuCooler';
  coolerType: CoolerType;
  supportedSockets: string[];
  heightMm: number;
  radiatorSizeMm: number;
  maxTdpRatingWatts: number;
  noiseLevelDba: number;
  fanRpmMax: number;
}

export interface Case extends BaseHardwareComponent {
  category: 'case';
  supportedFormFactors: FormFactor[];
  maxGpuLengthMm: number;
  maxCoolerHeightMm: number;
  maxRadiatorSizeMm: number;
  maxPsuLengthMm: number;
  driveBays25: number;
  driveBays35: number;
  includedFans: number;
  frontPanel: string;
}

export type HardwareComponent =
  | Motherboard
  | CPU
  | GPU
  | RAM
  | Storage
  | PSU
  | CPUCooler
  | Case;

export interface HardwareSpecSection {
  titleKey: string;
  badgeText?: string;
  rows: Array<{
    labelKey: string;
    value: string;
    highlight?: boolean;
  }>;
}

export type BetterDirection = 'HIGHER' | 'LOWER' | 'NEUTRAL';

export interface ComparisonFormatContext {
  language?: string;
  usdToBrlRate?: number;
}

export interface ComparisonMetricDefinition<T extends HardwareComponent = HardwareComponent> {
  key: string;
  labelKey: string;
  betterDirection: BetterDirection;
  getNumericValue: (item: T) => number | null;
  formatValue: (item: T, ctx?: ComparisonFormatContext) => string;
}

export interface RigBuildSlots {
  cpu: CPU | null;
  cpuCooler: CPUCooler | null;
  motherboard: Motherboard | null;
  gpu: GPU | null;
  ram: RAM[];
  storage: Storage[];
  psu: PSU | null;
  pcCase: Case | null;
}

export interface PartMetadataSnapshot {
  id: string;
  category: HardwareCategory;
  name: string;
  brand: string;
  tdpWatts: number;
  priceUsd: number;
  imageUrl: string;
  summarySpec: string;
}

export interface SavedRigRecord {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  estimatedWattage: number;
  totalPriceUsd: number;
  compatibilitySeverity: 'OK' | 'WARNING' | 'ERROR';
  slots: RigBuildSlots;
  partMetadataSnapshot: PartMetadataSnapshot[];
}

export const ALL_HARDWARE_CATEGORIES: readonly HardwareCategory[] = [
  'motherboard',
  'cpu',
  'gpu',
  'ram',
  'storage',
  'psu',
  'cpuCooler',
  'case',
] as const;

export function formatCapacityGb(gb: number): string {
  if (!Number.isFinite(gb) || gb <= 0) return 'N/A';
  if (gb >= 1000 && gb % 1000 === 0) {
    return `${gb / 1000} TB`;
  }
  if (gb >= 1024 && gb % 1024 === 0) {
    return `${gb / 1024} TB`;
  }
  return `${Math.round(gb)} GB`;
}

export function formatPriceUsd(priceUsd: number, naLabel = 'N/A'): string {
  if (!Number.isFinite(priceUsd) || priceUsd <= 0) {
    return naLabel;
  }
  const hasCents = Math.abs(priceUsd - Math.round(priceUsd)) >= 0.01;
  return hasCents ? `$${priceUsd.toFixed(2)}` : `$${Math.round(priceUsd)}`;
}

function formatMetric(value: number, suffix: string, decimals = 0): string {
  if (!Number.isFinite(value) || value <= 0) return 'N/A';
  const formatted = decimals > 0 ? value.toFixed(decimals) : String(Math.round(value));
  return `${formatted}${suffix}`;
}

export function getComponentSpecSections(item: HardwareComponent): HardwareSpecSection[] {
  switch (item.category) {
    case 'cpu':
      return [
        {
          titleKey: 'specs.sections.architecture',
          badgeText: item.architecture.toUpperCase(),
          rows: [
            { labelKey: 'specs.fields.socket', value: item.socket },
            { labelKey: 'specs.fields.lithography', value: formatMetric(item.lithographyNm, ' nm') },
            { labelKey: 'specs.fields.coresThreads', value: `${item.cores}C / ${item.threads}T` },
            { labelKey: 'specs.fields.l3Cache', value: formatMetric(item.l3CacheMb, ' MB') },
          ],
        },
        {
          titleKey: 'specs.sections.clocks',
          badgeText: item.boostClockGhz > 0 ? `${item.boostClockGhz.toFixed(1)} GHz` : undefined,
          rows: [
            { labelKey: 'specs.fields.baseClock', value: formatMetric(item.baseClockGhz, ' GHz', 1) },
            {
              labelKey: 'specs.fields.boostClock',
              value: formatMetric(item.boostClockGhz, ' GHz', 1),
              highlight: item.boostClockGhz > 0,
            },
          ],
        },
        {
          titleKey: 'specs.sections.memorySupport',
          badgeText: item.supportedMemory.join(' / '),
          rows: [
            { labelKey: 'specs.fields.memoryType', value: item.supportedMemory.join(', ') },
            { labelKey: 'specs.fields.maxCapacity', value: formatMetric(item.maxMemoryGb, ' GB') },
            { labelKey: 'specs.fields.pcieLanes', value: `${item.pcieLanes}x ${item.pcieVersion}` },
          ],
        },
        {
          titleKey: 'specs.sections.thermalPower',
          badgeText: item.tdpWatts > 0 ? `${item.tdpWatts}W TDP` : undefined,
          rows: [
            { labelKey: 'specs.fields.defaultTdp', value: formatMetric(item.tdpWatts, 'W'), highlight: item.tdpWatts > 0 },
            { labelKey: 'specs.fields.maxTemp', value: formatMetric(item.tjMaxC, ' °C') },
            { labelKey: 'specs.fields.recommendedCooling', value: item.recommendedCooling },
          ],
        },
      ];

    case 'gpu':
      return [
        {
          titleKey: 'specs.sections.architecture',
          badgeText: item.architecture.toUpperCase(),
          rows: [
            { labelKey: 'specs.fields.lithography', value: formatMetric(item.lithographyNm, ' nm') },
            { labelKey: 'specs.fields.interface', value: item.pcieInterface },
            { labelKey: 'specs.fields.slotWidth', value: `${item.slotWidth}-Slot` },
            { labelKey: 'specs.fields.cardLength', value: formatMetric(item.lengthMm, ' mm') },
          ],
        },
        {
          titleKey: 'specs.sections.clocks',
          badgeText: item.boostClockMhz > 0 ? `${item.boostClockMhz} MHz` : undefined,
          rows: [
            { labelKey: 'specs.fields.baseClock', value: formatMetric(item.baseClockMhz, ' MHz') },
            {
              labelKey: 'specs.fields.boostClock',
              value: formatMetric(item.boostClockMhz, ' MHz'),
              highlight: item.boostClockMhz > 0,
            },
          ],
        },
        {
          titleKey: 'specs.sections.memory',
          badgeText: item.vramType,
          rows: [
            { labelKey: 'specs.fields.vram', value: `${item.vramGb} GB ${item.vramType}`, highlight: true },
            { labelKey: 'specs.fields.memoryBus', value: formatMetric(item.memoryBusBits, '-bit') },
          ],
        },
        {
          titleKey: 'specs.sections.thermalPower',
          badgeText: item.tdpWatts > 0 ? `${item.tdpWatts}W TGP` : undefined,
          rows: [
            { labelKey: 'specs.fields.defaultTdp', value: formatMetric(item.tdpWatts, 'W'), highlight: item.tdpWatts > 0 },
            { labelKey: 'specs.fields.recommendedPsu', value: formatMetric(item.recommendedPsuWatts, 'W') },
            { labelKey: 'specs.fields.powerConnector', value: item.powerConnector },
          ],
        },
      ];

    case 'motherboard':
      return [
        {
          titleKey: 'specs.sections.platform',
          badgeText: item.chipset.toUpperCase(),
          rows: [
            { labelKey: 'specs.fields.socket', value: item.socket, highlight: true },
            { labelKey: 'specs.fields.formFactor', value: item.formFactor },
            { labelKey: 'specs.fields.pcieVersion', value: item.pcieVersion },
            { labelKey: 'specs.fields.vrmPhases', value: item.vrmPhases },
            { labelKey: 'specs.fields.biosVersion', value: item.biosVersion },
          ],
        },
        {
          titleKey: 'specs.sections.memorySupport',
          badgeText: item.memoryType,
          rows: [
            { labelKey: 'specs.fields.memoryType', value: item.memoryType, highlight: true },
            { labelKey: 'specs.fields.dimmSlots', value: `${item.memorySlots} Slots` },
            { labelKey: 'specs.fields.maxCapacity', value: `${item.maxMemoryGb} GB` },
            { labelKey: 'specs.fields.maxMemorySpeed', value: `${item.maxMemorySpeedMts} MT/s` },
          ],
        },
        {
          titleKey: 'specs.sections.expansion',
          badgeText: `${item.m2Slots}x M.2`,
          rows: [
            { labelKey: 'specs.fields.m2Slots', value: `${item.m2Slots}x M.2 NVMe` },
            { labelKey: 'specs.fields.sataPorts', value: `${item.sataPorts}x SATA III` },
            { labelKey: 'specs.fields.defaultTdp', value: `${item.tdpWatts}W` },
          ],
        },
      ];

    case 'ram':
      return [
        {
          titleKey: 'specs.sections.memory',
          badgeText: item.memoryType,
          rows: [
            { labelKey: 'specs.fields.memoryType', value: item.memoryType, highlight: true },
            { labelKey: 'specs.fields.capacity', value: `${item.totalCapacityGb} GB (${item.moduleCount}x${item.capacityPerModuleGb} GB)` },
            { labelKey: 'specs.fields.speed', value: `${item.speedMts} MT/s`, highlight: true },
            { labelKey: 'specs.fields.casLatency', value: `CL${item.casLatency}` },
            { labelKey: 'specs.fields.voltage', value: `${item.voltageV.toFixed(2)} V` },
          ],
        },
        {
          titleKey: 'specs.sections.physical',
          badgeText: item.profileSupport,
          rows: [
            { labelKey: 'specs.fields.moduleHeight', value: `${item.heightMm} mm` },
            { labelKey: 'specs.fields.profileSupport', value: item.profileSupport },
            { labelKey: 'specs.fields.defaultTdp', value: `${item.tdpWatts}W` },
          ],
        },
      ];

    case 'storage':
      return [
        {
          titleKey: 'specs.sections.storage',
          badgeText: item.interfaceType,
          rows: [
            { labelKey: 'specs.fields.capacity', value: formatCapacityGb(item.capacityGb), highlight: true },
            { labelKey: 'specs.fields.interface', value: `${item.interfaceType} (${item.pcieGeneration})` },
            { labelKey: 'specs.fields.formFactor', value: item.formFactor },
            { labelKey: 'specs.fields.heatsink', value: item.hasHeatsink ? 'Yes' : 'No' },
          ],
        },
        {
          titleKey: 'specs.sections.performance',
          badgeText: `${item.readSpeedMbS} MB/s`,
          rows: [
            { labelKey: 'specs.fields.readSpeed', value: `${item.readSpeedMbS} MB/s`, highlight: true },
            { labelKey: 'specs.fields.writeSpeed', value: `${item.writeSpeedMbS} MB/s` },
            { labelKey: 'specs.fields.endurance', value: `${item.tbw} TBW` },
            { labelKey: 'specs.fields.defaultTdp', value: `${item.tdpWatts}W` },
          ],
        },
      ];

    case 'psu':
      return [
        {
          titleKey: 'specs.sections.powerDelivery',
          badgeText: item.efficiencyRating,
          rows: [
            { labelKey: 'specs.fields.wattage', value: `${item.wattage}W`, highlight: true },
            { labelKey: 'specs.fields.efficiency', value: item.efficiencyRating },
            { labelKey: 'specs.fields.modular', value: item.modular },
            { labelKey: 'specs.fields.atxStandard', value: item.atxStandard },
            { labelKey: 'specs.fields.pcie5Connector', value: item.pcie5Connector ? '12V-2x6 / 12VHPWR' : 'No' },
          ],
        },
        {
          titleKey: 'specs.sections.physical',
          badgeText: `${item.warrantyYears}Y`,
          rows: [
            { labelKey: 'specs.fields.psuLength', value: `${item.lengthMm} mm` },
            { labelKey: 'specs.fields.warranty', value: `${item.warrantyYears} Years` },
          ],
        },
      ];

    case 'cpuCooler':
      return [
        {
          titleKey: 'specs.sections.cooling',
          badgeText: item.coolerType.toUpperCase(),
          rows: [
            { labelKey: 'specs.fields.coolerType', value: item.coolerType, highlight: true },
            { labelKey: 'specs.fields.supportedSockets', value: item.supportedSockets.join(', ') },
            {
              labelKey: item.coolerType === 'AIO' ? 'specs.fields.radiatorSize' : 'specs.fields.coolerHeight',
              value: item.coolerType === 'AIO' ? `${item.radiatorSizeMm} mm` : `${item.heightMm} mm`,
            },
            { labelKey: 'specs.fields.maxTdpRating', value: `${item.maxTdpRatingWatts}W`, highlight: true },
          ],
        },
        {
          titleKey: 'specs.sections.acoustics',
          badgeText: `${item.noiseLevelDba} dBA`,
          rows: [
            { labelKey: 'specs.fields.noiseLevel', value: `${item.noiseLevelDba} dBA` },
            { labelKey: 'specs.fields.fanRpm', value: `${item.fanRpmMax} RPM` },
            { labelKey: 'specs.fields.defaultTdp', value: `${item.tdpWatts}W` },
          ],
        },
      ];

    case 'case':
      return [
        {
          titleKey: 'specs.sections.clearance',
          badgeText: item.supportedFormFactors.join(' / '),
          rows: [
            { labelKey: 'specs.fields.supportedFormFactors', value: item.supportedFormFactors.join(', ') },
            { labelKey: 'specs.fields.maxGpuLength', value: `${item.maxGpuLengthMm} mm`, highlight: true },
            { labelKey: 'specs.fields.maxCoolerHeight', value: `${item.maxCoolerHeightMm} mm` },
            { labelKey: 'specs.fields.maxRadiatorSize', value: `${item.maxRadiatorSizeMm} mm` },
            { labelKey: 'specs.fields.maxPsuLength', value: `${item.maxPsuLengthMm} mm` },
          ],
        },
        {
          titleKey: 'specs.sections.expansion',
          badgeText: `${item.includedFans} FANS`,
          rows: [
            { labelKey: 'specs.fields.driveBays', value: `${item.driveBays25}x 2.5" / ${item.driveBays35}x 3.5"` },
            { labelKey: 'specs.fields.includedFans', value: `${item.includedFans}` },
            { labelKey: 'specs.fields.frontPanel', value: item.frontPanel },
          ],
        },
      ];
  }
}

