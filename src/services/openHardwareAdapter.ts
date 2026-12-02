import type {
  FormFactor,
  HardwareCategory,
  HardwareComponent,
  MemoryType,
  PSU,
  StorageInterface,
} from '@/domain/hardware';
import {
  sanitizeHardwareItem,
  toSafeNumber,
  toSafeString,
  type RawHardwarePayload,
} from '@/domain/sanitizeHardwareData';

export const CATEGORY_DATASET_FILES: Record<HardwareCategory, string> = {
  cpu: 'cpu.json',
  gpu: 'video-card.json',
  motherboard: 'motherboard.json',
  ram: 'memory.json',
  storage: 'internal-hard-drive.json',
  psu: 'power-supply.json',
  cpuCooler: 'cpu-cooler.json',
  case: 'case.json',
};

const CDN_BASES = [
  'https://cdn.jsdelivr.net/gh/docyx/pc-part-dataset@main/data/json',
  'https://raw.githubusercontent.com/docyx/pc-part-dataset/main/data/json',
] as const;

const KNOWN_MULTI_WORD_BRANDS = [
  'Cooler Master',
  'Western Digital',
  'Fractal Design',
  'Lian Li',
  'be quiet!',
  'G.Skill',
  'G.SKILL',
  'SilverStone',
  'Super Flower',
  'Team Group',
  'Patriot Memory',
  'Silicon Power',
  'PowerColor',
  'Inno3D',
  'Gainward',
  'Palit',
  'ASUS ROG',
  'ASUS TUF',
];

function extractBrand(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'Generic';
  const lower = trimmed.toLowerCase();
  for (const multi of KNOWN_MULTI_WORD_BRANDS) {
    if (lower.startsWith(multi.toLowerCase())) {
      return multi;
    }
  }
  const firstWord = trimmed.split(/\s+/)[0] ?? 'Generic';
  return firstWord;
}

function makeStableId(category: HardwareCategory, index: number, name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  return `${category}:${index}:${slug || 'item'}`;
}

export function extractCategoryFromId(id: string): HardwareCategory | null {
  const prefix = id.split(':')[0] as HardwareCategory;
  if (prefix in CATEGORY_DATASET_FILES) {
    return prefix;
  }
  return null;
}

function maxFromRangeOrNumber(val: unknown, fallback = 0): number {
  if (Array.isArray(val) && val.length > 0) {
    const nums = val.map((v) => toSafeNumber(v, 0)).filter((n) => n > 0);
    return nums.length > 0 ? Math.max(...nums) : fallback;
  }
  return toSafeNumber(val, fallback);
}

