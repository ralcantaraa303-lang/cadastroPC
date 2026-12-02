import type {
  Case,
  CPU,
  CPUCooler,
  FormFactor,
  GPU,
  HardwareCategory,
  HardwareComponent,
  MemoryType,
  Motherboard,
  PSU,
  RAM,
  Storage,
  StorageInterface,
} from './hardware';

export type RawHardwarePayload = Record<string, unknown>;

const VALID_CATEGORIES = new Set<HardwareCategory>([
  'motherboard',
  'cpu',
  'gpu',
  'ram',
  'storage',
  'psu',
  'cpuCooler',
  'case',
]);

/**
 * Parses arbitrary numeric values, stripping units and guarding against NaN/Infinity.
 */
export function toSafeNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 ? value : fallback;
  }
  if (typeof value === 'string') {
    const cleaned = value.replace(/,/g, '.').match(/-?\d+(\.\d+)?/);
    if (!cleaned) return fallback;
    const parsed = Number.parseFloat(cleaned[0]);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
  }
  return fallback;
}

/**
 * Safely normalizes string fields, converting null/undefined/empty into a clean fallback.
 */
export function toSafeString(value: unknown, fallback = 'N/A'): string {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : fallback;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  return fallback;
}

/**
 * Normalizes storage/memory capacities into GB:
 * e.g. "2 TB" -> 2000, "2048 MB" -> 2, "512GB" -> 512, 1000 -> 1000.
 */
export function normalizeCapacityToGb(value: unknown, fallback = 0): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 ? value : fallback;
  }
  if (typeof value !== 'string') return fallback;

  const trimmed = value.trim().toUpperCase();
  const num = toSafeNumber(trimmed, -1);
  if (num < 0) return fallback;

  if (trimmed.includes('TB')) {
    return Math.round(num * 1000);
  }
  if (trimmed.includes('MB')) {
    return Number((num / 1024).toFixed(2));
  }
  return Math.round(num);
}

/**
 * Normalizes clock or transfer speeds to MT/s or MHz:
 * - "6.0 GHz" -> 6000
 * - "6000 MT/s" -> 6000
 * - "6000 MHz" -> 6000
 */
export function normalizeSpeedToMtsOrMhz(value: unknown, fallback = 0): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 ? Math.round(value) : fallback;
  }
  if (typeof value !== 'string') return fallback;

  const upper = value.trim().toUpperCase();
  const num = toSafeNumber(upper, -1);
  if (num < 0) return fallback;

  if (upper.includes('GHZ')) {
    return Math.round(num * 1000);
  }
  return Math.round(num);
}

/**
 * Normalizes CPU clock speeds to GHz:
 * - "5700 MHz" -> 5.7
 * - "5.7 GHz" -> 5.7
 */
export function normalizeClockToGhz(value: unknown, fallback = 0): number {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value < 0) return fallback;
    return value > 100 ? Number((value / 1000).toFixed(2)) : Number(value.toFixed(2));
  }
  if (typeof value !== 'string') return fallback;

  const upper = value.trim().toUpperCase();
  const num = toSafeNumber(upper, -1);
  if (num < 0) return fallback;

  if (upper.includes('MHZ') || num > 100) {
    return Number((num / 1000).toFixed(2));
  }
  return Number(num.toFixed(2));
}

function normalizeMemoryType(value: unknown): MemoryType {
  const str = toSafeString(value, 'DDR5').toUpperCase();
  return str.includes('DDR4') ? 'DDR4' : 'DDR5';
}

function normalizeFormFactor(value: unknown): FormFactor {
  const str = toSafeString(value, 'ATX').toUpperCase();
  if (str.includes('E-ATX') || str.includes('EATX')) return 'E-ATX';
  if (str.includes('MINI') || str.includes('ITX')) return 'Mini-ITX';
  if (str.includes('MICRO') || str.includes('MATX') || str.includes('M-ATX')) return 'mATX';
  return 'ATX';
}

