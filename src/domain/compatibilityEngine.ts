import type { HardwareCategory, RigBuildSlots } from './hardware';

export type CompatibilitySeverity = 'OK' | 'WARNING' | 'ERROR';

export interface CompatibilityIssue {
  id: string;
  severity: Exclude<CompatibilitySeverity, 'OK'>;
  category: HardwareCategory | 'system';
  messageKey: string;
  params: Record<string, string | number>;
}

export interface WattageBreakdown {
  cpu: number;
  cpuCooler: number;
  motherboard: number;
  gpu: number;
  ram: number;
  storage: number;
  totalEstimatedWatts: number;
  recommendedPsuWatts: number;
  psuWattage: number;
  loadRatio: number; // 0 to >1
  headroomPercent: number;
}

export interface CompatibilityReport {
  severity: CompatibilitySeverity;
  isEmpty: boolean;
  filledCategoriesCount: number;
  issues: CompatibilityIssue[];
  errors: CompatibilityIssue[];
  warnings: CompatibilityIssue[];
  wattage: WattageBreakdown;
  ramSlotsUsed: number;
  ramSlotsAvailable: number;
  m2SlotsUsed: number;
  m2SlotsAvailable: number;
  sataPortsUsed: number;
  sataPortsAvailable: number;
  selectedPartsCount: number;
}

function safeWatts(val: number | undefined | null): number {
  return typeof val === 'number' && Number.isFinite(val) && val > 0 ? val : 0;
}

/**
 * Evaluates full hardware compatibility across single slots (CPU, Motherboard, GPU, PSU,
 * CPUCooler, Case) and multi-slots (RAM[], Storage[]).
 * Never deletes user-selected components; surfaces exact excess counts (e.g. 4/2 slots).
 */