function inferCpuPlatform(name: string, arch: string): {
  socket: string;
  supportedMemory: MemoryType[];
  lithographyNm: number;
  pcieVersion: string;
  pcieLanes: number;
  threadsMultiplier: number;
} {
  const n = name.toUpperCase();
  const a = arch.toUpperCase();

  // AMD Threadripper
  if (n.includes('THREADRIPPER')) {
    if (a.includes('ZEN 4') || a.includes('ZEN 5') || /79\d\d|99\d\d/.test(n)) {
      return { socket: 'sTR5', supportedMemory: ['DDR5'], lithographyNm: 5, pcieVersion: 'PCIe 5.0', pcieLanes: 88, threadsMultiplier: 2 };
    }
    return { socket: 'sTRX4', supportedMemory: ['DDR4'], lithographyNm: 7, pcieVersion: 'PCIe 4.0', pcieLanes: 64, threadsMultiplier: 2 };
  }

  // AMD Ryzen AM5 (Zen 4 / Zen 5 / 7000 / 8000 / 9000)
  if (
    a.includes('ZEN 5') ||
    a.includes('ZEN 4') ||
    (n.includes('RYZEN') && /\b[789]\d{3}/.test(n))
  ) {
    return {
      socket: 'AM5',
      supportedMemory: ['DDR5'],
      lithographyNm: a.includes('ZEN 5') ? 4 : 5,
      pcieVersion: 'PCIe 5.0',
      pcieLanes: 28,
      threadsMultiplier: 2,
    };
  }

  // AMD Ryzen AM4 (Zen / Zen+ / Zen 2 / Zen 3 / 1000-5000)
  if (a.includes('ZEN') || n.includes('RYZEN') || n.includes('ATHLON')) {
    return {
      socket: 'AM4',
      supportedMemory: ['DDR4'],
      lithographyNm: a.includes('ZEN 3') || a.includes('ZEN 2') ? 7 : 12,
      pcieVersion: a.includes('ZEN 3') || a.includes('ZEN 2') ? 'PCIe 4.0' : 'PCIe 3.0',
      pcieLanes: 24,
      threadsMultiplier: 2,
    };
  }

  // Intel Core Ultra 200S (Arrow Lake -> LGA1851)
  if (a.includes('ARROW LAKE') || n.includes('CORE ULTRA')) {
    return {
      socket: 'LGA1851',
      supportedMemory: ['DDR5'],
      lithographyNm: 3,
      pcieVersion: 'PCIe 5.0',
      pcieLanes: 24,
      threadsMultiplier: 1,
    };
  }

  // Intel 12th/13th/14th Gen (Alder Lake / Raptor Lake -> LGA1700)
  if (
    a.includes('RAPTOR LAKE') ||
    a.includes('ALDER LAKE') ||
    /I[3579]-1[234]\d{3}/.test(n)
  ) {
    return {
      socket: 'LGA1700',
      supportedMemory: ['DDR4', 'DDR5'],
      lithographyNm: 10,
      pcieVersion: 'PCIe 5.0',
      pcieLanes: 20,
      threadsMultiplier: 2,
    };
  }

  // Intel 10th/11th Gen (Comet Lake / Rocket Lake -> LGA1200)
  if (
    a.includes('COMET LAKE') ||
    a.includes('ROCKET LAKE') ||
    /I[3579]-1[01]\d{3}/.test(n)
  ) {
    return {
      socket: 'LGA1200',
      supportedMemory: ['DDR4'],
      lithographyNm: 14,
      pcieVersion: a.includes('ROCKET') ? 'PCIe 4.0' : 'PCIe 3.0',
      pcieLanes: 20,
      threadsMultiplier: 2,
    };
  }

  // Intel 8th/9th Gen (Coffee Lake -> LGA1151)
  if (a.includes('COFFEE LAKE') || a.includes('KABY LAKE') || a.includes('SKYLAKE')) {
    return {
      socket: 'LGA1151',
      supportedMemory: ['DDR4'],
      lithographyNm: 14,
      pcieVersion: 'PCIe 3.0',
      pcieLanes: 16,
      threadsMultiplier: 2,
    };
  }

  return {
    socket: n.includes('INTEL') ? 'LGA1700' : 'AM5',
    supportedMemory: ['DDR4', 'DDR5'],
    lithographyNm: 7,
    pcieVersion: 'PCIe 4.0',
    pcieLanes: 20,
    threadsMultiplier: 2,
  };
}