function normalizeStorageInterface(value: unknown): StorageInterface {
  const str = toSafeString(value, 'M.2 NVMe').toUpperCase();
  if (str.includes('HDD')) return 'SATA HDD';
  if (str.includes('SATA')) return 'SATA SSD';
  return 'M.2 NVMe';
}

function normalizeStringArray(value: unknown, fallback: string[]): string[] {
  if (Array.isArray(value)) {
    const cleaned = value
      .map((entry) => toSafeString(entry, ''))
      .filter((entry) => entry.length > 0);
    return cleaned.length > 0 ? cleaned : fallback;
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    return value
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);
  }
  return fallback;
}

/**
 * Defensive sanitizer that normalizes inconsistent API payloads (units, nulls, undefined)
 * into strictly typed HardwareComponent objects guaranteed to be free of NaN.
 */
export function sanitizeHardwareItem(raw: RawHardwarePayload): HardwareComponent | null {
  const categoryCandidate = toSafeString(raw.category, '') as HardwareCategory;
  if (!VALID_CATEGORIES.has(categoryCandidate)) {
    return null;
  }

  const base = {
    id: toSafeString(raw.id, `hw-${Math.random().toString(36).slice(2, 10)}`),
    name: toSafeString(raw.name, 'Unknown Component'),
    brand: toSafeString(raw.brand, 'Generic'),
    seriesBadge: toSafeString(raw.seriesBadge, toSafeString(raw.brand, 'HARDWARE')),
    priceUsd: toSafeNumber(raw.priceUsd, 0),
    tdpWatts: toSafeNumber(raw.tdpWatts, 0),
    imageUrl: toSafeString(raw.imageUrl, ''),
    summarySpec: toSafeString(raw.summarySpec, 'N/A'),
    releaseYear: toSafeNumber(raw.releaseYear, 2025),
  };

  switch (categoryCandidate) {
    case 'motherboard': {
      const mobo: Motherboard = {
        ...base,
        category: 'motherboard',
        socket: toSafeString(raw.socket, 'AM5'),
        chipset: toSafeString(raw.chipset, 'N/A'),
        formFactor: normalizeFormFactor(raw.formFactor),
        memoryType: normalizeMemoryType(raw.memoryType),
        memorySlots: Math.max(1, Math.round(toSafeNumber(raw.memorySlots, 4))),
        maxMemoryGb: normalizeCapacityToGb(raw.maxMemoryGb, 128),
        maxMemorySpeedMts: normalizeSpeedToMtsOrMhz(raw.maxMemorySpeedMts, 6000),
        m2Slots: Math.round(toSafeNumber(raw.m2Slots, 2)),
        sataPorts: Math.round(toSafeNumber(raw.sataPorts, 4)),
        pcieVersion: toSafeString(raw.pcieVersion, 'PCIe 4.0'),
        biosVersion: toSafeString(raw.biosVersion, 'v1.00'),
        requiresBiosUpdateFor: Array.isArray(raw.requiresBiosUpdateFor)
          ? raw.requiresBiosUpdateFor.map((v) => toSafeString(v, '')).filter(Boolean)
          : undefined,
        vrmPhases: toSafeString(raw.vrmPhases, 'N/A'),
      };
      return mobo;
    }

    case 'cpu': {
      const supportedMemRaw = Array.isArray(raw.supportedMemory)
        ? raw.supportedMemory.map(normalizeMemoryType)
        : [normalizeMemoryType(raw.supportedMemory)];
      const cpu: CPU = {
        ...base,
        category: 'cpu',
        socket: toSafeString(raw.socket, 'AM5'),
        architecture: toSafeString(raw.architecture, 'N/A'),
        lithographyNm: toSafeNumber(raw.lithographyNm, 4),
        cores: Math.max(1, Math.round(toSafeNumber(raw.cores, 8))),
        threads: Math.max(1, Math.round(toSafeNumber(raw.threads, 16))),
        baseClockGhz: normalizeClockToGhz(raw.baseClockGhz, 3.5),
        boostClockGhz: normalizeClockToGhz(raw.boostClockGhz, 5.0),
        l3CacheMb: toSafeNumber(raw.l3CacheMb, 32),
        supportedMemory: supportedMemRaw.length > 0 ? Array.from(new Set(supportedMemRaw)) : ['DDR5'],
        maxMemoryGb: normalizeCapacityToGb(raw.maxMemoryGb, 128),
        pcieLanes: Math.round(toSafeNumber(raw.pcieLanes, 24)),
        pcieVersion: toSafeString(raw.pcieVersion, 'PCIe 5.0'),
        tjMaxC: toSafeNumber(raw.tjMaxC, 95),
        recommendedCooling: toSafeString(raw.recommendedCooling, '240mm AIO'),
        minBiosChipsets:
          raw.minBiosChipsets && typeof raw.minBiosChipsets === 'object'
            ? (raw.minBiosChipsets as Record<string, string>)
            : undefined,
      };
      return cpu;
    }

    case 'gpu': {
      const gpu: GPU = {
        ...base,
        category: 'gpu',
        architecture: toSafeString(raw.architecture, 'N/A'),
        lithographyNm: toSafeNumber(raw.lithographyNm, 4),
        vramGb: normalizeCapacityToGb(raw.vramGb, 8),
        vramType: toSafeString(raw.vramType, 'GDDR6X'),
        memoryBusBits: Math.round(toSafeNumber(raw.memoryBusBits, 256)),
        baseClockMhz: normalizeSpeedToMtsOrMhz(raw.baseClockMhz, 2100),
        boostClockMhz: normalizeSpeedToMtsOrMhz(raw.boostClockMhz, 2500),
        lengthMm: Math.round(toSafeNumber(raw.lengthMm, 300)),
        slotWidth: toSafeNumber(raw.slotWidth, 2.5),
        pcieInterface: toSafeString(raw.pcieInterface, 'PCIe 4.0 x16'),
        recommendedPsuWatts: Math.round(toSafeNumber(raw.recommendedPsuWatts, 750)),
        powerConnector: toSafeString(raw.powerConnector, '1x 16-pin'),
      };
      return gpu;
    }

    case 'ram': {
      const moduleCount = Math.max(1, Math.round(toSafeNumber(raw.moduleCount, 2)));
      const totalCapacityGb = normalizeCapacityToGb(raw.totalCapacityGb, 32);
      const capacityPerModuleGb =
        toSafeNumber(raw.capacityPerModuleGb, 0) > 0
          ? normalizeCapacityToGb(raw.capacityPerModuleGb, 16)
          : Math.round(totalCapacityGb / moduleCount);
      const ram: RAM = {
        ...base,
        category: 'ram',
        memoryType: normalizeMemoryType(raw.memoryType),
        totalCapacityGb,
        moduleCount,
        capacityPerModuleGb,
        speedMts: normalizeSpeedToMtsOrMhz(raw.speedMts, 6000),
        casLatency: Math.max(1, Math.round(toSafeNumber(raw.casLatency, 30))),
        voltageV: toSafeNumber(raw.voltageV, 1.35),
        heightMm: Math.round(toSafeNumber(raw.heightMm, 42)),
        profileSupport: toSafeString(raw.profileSupport, 'EXPO / XMP 3.0'),
      };
      return ram;
    }

    case 'storage': {
      const storage: Storage = {
        ...base,
        category: 'storage',
        interfaceType: normalizeStorageInterface(raw.interfaceType),
        formFactor: toSafeString(raw.formFactor, 'M.2 2280'),
        capacityGb: normalizeCapacityToGb(raw.capacityGb, 1000),
        readSpeedMbS: Math.round(toSafeNumber(raw.readSpeedMbS, 5000)),
        writeSpeedMbS: Math.round(toSafeNumber(raw.writeSpeedMbS, 4500)),
        pcieGeneration: toSafeString(raw.pcieGeneration, 'PCIe 4.0 x4'),
        tbw: Math.round(toSafeNumber(raw.tbw, 600)),
        hasHeatsink: Boolean(raw.hasHeatsink),
      };
      return storage;
    }

    case 'psu': {
      const modularRaw = toSafeString(raw.modular, 'Full');
      const modular: PSU['modular'] =
        modularRaw === 'Semi' || modularRaw === 'Non' ? modularRaw : 'Full';
      const psu: PSU = {
        ...base,
        category: 'psu',
        wattage: Math.round(toSafeNumber(raw.wattage, 750)),
        efficiencyRating: toSafeString(raw.efficiencyRating, '80+ Gold'),
        modular,
        atxStandard: toSafeString(raw.atxStandard, 'ATX 3.0'),
        lengthMm: Math.round(toSafeNumber(raw.lengthMm, 160)),
        pcie5Connector: Boolean(raw.pcie5Connector),
        warrantyYears: Math.round(toSafeNumber(raw.warrantyYears, 10)),
      };
      return psu;
    }

    case 'cpuCooler': {
      const coolerTypeRaw = toSafeString(raw.coolerType, 'AIO').toUpperCase();
      const coolerType: CPUCooler['coolerType'] = coolerTypeRaw === 'AIR' ? 'Air' : 'AIO';
      const cooler: CPUCooler = {
        ...base,
        category: 'cpuCooler',
        coolerType,
        supportedSockets: normalizeStringArray(raw.supportedSockets, ['AM5', 'LGA1700']),
        heightMm: Math.round(toSafeNumber(raw.heightMm, coolerType === 'Air' ? 160 : 62)),
        radiatorSizeMm: Math.round(toSafeNumber(raw.radiatorSizeMm, coolerType === 'AIO' ? 360 : 0)),
        maxTdpRatingWatts: Math.round(toSafeNumber(raw.maxTdpRatingWatts, 250)),
        noiseLevelDba: toSafeNumber(raw.noiseLevelDba, 28),
        fanRpmMax: Math.round(toSafeNumber(raw.fanRpmMax, 2000)),
      };
      return cooler;
    }

    case 'case': {
      const formFactorsRaw = Array.isArray(raw.supportedFormFactors)
        ? raw.supportedFormFactors.map(normalizeFormFactor)
        : [normalizeFormFactor(raw.supportedFormFactors)];
      const pcCase: Case = {
        ...base,
        category: 'case',
        supportedFormFactors:
          formFactorsRaw.length > 0 ? Array.from(new Set(formFactorsRaw)) : ['ATX', 'mATX', 'Mini-ITX'],
        maxGpuLengthMm: Math.round(toSafeNumber(raw.maxGpuLengthMm, 360)),
        maxCoolerHeightMm: Math.round(toSafeNumber(raw.maxCoolerHeightMm, 170)),
        maxRadiatorSizeMm: Math.round(toSafeNumber(raw.maxRadiatorSizeMm, 360)),
        maxPsuLengthMm: Math.round(toSafeNumber(raw.maxPsuLengthMm, 180)),
        driveBays25: Math.round(toSafeNumber(raw.driveBays25, 2)),
        driveBays35: Math.round(toSafeNumber(raw.driveBays35, 2)),
        includedFans: Math.round(toSafeNumber(raw.includedFans, 2)),
        frontPanel: toSafeString(raw.frontPanel, 'USB-C 3.2 + 2x USB-A'),
      };
      return pcCase;
    }
  }
}

export function sanitizeHardwareData(rawItems: unknown): HardwareComponent[] {
  if (!Array.isArray(rawItems)) return [];
  const sanitized: HardwareComponent[] = [];
  for (const item of rawItems) {
    if (item && typeof item === 'object') {
      const normalized = sanitizeHardwareItem(item as RawHardwarePayload);
      if (normalized) {
        sanitized.push(normalized);
      }
    }
  }
  return sanitized;
}