export function evaluateRigCompatibility(slots: RigBuildSlots): CompatibilityReport {
  const issues: CompatibilityIssue[] = [];

  const { cpu, cpuCooler, motherboard, gpu, ram, storage, psu, pcCase } = slots;

  // 1. Wattage Calculation (NaN-proof)
  const cpuW = safeWatts(cpu?.tdpWatts);
  const coolerW = safeWatts(cpuCooler?.tdpWatts);
  const moboW = safeWatts(motherboard?.tdpWatts);
  const gpuW = safeWatts(gpu?.tdpWatts);
  const ramW = ram.reduce((acc, kit) => acc + safeWatts(kit.tdpWatts), 0);
  const storageW = storage.reduce((acc, drive) => acc + safeWatts(drive.tdpWatts), 0);

  const totalEstimatedWatts = Math.round(cpuW + coolerW + moboW + gpuW + ramW + storageW);
  const recommendedPsuWatts = Math.ceil(totalEstimatedWatts * 1.2);
  const psuWattage = safeWatts(psu?.wattage);
  const loadRatio = psuWattage > 0 ? totalEstimatedWatts / psuWattage : 0;
  const headroomPercent =
    psuWattage > 0 ? Math.round(((psuWattage - totalEstimatedWatts) / psuWattage) * 100) : 0;

  // 2. CPU <-> Motherboard Socket & BIOS Check
  if (cpu && motherboard) {
    if (cpu.socket.toUpperCase() !== motherboard.socket.toUpperCase()) {
      issues.push({
        id: 'socket-mismatch',
        severity: 'ERROR',
        category: 'motherboard',
        messageKey: 'compatibility.issues.socketMismatch',
        params: {
          cpuName: cpu.name,
          cpuSocket: cpu.socket,
          moboName: motherboard.name,
          moboSocket: motherboard.socket,
        },
      });
    } else {
      // Check BIOS update advisory
      const requiredBiosFromCpu = cpu.minBiosChipsets?.[motherboard.chipset];
      const moboFlagsCpu = motherboard.requiresBiosUpdateFor?.includes(cpu.id);
      if (requiredBiosFromCpu || moboFlagsCpu) {
        issues.push({
          id: 'bios-update-advisory',
          severity: 'WARNING',
          category: 'motherboard',
          messageKey: 'compatibility.issues.biosUpdate',
          params: {
            moboName: motherboard.name,
            biosVersion: requiredBiosFromCpu ?? motherboard.biosVersion,
            cpuName: cpu.name,
          },
        });
      }
    }
  }

  // 3. RAM <-> Motherboard & CPU Type + DIMM Slot Count Check
  const ramSlotsUsed = ram.reduce((sum, kit) => sum + Math.max(1, kit.moduleCount), 0);
  const ramSlotsAvailable = motherboard?.memorySlots ?? 4;

  if (ram.length > 0 && motherboard) {
    const mismatchedKits = ram.filter((kit) => kit.memoryType !== motherboard.memoryType);
    if (mismatchedKits.length > 0) {
      issues.push({
        id: 'ram-type-mismatch',
        severity: 'ERROR',
        category: 'ram',
        messageKey: 'compatibility.issues.ramTypeMismatch',
        params: {
          ramType: mismatchedKits[0].memoryType,
          moboType: motherboard.memoryType,
          moboName: motherboard.name,
        },
      });
    }

    if (ramSlotsUsed > motherboard.memorySlots) {
      issues.push({
        id: 'ram-slots-exceeded',
        severity: 'ERROR',
        category: 'ram',
        messageKey: 'compatibility.issues.ramSlotsExceeded',
        params: {
          used: ramSlotsUsed,
          available: motherboard.memorySlots,
          moboName: motherboard.name,
        },
      });
    }

    const totalRamGb = ram.reduce((sum, kit) => sum + kit.totalCapacityGb, 0);
    if (totalRamGb > motherboard.maxMemoryGb) {
      issues.push({
        id: 'ram-capacity-exceeded',
        severity: 'ERROR',
        category: 'ram',
        messageKey: 'compatibility.issues.ramCapacityExceeded',
        params: {
          totalGb: totalRamGb,
          maxGb: motherboard.maxMemoryGb,
        },
      });
    }
  }

  if (ram.length > 0 && cpu) {
    const cpuUnsupported = ram.find((kit) => !cpu.supportedMemory.includes(kit.memoryType));
    if (cpuUnsupported && (!motherboard || motherboard.memoryType === cpuUnsupported.memoryType)) {
      issues.push({
        id: 'cpu-ram-type-mismatch',
        severity: 'ERROR',
        category: 'ram',
        messageKey: 'compatibility.issues.cpuRamMismatch',
        params: {
          cpuName: cpu.name,
          ramType: cpuUnsupported.memoryType,
          supported: cpu.supportedMemory.join('/'),
        },
      });
    }
  }

  // 4. Storage <-> Motherboard M.2 / SATA Slot Checks (never deletes drives)
  const m2SlotsUsed = storage.filter((d) => d.interfaceType === 'M.2 NVMe').length;
  const sataPortsUsed = storage.filter((d) => d.interfaceType !== 'M.2 NVMe').length;
  const m2SlotsAvailable = motherboard?.m2Slots ?? 3;
  const sataPortsAvailable = motherboard?.sataPorts ?? 4;

  if (motherboard) {
    if (m2SlotsUsed > motherboard.m2Slots) {
      issues.push({
        id: 'm2-slots-exceeded',
        severity: 'ERROR',
        category: 'storage',
        messageKey: 'compatibility.issues.m2SlotsExceeded',
        params: {
          used: m2SlotsUsed,
          available: motherboard.m2Slots,
          moboName: motherboard.name,
        },
      });
    }
    if (sataPortsUsed > motherboard.sataPorts) {
      issues.push({
        id: 'sata-ports-exceeded',
        severity: 'ERROR',
        category: 'storage',
        messageKey: 'compatibility.issues.sataPortsExceeded',
        params: {
          used: sataPortsUsed,
          available: motherboard.sataPorts,
          moboName: motherboard.name,
        },
      });
    }
  }

  // 5. GPU <-> Case Length Clearance
  if (gpu && pcCase) {
    const clearanceMm = pcCase.maxGpuLengthMm - gpu.lengthMm;
    if (clearanceMm < 0) {
      issues.push({
        id: 'gpu-length-exceeded',
        severity: 'ERROR',
        category: 'gpu',
        messageKey: 'compatibility.issues.gpuTooLong',
        params: {
          gpuName: gpu.name,
          gpuLength: gpu.lengthMm,
          caseName: pcCase.name,
          maxLength: pcCase.maxGpuLengthMm,
        },
      });
    } else if (clearanceMm <= 20) {
      issues.push({
        id: 'gpu-clearance-tight',
        severity: 'WARNING',
        category: 'case',
        messageKey: 'compatibility.issues.gpuTightClearance',
        params: {
          gpuLength: gpu.lengthMm,
          maxLength: pcCase.maxGpuLengthMm,
          margin: clearanceMm,
        },
      });
    }
  }

  // 6. Motherboard <-> Case Form Factor
  if (motherboard && pcCase) {
    if (!pcCase.supportedFormFactors.includes(motherboard.formFactor)) {
      issues.push({
        id: 'form-factor-mismatch',
        severity: 'ERROR',
        category: 'case',
        messageKey: 'compatibility.issues.formFactorMismatch',
        params: {
          moboFormFactor: motherboard.formFactor,
          caseName: pcCase.name,
          supported: pcCase.supportedFormFactors.join(', '),
        },
      });
    }
  }

  // 7. CPU Cooler <-> CPU Socket, Thermal Capacity & Case Clearance
  if (cpuCooler && cpu) {
    const socketSupported = cpuCooler.supportedSockets.some(
      (s) => s.toUpperCase() === cpu.socket.toUpperCase()
    );
    if (!socketSupported) {
      issues.push({
        id: 'cooler-socket-mismatch',
        severity: 'ERROR',
        category: 'cpuCooler',
        messageKey: 'compatibility.issues.coolerSocketMismatch',
        params: {
          coolerName: cpuCooler.name,
          cpuSocket: cpu.socket,
        },
      });
    }

    if (cpuCooler.maxTdpRatingWatts < cpu.tdpWatts) {
      issues.push({
        id: 'cooler-tdp-warning',
        severity: 'WARNING',
        category: 'cpuCooler',
        messageKey: 'compatibility.issues.coolerTdpLow',
        params: {
          coolerName: cpuCooler.name,
          coolerMax: cpuCooler.maxTdpRatingWatts,
          cpuTdp: cpu.tdpWatts,
        },
      });
    }
  }

  if (cpuCooler && pcCase) {
    if (cpuCooler.coolerType === 'Air') {
      const margin = pcCase.maxCoolerHeightMm - cpuCooler.heightMm;
      if (margin < 0) {
        issues.push({
          id: 'cooler-height-exceeded',
          severity: 'ERROR',
          category: 'cpuCooler',
          messageKey: 'compatibility.issues.coolerTooTall',
          params: {
            coolerHeight: cpuCooler.heightMm,
            maxHeight: pcCase.maxCoolerHeightMm,
          },
        });
      } else if (margin <= 10) {
        issues.push({
          id: 'cooler-height-tight',
          severity: 'WARNING',
          category: 'cpuCooler',
          messageKey: 'compatibility.issues.coolerHeightTight',
          params: {
            coolerHeight: cpuCooler.heightMm,
            maxHeight: pcCase.maxCoolerHeightMm,
            margin,
          },
        });
      }
    } else if (cpuCooler.coolerType === 'AIO') {
      if (cpuCooler.radiatorSizeMm > pcCase.maxRadiatorSizeMm) {
        issues.push({
          id: 'radiator-size-exceeded',
          severity: 'ERROR',
          category: 'cpuCooler',
          messageKey: 'compatibility.issues.radiatorTooLarge',
          params: {
            radiatorSize: cpuCooler.radiatorSizeMm,
            maxRadiator: pcCase.maxRadiatorSizeMm,
            caseName: pcCase.name,
          },
        });
      }
    }
  }

  // 8. PSU <-> Wattage (Estimated TDP + 20% safety rule & <15% headroom warning) & Case PSU length
  if (psu && totalEstimatedWatts > 0) {
    if (psu.wattage < recommendedPsuWatts) {
      issues.push({
        id: 'psu-wattage-insufficient',
        severity: 'ERROR',
        category: 'psu',
        messageKey: 'compatibility.issues.psuInsufficient',
        params: {
          psuWattage: psu.wattage,
          estimatedWatts: totalEstimatedWatts,
          requiredWatts: recommendedPsuWatts,
        },
      });
    } else if (headroomPercent < 15) {
      issues.push({
        id: 'psu-headroom-tight',
        severity: 'WARNING',
        category: 'psu',
        messageKey: 'compatibility.issues.psuTightHeadroom',
        params: {
          headroom: headroomPercent,
          estimatedWatts: totalEstimatedWatts,
          psuWattage: psu.wattage,
        },
      });
    }
  }

  if (psu && pcCase && psu.lengthMm > pcCase.maxPsuLengthMm) {
    issues.push({
      id: 'psu-length-exceeded',
      severity: 'ERROR',
      category: 'psu',
      messageKey: 'compatibility.issues.psuTooLong',
      params: {
        psuLength: psu.lengthMm,
        maxLength: pcCase.maxPsuLengthMm,
      },
    });
  }

  const errors = issues.filter((i) => i.severity === 'ERROR');
  const warnings = issues.filter((i) => i.severity === 'WARNING');

  const severity: CompatibilitySeverity =
    errors.length > 0 ? 'ERROR' : warnings.length > 0 ? 'WARNING' : 'OK';

  const selectedPartsCount =
    (cpu ? 1 : 0) +
    (cpuCooler ? 1 : 0) +
    (motherboard ? 1 : 0) +
    (gpu ? 1 : 0) +
    (psu ? 1 : 0) +
    (pcCase ? 1 : 0) +
    ram.length +
    storage.length;

  const filledCategoriesCount =
    (cpu ? 1 : 0) +
    (cpuCooler ? 1 : 0) +
    (motherboard ? 1 : 0) +
    (gpu ? 1 : 0) +
    (ram.length > 0 ? 1 : 0) +
    (storage.length > 0 ? 1 : 0) +
    (psu ? 1 : 0) +
    (pcCase ? 1 : 0);

  return {
    severity,
    isEmpty: selectedPartsCount === 0,
    filledCategoriesCount,
    issues,
    errors,
    warnings,
    wattage: {
      cpu: cpuW,
      cpuCooler: coolerW,
      motherboard: moboW,
      gpu: gpuW,
      ram: ramW,
      storage: storageW,
      totalEstimatedWatts,
      recommendedPsuWatts,
      psuWattage,
      loadRatio,
      headroomPercent,
    },
    ramSlotsUsed,
    ramSlotsAvailable,
    m2SlotsUsed,
    m2SlotsAvailable,
    sataPortsUsed,
    sataPortsAvailable,
    selectedPartsCount,
  };
}