function inferGpuSpecs(chipset: string, vramGb: number): {
  tdpWatts: number;
  architecture: string;
  lithographyNm: number;
  vramType: string;
  memoryBusBits: number;
  pcieInterface: string;
  powerConnector: string;
} {
  const c = chipset.toUpperCase();

  // NVIDIA RTX 50 series (Blackwell)
  if (c.includes('5090')) {
    return { tdpWatts: 575, architecture: 'Blackwell', lithographyNm: 4, vramType: 'GDDR7', memoryBusBits: 512, pcieInterface: 'PCIe 5.0 x16', powerConnector: '1x 16-pin (12V-2x6)' };
  }
  if (c.includes('5080')) {
    return { tdpWatts: 360, architecture: 'Blackwell', lithographyNm: 4, vramType: 'GDDR7', memoryBusBits: 256, pcieInterface: 'PCIe 5.0 x16', powerConnector: '1x 16-pin (12V-2x6)' };
  }
  if (c.includes('5070 TI')) {
    return { tdpWatts: 300, architecture: 'Blackwell', lithographyNm: 4, vramType: 'GDDR7', memoryBusBits: 256, pcieInterface: 'PCIe 5.0 x16', powerConnector: '1x 16-pin (12V-2x6)' };
  }
  if (c.includes('5070')) {
    return { tdpWatts: 250, architecture: 'Blackwell', lithographyNm: 4, vramType: 'GDDR7', memoryBusBits: 192, pcieInterface: 'PCIe 5.0 x16', powerConnector: '1x 16-pin (12V-2x6)' };
  }
  if (c.includes('5060')) {
    return { tdpWatts: 180, architecture: 'Blackwell', lithographyNm: 4, vramType: 'GDDR7', memoryBusBits: 128, pcieInterface: 'PCIe 5.0 x8', powerConnector: '1x 8-pin PCIe' };
  }

  // NVIDIA RTX 40 series (Ada Lovelace)
  if (c.includes('4090')) {
    return { tdpWatts: 450, architecture: 'Ada Lovelace', lithographyNm: 4, vramType: 'GDDR6X', memoryBusBits: 384, pcieInterface: 'PCIe 4.0 x16', powerConnector: '1x 16-pin (12VHPWR)' };
  }
  if (c.includes('4080')) {
    return { tdpWatts: 320, architecture: 'Ada Lovelace', lithographyNm: 4, vramType: 'GDDR6X', memoryBusBits: 256, pcieInterface: 'PCIe 4.0 x16', powerConnector: '1x 16-pin (12VHPWR)' };
  }
  if (c.includes('4070 TI')) {
    return { tdpWatts: 285, architecture: 'Ada Lovelace', lithographyNm: 4, vramType: 'GDDR6X', memoryBusBits: vramGb >= 16 ? 256 : 192, pcieInterface: 'PCIe 4.0 x16', powerConnector: '1x 16-pin (12VHPWR)' };
  }
  if (c.includes('4070')) {
    return { tdpWatts: 220, architecture: 'Ada Lovelace', lithographyNm: 4, vramType: 'GDDR6X', memoryBusBits: 192, pcieInterface: 'PCIe 4.0 x16', powerConnector: '1x 16-pin (12VHPWR)' };
  }
  if (c.includes('4060 TI')) {
    return { tdpWatts: 165, architecture: 'Ada Lovelace', lithographyNm: 4, vramType: 'GDDR6', memoryBusBits: 128, pcieInterface: 'PCIe 4.0 x8', powerConnector: '1x 8-pin PCIe' };
  }
  if (c.includes('4060')) {
    return { tdpWatts: 115, architecture: 'Ada Lovelace', lithographyNm: 4, vramType: 'GDDR6', memoryBusBits: 128, pcieInterface: 'PCIe 4.0 x8', powerConnector: '1x 8-pin PCIe' };
  }

  // NVIDIA RTX 30 series (Ampere)
  if (c.includes('3090')) {
    return { tdpWatts: 350, architecture: 'Ampere', lithographyNm: 8, vramType: 'GDDR6X', memoryBusBits: 384, pcieInterface: 'PCIe 4.0 x16', powerConnector: '3x 8-pin PCIe' };
  }
  if (c.includes('3080')) {
    return { tdpWatts: 320, architecture: 'Ampere', lithographyNm: 8, vramType: 'GDDR6X', memoryBusBits: 320, pcieInterface: 'PCIe 4.0 x16', powerConnector: '2x 8-pin PCIe' };
  }
  if (c.includes('3070')) {
    return { tdpWatts: 240, architecture: 'Ampere', lithographyNm: 8, vramType: 'GDDR6', memoryBusBits: 256, pcieInterface: 'PCIe 4.0 x16', powerConnector: '2x 8-pin PCIe' };
  }
  if (c.includes('3060')) {
    return { tdpWatts: 170, architecture: 'Ampere', lithographyNm: 8, vramType: 'GDDR6', memoryBusBits: 192, pcieInterface: 'PCIe 4.0 x16', powerConnector: '1x 8-pin PCIe' };
  }
  if (c.includes('3050')) {
    return { tdpWatts: 130, architecture: 'Ampere', lithographyNm: 8, vramType: 'GDDR6', memoryBusBits: 128, pcieInterface: 'PCIe 4.0 x8', powerConnector: '1x 8-pin PCIe' };
  }

  // AMD RDNA 4 (RX 9000)
  if (c.includes('9070 XT')) {
    return { tdpWatts: 304, architecture: 'RDNA 4', lithographyNm: 4, vramType: 'GDDR6', memoryBusBits: 256, pcieInterface: 'PCIe 5.0 x16', powerConnector: '2x 8-pin PCIe' };
  }
  if (c.includes('9070')) {
    return { tdpWatts: 220, architecture: 'RDNA 4', lithographyNm: 4, vramType: 'GDDR6', memoryBusBits: 256, pcieInterface: 'PCIe 5.0 x16', powerConnector: '2x 8-pin PCIe' };
  }
  if (c.includes('9060')) {
    return { tdpWatts: 160, architecture: 'RDNA 4', lithographyNm: 4, vramType: 'GDDR6', memoryBusBits: 128, pcieInterface: 'PCIe 5.0 x16', powerConnector: '1x 8-pin PCIe' };
  }

  // AMD RDNA 3 (RX 7000)
  if (c.includes('7900 XTX')) {
    return { tdpWatts: 355, architecture: 'RDNA 3', lithographyNm: 5, vramType: 'GDDR6', memoryBusBits: 384, pcieInterface: 'PCIe 4.0 x16', powerConnector: '3x 8-pin PCIe' };
  }
  if (c.includes('7900')) {
    return { tdpWatts: 300, architecture: 'RDNA 3', lithographyNm: 5, vramType: 'GDDR6', memoryBusBits: 320, pcieInterface: 'PCIe 4.0 x16', powerConnector: '2x 8-pin PCIe' };
  }
  if (c.includes('7800')) {
    return { tdpWatts: 263, architecture: 'RDNA 3', lithographyNm: 5, vramType: 'GDDR6', memoryBusBits: 256, pcieInterface: 'PCIe 4.0 x16', powerConnector: '2x 8-pin PCIe' };
  }
  if (c.includes('7700')) {
    return { tdpWatts: 245, architecture: 'RDNA 3', lithographyNm: 5, vramType: 'GDDR6', memoryBusBits: 192, pcieInterface: 'PCIe 4.0 x16', powerConnector: '2x 8-pin PCIe' };
  }
  if (c.includes('7600')) {
    return { tdpWatts: 165, architecture: 'RDNA 3', lithographyNm: 6, vramType: 'GDDR6', memoryBusBits: 128, pcieInterface: 'PCIe 4.0 x8', powerConnector: '1x 8-pin PCIe' };
  }

  // AMD RDNA 2 (RX 6000)
  if (c.includes('6950') || c.includes('6900')) {
    return { tdpWatts: 300, architecture: 'RDNA 2', lithographyNm: 7, vramType: 'GDDR6', memoryBusBits: 256, pcieInterface: 'PCIe 4.0 x16', powerConnector: '2x 8-pin PCIe' };
  }
  if (c.includes('6800')) {
    return { tdpWatts: 250, architecture: 'RDNA 2', lithographyNm: 7, vramType: 'GDDR6', memoryBusBits: 256, pcieInterface: 'PCIe 4.0 x16', powerConnector: '2x 8-pin PCIe' };
  }
  if (c.includes('6750') || c.includes('6700')) {
    return { tdpWatts: 230, architecture: 'RDNA 2', lithographyNm: 7, vramType: 'GDDR6', memoryBusBits: 192, pcieInterface: 'PCIe 4.0 x16', powerConnector: '2x 8-pin PCIe' };
  }
  if (c.includes('6650') || c.includes('6600')) {
    return { tdpWatts: 132, architecture: 'RDNA 2', lithographyNm: 7, vramType: 'GDDR6', memoryBusBits: 128, pcieInterface: 'PCIe 4.0 x8', powerConnector: '1x 8-pin PCIe' };
  }

  // Intel Arc
  if (c.includes('ARC B580') || c.includes('ARC B570')) {
    return { tdpWatts: 190, architecture: 'Battlemage', lithographyNm: 4, vramType: 'GDDR6', memoryBusBits: 192, pcieInterface: 'PCIe 4.0 x8', powerConnector: '1x 8-pin PCIe' };
  }
  if (c.includes('ARC A')) {
    return { tdpWatts: 225, architecture: 'Alchemist', lithographyNm: 6, vramType: 'GDDR6', memoryBusBits: 256, pcieInterface: 'PCIe 4.0 x16', powerConnector: '2x 8-pin PCIe' };
  }

  // Reasonable default by VRAM tier
  const estimatedTdp = vramGb >= 16 ? 260 : vramGb >= 12 ? 200 : vramGb >= 8 ? 150 : 75;
  return {
    tdpWatts: estimatedTdp,
    architecture: chipset || 'Discrete GPU',
    lithographyNm: 7,
    vramType: 'GDDR6',
    memoryBusBits: vramGb >= 12 ? 192 : 128,
    pcieInterface: 'PCIe 4.0 x16',
    powerConnector: estimatedTdp >= 220 ? '2x 8-pin PCIe' : '1x 8-pin PCIe',
  };
}

function inferMotherboardDetails(name: string, socket: string, formFactor: string): {
  chipset: string;
  memoryType: MemoryType;
  m2Slots: number;
  sataPorts: number;
  pcieVersion: string;
} {
  const n = name.toUpperCase();
  const s = socket.toUpperCase();

  const chipsetMatch = n.match(
    /\b(X870E|X870|B850|B840|X670E|X670|B650E|B650|A620|X570S|X570|B550|A520|X470|B450|Z890|B860|H810|Z790|B760|H770|Z690|B660|H670|H610|Z590|B560|Z490|B460|TRX50|WRX90)\b/
  );
  const chipset = chipsetMatch ? chipsetMatch[1] : s || 'ATX';

  let memoryType: MemoryType = 'DDR5';
  if (
    s === 'AM4' ||
    s === 'LGA1200' ||
    s === 'LGA1151' ||
    /\bD4\b|DDR4/.test(n)
  ) {
    memoryType = 'DDR4';
  } else if (s === 'AM5' || s === 'LGA1851' || s === 'STR5') {
    memoryType = 'DDR5';
  } else if (s === 'LGA1700' && /\bD4\b|DDR4/.test(n)) {
    memoryType = 'DDR4';
  }

  const ff = formFactor.toUpperCase();
  const isMiniItx = ff.includes('ITX');
  const isHighEnd = /X870|X670|Z890|Z790|Z690|TRX50|WRX90/.test(chipset);

  const m2Slots = isMiniItx ? 2 : isHighEnd ? 4 : 2;
  const sataPorts = isMiniItx ? 2 : isHighEnd ? 6 : 4;
  const pcieVersion =
    /X870|B850|X670E|B650E|Z890|B860|Z790|Z690/.test(chipset)
      ? 'PCIe 5.0'
      : s === 'AM4' && /B450|X470|A320/.test(chipset)
        ? 'PCIe 3.0'
        : 'PCIe 4.0';

  return { chipset, memoryType, m2Slots, sataPorts, pcieVersion };
}

function mapRawDatasetRow(
  category: HardwareCategory,
  raw: Record<string, unknown>,
  index: number
): HardwareComponent | null {
  const rawName = toSafeString(raw.name, '');
  if (!rawName) return null;

  const priceUsd = Number(toSafeNumber(raw.price, 0).toFixed(2));
  const id = makeStableId(category, index, rawName);

  switch (category) {
    case 'cpu': {
      const brand = extractBrand(rawName);
      const cores = Math.max(1, Math.round(toSafeNumber(raw.core_count, 4)));
      const baseClock = toSafeNumber(raw.core_clock, 3.0);
      const boostClock = toSafeNumber(raw.boost_clock, baseClock);
      const tdp = Math.round(toSafeNumber(raw.tdp, 65));
      const arch = toSafeString(raw.microarchitecture, 'Desktop CPU');
      const platform = inferCpuPlatform(rawName, arch);
      const threads = Math.max(cores, Math.round(cores * platform.threadsMultiplier));

      const payload: RawHardwarePayload = {
        id,
        category: 'cpu',
        name: rawName,
        brand,
        seriesBadge: arch.toUpperCase(),
        priceUsd,
        tdpWatts: tdp,
        imageUrl: '',
        summarySpec: `${platform.socket} • ${cores}C • ${boostClock.toFixed(1)} GHz • ${tdp}W`,
        releaseYear: 2024,
        socket: platform.socket,
        architecture: arch,
        lithographyNm: platform.lithographyNm,
        cores,
        threads,
        baseClockGhz: baseClock,
        boostClockGhz: boostClock,
        l3CacheMb: rawName.toUpperCase().includes('X3D') ? 96 : cores >= 12 ? 64 : 32,
        supportedMemory: platform.supportedMemory,
        maxMemoryGb: platform.socket === 'AM5' || platform.socket === 'LGA1851' ? 192 : 128,
        pcieLanes: platform.pcieLanes,
        pcieVersion: platform.pcieVersion,
        tjMaxC: platform.socket === 'AM5' ? 95 : 100,
        recommendedCooling: tdp >= 150 ? '360mm AIO' : tdp >= 105 ? '240mm AIO / Dual Tower' : 'Air Cooler',
        minBiosChipsets:
          arch.toUpperCase().includes('ZEN 5')
            ? { B650: 'v3024', B650E: 'v3024', X670: 'v2204', X670E: 'v2204', A620: 'v3024' }
            : undefined,
      };
      return sanitizeHardwareItem(payload);
    }

    case 'gpu': {
      const chipset = toSafeString(raw.chipset, '');
      const vramGb = Math.round(toSafeNumber(raw.memory, 8));
      const baseClockMhz = Math.round(toSafeNumber(raw.core_clock, 0));
      const boostClockMhz = Math.round(toSafeNumber(raw.boost_clock, baseClockMhz));
      const lengthMm = Math.round(toSafeNumber(raw.length, 280));
      const brand = extractBrand(rawName);
      const displayName =
        chipset && !rawName.toLowerCase().includes(chipset.toLowerCase())
          ? `${chipset} — ${rawName}`
          : rawName;
      const inferred = inferGpuSpecs(chipset || rawName, vramGb);

      const payload: RawHardwarePayload = {
        id,
        category: 'gpu',
        name: displayName,
        brand,
        seriesBadge: inferred.architecture.toUpperCase(),
        priceUsd,
        tdpWatts: inferred.tdpWatts,
        imageUrl: '',
        summarySpec: `${vramGb}GB ${inferred.vramType} • ${lengthMm}mm • ${inferred.tdpWatts}W`,
        releaseYear: 2024,
        architecture: inferred.architecture,
        lithographyNm: inferred.lithographyNm,
        vramGb,
        vramType: inferred.vramType,
        memoryBusBits: inferred.memoryBusBits,
        baseClockMhz,
        boostClockMhz,
        lengthMm,
        slotWidth: lengthMm >= 320 ? 3.2 : 2.5,
        pcieInterface: inferred.pcieInterface,
        recommendedPsuWatts: Math.ceil((inferred.tdpWatts + 250) / 50) * 50,
        powerConnector: inferred.powerConnector,
      };
      return sanitizeHardwareItem(payload);
    }

    case 'motherboard': {
      const brand = extractBrand(rawName);
      const socket = toSafeString(raw.socket, 'AM5');
      const formFactor = toSafeString(raw.form_factor, 'ATX');
      const memorySlots = Math.max(2, Math.round(toSafeNumber(raw.memory_slots, 4)));
      const maxMemoryGb = Math.round(toSafeNumber(raw.max_memory, 128));
      const details = inferMotherboardDetails(rawName, socket, formFactor);

      const payload: RawHardwarePayload = {
        id,
        category: 'motherboard',
        name: rawName,
        brand,
        seriesBadge: `${socket} ${details.chipset}`,
        priceUsd,
        tdpWatts: details.m2Slots >= 4 ? 45 : 35,
        imageUrl: '',
        summarySpec: `${socket} • ${formFactor} • ${details.memoryType} • ${memorySlots}x DIMM`,
        releaseYear: 2024,
        socket,
        chipset: details.chipset,
        formFactor,
        memoryType: details.memoryType,
        memorySlots,
        maxMemoryGb,
        maxMemorySpeedMts: details.memoryType === 'DDR5' ? 7600 : 4800,
        m2Slots: details.m2Slots,
        sataPorts: details.sataPorts,
        pcieVersion: details.pcieVersion,
        biosVersion: 'Latest',
        vrmPhases: details.m2Slots >= 4 ? '14+2 Phases' : '10+2 Phases',
      };
      return sanitizeHardwareItem(payload);
    }

    case 'ram': {
      const brand = extractBrand(rawName);
      let ddrGen = 5;
      let speedMts = 5600;
      if (Array.isArray(raw.speed) && raw.speed.length >= 2) {
        ddrGen = toSafeNumber(raw.speed[0], 5);
        speedMts = Math.round(toSafeNumber(raw.speed[1], 5600));
      } else {
        speedMts = Math.round(toSafeNumber(raw.speed, 3200));
        ddrGen = speedMts >= 4800 ? 5 : 4;
      }
      const memoryType: MemoryType = ddrGen <= 4 ? 'DDR4' : 'DDR5';

      let moduleCount = 2;
      let capacityPerModuleGb = 16;
      if (Array.isArray(raw.modules) && raw.modules.length >= 2) {
        moduleCount = Math.max(1, Math.round(toSafeNumber(raw.modules[0], 2)));
        capacityPerModuleGb = Math.max(1, Math.round(toSafeNumber(raw.modules[1], 16)));
      }
      const totalCapacityGb = moduleCount * capacityPerModuleGb;
      const casLatency = Math.max(1, Math.round(toSafeNumber(raw.cas_latency, memoryType === 'DDR5' ? 36 : 16)));

      const payload: RawHardwarePayload = {
        id,
        category: 'ram',
        name: rawName,
        brand,
        seriesBadge: `${memoryType}-${speedMts}`,
        priceUsd,
        tdpWatts: Math.max(6, moduleCount * 6),
        imageUrl: '',
        summarySpec: `${memoryType}-${speedMts} • CL${casLatency} • ${moduleCount}x${capacityPerModuleGb}GB`,
        releaseYear: 2024,
        memoryType,
        totalCapacityGb,
        moduleCount,
        capacityPerModuleGb,
        speedMts,
        casLatency,
        voltageV: memoryType === 'DDR5' ? 1.35 : 1.35,
        heightMm: rawName.toUpperCase().includes('RGB') ? 44 : 34,
        profileSupport: memoryType === 'DDR5' ? 'EXPO / XMP 3.0' : 'XMP 2.0',
      };
      return sanitizeHardwareItem(payload);
    }

    case 'storage': {
      const brand = extractBrand(rawName);
      const capacityGb = Math.round(toSafeNumber(raw.capacity, 1000));
      const rawInterface = toSafeString(raw.interface, 'M.2 PCIe 4.0 X4');
      const rawFormFactor = toSafeString(raw.form_factor, 'M.2-2280');
      const rawType = raw.type;
      const isHdd = typeof rawType === 'number' || String(rawType).toUpperCase().includes('HDD');
      const isM2 =
        rawFormFactor.toUpperCase().includes('M.2') ||
        rawInterface.toUpperCase().includes('M.2') ||
        rawInterface.toUpperCase().includes('PCIE');

      const interfaceType: StorageInterface = isHdd
        ? 'SATA HDD'
        : isM2
          ? 'M.2 NVMe'
          : 'SATA SSD';

      const upperIf = rawInterface.toUpperCase();
      const readSpeedMbS =
        interfaceType === 'SATA HDD'
          ? 210
          : interfaceType === 'SATA SSD'
            ? 560
            : upperIf.includes('5.0')
              ? 12400
              : upperIf.includes('4.0')
                ? 7000
                : 3500;
      const writeSpeedMbS = Math.round(readSpeedMbS * 0.88);
      const capLabel =
        capacityGb >= 1000 && capacityGb % 1000 === 0
          ? `${capacityGb / 1000}TB`
          : `${capacityGb}GB`;

      const payload: RawHardwarePayload = {
        id,
        category: 'storage',
        name: `${rawName} ${capLabel}`,
        brand,
        seriesBadge: interfaceType.toUpperCase(),
        priceUsd,
        tdpWatts: interfaceType === 'M.2 NVMe' ? 8 : 5,
        imageUrl: '',
        summarySpec: `${capLabel} ${interfaceType} • ${rawFormFactor}`,
        releaseYear: 2024,
        interfaceType,
        formFactor: rawFormFactor,
        capacityGb,
        readSpeedMbS,
        writeSpeedMbS,
        pcieGeneration: rawInterface,
        tbw: Math.max(300, Math.round(capacityGb * 0.6)),
        hasHeatsink: rawName.toLowerCase().includes('heatsink'),
      };
      return sanitizeHardwareItem(payload);
    }

    case 'psu': {
      const brand = extractBrand(rawName);
      const wattage = Math.round(toSafeNumber(raw.wattage, 650));
      const effRaw = toSafeString(raw.efficiency, 'gold').toLowerCase();
      const efficiencyRating =
        effRaw === 'titanium'
          ? '80+ Titanium'
          : effRaw === 'platinum'
            ? '80+ Platinum'
            : effRaw === 'gold'
              ? '80+ Gold'
              : effRaw === 'silver'
                ? '80+ Silver'
                : effRaw === 'bronze'
                  ? '80+ Bronze'
                  : '80+ Standard';
      const modRaw = raw.modular;
      const modular: PSU['modular'] =
        modRaw === 'Full' || modRaw === true
          ? 'Full'
          : modRaw === 'Semi'
            ? 'Semi'
            : 'Non';
      const upperName = rawName.toUpperCase();
      const pcie5Connector =
        upperName.includes('PCIE5') ||
        upperName.includes('ATX 3') ||
        upperName.includes('3.0') ||
        upperName.includes('3.1') ||
        wattage >= 850;
      const isSfx = toSafeString(raw.type, 'ATX').toUpperCase().includes('SFX');

      const payload: RawHardwarePayload = {
        id,
        category: 'psu',
        name: rawName,
        brand,
        seriesBadge: efficiencyRating.toUpperCase(),
        priceUsd,
        tdpWatts: 0,
        imageUrl: '',
        summarySpec: `${wattage}W • ${efficiencyRating} • ${modular} Modular`,
        releaseYear: 2024,
        wattage,
        efficiencyRating,
        modular,
        atxStandard: pcie5Connector ? 'ATX 3.0' : 'ATX 2.52',
        lengthMm: isSfx ? 125 : wattage >= 1000 ? 170 : 150,
        pcie5Connector,
        warrantyYears: effRaw === 'platinum' || effRaw === 'titanium' ? 10 : 7,
      };
      return sanitizeHardwareItem(payload);
    }

    case 'cpuCooler': {
      const brand = extractBrand(rawName);
      const radiatorSizeMm = Math.round(toSafeNumber(raw.size, 0));
      const isAio = radiatorSizeMm >= 120;
      const fanRpmMax = Math.round(maxFromRangeOrNumber(raw.rpm, 1800));
      const noiseLevelDba = Number(maxFromRangeOrNumber(raw.noise_level, 28).toFixed(1));
      const heightMm = isAio ? 64 : 158;
      const maxTdpRatingWatts = isAio
        ? radiatorSizeMm >= 360
          ? 340
          : radiatorSizeMm >= 280
            ? 280
            : 240
        : 220;

      const payload: RawHardwarePayload = {
        id,
        category: 'cpuCooler',
        name: rawName,
        brand,
        seriesBadge: isAio ? `${radiatorSizeMm}MM AIO` : 'AIR COOLER',
        priceUsd,
        tdpWatts: isAio ? 18 : 8,
        imageUrl: '',
        summarySpec: isAio
          ? `${radiatorSizeMm}mm AIO • ${maxTdpRatingWatts}W Max`
          : `Air • ${heightMm}mm • ${noiseLevelDba} dBA`,
        releaseYear: 2024,
        coolerType: isAio ? 'AIO' : 'Air',
        supportedSockets: ['AM5', 'AM4', 'LGA1851', 'LGA1700', 'LGA1200'],
        heightMm,
        radiatorSizeMm,
        maxTdpRatingWatts,
        noiseLevelDba,
        fanRpmMax,
      };
      return sanitizeHardwareItem(payload);
    }

    case 'case': {
      const brand = extractBrand(rawName);
      const caseType = toSafeString(raw.type, 'ATX Mid Tower');
      const upperType = caseType.toUpperCase();

      let supportedFormFactors: FormFactor[] = ['ATX', 'mATX', 'Mini-ITX'];
      let maxGpuLengthMm = 370;
      let maxCoolerHeightMm = 170;
      let maxRadiatorSizeMm = 360;
      let maxPsuLengthMm = 180;

      if (upperType.includes('FULL TOWER')) {
        supportedFormFactors = ['E-ATX', 'ATX', 'mATX', 'Mini-ITX'];
        maxGpuLengthMm = 440;
        maxCoolerHeightMm = 185;
        maxRadiatorSizeMm = 420;
        maxPsuLengthMm = 220;
      } else if (upperType.includes('MINI ITX') || upperType.includes('HTPC')) {
        supportedFormFactors = ['Mini-ITX'];
        maxGpuLengthMm = 320;
        maxCoolerHeightMm = 130;
        maxRadiatorSizeMm = 240;
        maxPsuLengthMm = 140;
      } else if (upperType.includes('MICROATX') || upperType.includes('MINI TOWER')) {
        supportedFormFactors = ['mATX', 'Mini-ITX'];
        maxGpuLengthMm = 340;
        maxCoolerHeightMm = 160;
        maxRadiatorSizeMm = 280;
        maxPsuLengthMm = 160;
      }

      const bays35 = Math.round(toSafeNumber(raw.internal_35_bays, 2));
      const sidePanel = toSafeString(raw.side_panel, 'Tempered Glass');

      const payload: RawHardwarePayload = {
        id,
        category: 'case',
        name: rawName,
        brand,
        seriesBadge: caseType.toUpperCase().slice(0, 18),
        priceUsd,
        tdpWatts: 0,
        imageUrl: '',
        summarySpec: `${caseType} • Max GPU ${maxGpuLengthMm}mm`,
        releaseYear: 2024,
        supportedFormFactors,
        maxGpuLengthMm,
        maxCoolerHeightMm,
        maxRadiatorSizeMm,
        maxPsuLengthMm,
        driveBays25: 2,
        driveBays35: bays35,
        includedFans: 2,
        frontPanel: sidePanel,
      };
      return sanitizeHardwareItem(payload);
    }
  }
}

/**
 * Fetches a full category catalog from the public online pc-part-dataset CDN
 * with automatic fallback to GitHub Raw and full AbortSignal support.
 */
export async function fetchOpenCategoryDataset(
  category: HardwareCategory,
  signal?: AbortSignal
): Promise<HardwareComponent[]> {
  const file = CATEGORY_DATASET_FILES[category];
  let lastError: Error | null = null;

  for (const baseUrl of CDN_BASES) {
    try {
      const response = await fetch(`${baseUrl}/${file}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal,
      });

      if (response.status === 429) {
        const err = new Error('Rate limit exceeded (HTTP 429)') as Error & { status?: number };
        err.status = 429;
        throw err;
      }

      if (!response.ok) {
        lastError = new Error(`HTTP ${response.status} from ${baseUrl}`);
        continue;
      }

      const rawList = (await response.json()) as unknown;
      if (!Array.isArray(rawList)) {
        lastError = new Error('Unexpected JSON payload shape');
        continue;
      }

      const mapped: HardwareComponent[] = [];
      for (let i = 0; i < rawList.length; i += 1) {
        const row = rawList[i];
        if (row && typeof row === 'object') {
          const item = mapRawDatasetRow(category, row as Record<string, unknown>, i);
          if (item) mapped.push(item);
        }
      }
      return mapped;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw error;
      }
      if ((error as { status?: number })?.status === 429) {
        throw error;
      }
      lastError = error instanceof Error ? error : new Error('Network error');
    }
  }

  throw lastError ?? new Error(`Failed to fetch online dataset for ${category}`);
}

