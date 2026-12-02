import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

import { evaluateRigCompatibility } from '@/domain/compatibilityEngine';
import type {
  HardwareCategory,
  HardwareComponent,
  PartMetadataSnapshot,
  RigBuildSlots,
  SavedRigRecord,
} from '@/domain/hardware';
import { savedRigsStorage } from '@/services/storage';

export const SAVED_RIGS_SCHEMA_VERSION = 2;

const LEGACY_STARTER_RIG_IDS = new Set(['rig-apex-4k', 'rig-compact-lan']);

const mmkvZustandStorage: StateStorage = {
  getItem: (name: string) => savedRigsStorage.getString(name) ?? null,
  setItem: (name: string, value: string) => {
    savedRigsStorage.set(name, value);
  },
  removeItem: (name: string) => {
    savedRigsStorage.delete(name);
  },
};

export const EMPTY_BUILD_SLOTS: RigBuildSlots = {
  cpu: null,
  cpuCooler: null,
  motherboard: null,
  gpu: null,
  ram: [],
  storage: [],
  psu: null,
  pcCase: null,
};

export function createEmptyBuildSlots(): RigBuildSlots {
  return {
    cpu: null,
    cpuCooler: null,
    motherboard: null,
    gpu: null,
    ram: [],
    storage: [],
    psu: null,
    pcCase: null,
  };
}

export function buildPartMetadataSnapshot(slots: RigBuildSlots): PartMetadataSnapshot[] {
  const parts: HardwareComponent[] = [];
  if (slots.cpu) parts.push(slots.cpu);
  if (slots.cpuCooler) parts.push(slots.cpuCooler);
  if (slots.motherboard) parts.push(slots.motherboard);
  if (slots.gpu) parts.push(slots.gpu);
  parts.push(...slots.ram);
  parts.push(...slots.storage);
  if (slots.psu) parts.push(slots.psu);
  if (slots.pcCase) parts.push(slots.pcCase);

  return parts.map((part) => ({
    id: part.id,
    category: part.category,
    name: part.name,
    brand: part.brand,
    tdpWatts: part.tdpWatts,
    priceUsd: part.priceUsd,
    imageUrl: part.imageUrl,
    summarySpec: part.summarySpec,
  }));
}

export function computeBuildTotalPrice(slots: RigBuildSlots): number {
  const total = buildPartMetadataSnapshot(slots).reduce(
    (sum, part) => sum + (Number.isFinite(part.priceUsd) && part.priceUsd > 0 ? part.priceUsd : 0),
    0
  );
  return Number(total.toFixed(2));
}

export interface PersistedRigState {
  schemaVersion: number;
  activeBuild: RigBuildSlots;
  savedRigs: SavedRigRecord[];
  compareCategory: HardwareCategory;
  compareItems: HardwareComponent[];
}

export interface RigStoreState extends PersistedRigState {
  pickerTargetCategory: HardwareCategory | null;
  setPickerTargetCategory: (category: HardwareCategory | null) => void;

  addComponentToBuild: (component: HardwareComponent) => void;
  removeSingleSlot: (slot: 'cpu' | 'cpuCooler' | 'motherboard' | 'gpu' | 'psu' | 'pcCase') => void;
  removeRamAtIndex: (index: number) => void;
  removeStorageAtIndex: (index: number) => void;
  resetActiveBuild: () => void;

  saveCurrentBuild: (name: string) => SavedRigRecord;
  loadSavedRig: (rigId: string) => SavedRigRecord | null;
  deleteSavedRig: (rigId: string) => void;

  setCompareCategory: (category: HardwareCategory) => void;
  addToCompare: (
    component: HardwareComponent
  ) => 'added' | 'already_present' | 'replaced_category' | 'max_reached';
  toggleCompareItem: (
    component: HardwareComponent
  ) => 'added' | 'removed' | 'replaced_category' | 'max_reached';
  removeFromCompare: (componentId: string) => void;
  clearCompare: () => void;
}

/**
 * Versioned schema migration function to prevent crashes across app updates.
 * v2 cleans up any pre-populated v1 starter rigs/builds while preserving user-created rigs.
 */
export function migrateSavedRigs(
  persistedState: unknown,
  version: number
): PersistedRigState {
  const cleanDefaults: PersistedRigState = {
    schemaVersion: SAVED_RIGS_SCHEMA_VERSION,
    activeBuild: createEmptyBuildSlots(),
    savedRigs: [],
    compareCategory: 'gpu',
    compareItems: [],
  };

  if (!persistedState || typeof persistedState !== 'object') {
    return cleanDefaults;
  }

  const raw = persistedState as Partial<PersistedRigState> & Record<string, unknown>;

  // If migrating from v1 (which had hardcoded starter rigs/builds), clear legacy mock items
  if (version < 2) {
    const userSavedRigs = Array.isArray(raw.savedRigs)
      ? raw.savedRigs.filter(
          (rig): rig is SavedRigRecord =>
            Boolean(rig && typeof rig === 'object' && rig.id && !LEGACY_STARTER_RIG_IDS.has(String(rig.id)))
        )
      : [];
    return {
      ...cleanDefaults,
      savedRigs: userSavedRigs,
    };
  }

  const rawSlots = (raw.activeBuild ?? {}) as Partial<RigBuildSlots>;
  const normalizedActiveBuild: RigBuildSlots = {
    cpu: rawSlots.cpu ?? null,
    cpuCooler: rawSlots.cpuCooler ?? null,
    motherboard: rawSlots.motherboard ?? null,
    gpu: rawSlots.gpu ?? null,
    ram: Array.isArray(rawSlots.ram) ? rawSlots.ram : [],
    storage: Array.isArray(rawSlots.storage) ? rawSlots.storage : [],
    psu: rawSlots.psu ?? null,
    pcCase: rawSlots.pcCase ?? null,
  };

  const normalizedSavedRigs: SavedRigRecord[] = Array.isArray(raw.savedRigs)
    ? raw.savedRigs
        .filter((rig): rig is SavedRigRecord => Boolean(rig && typeof rig === 'object' && rig.id))
        .map((rig) => {
          const slots: RigBuildSlots = {
            cpu: rig.slots?.cpu ?? null,
            cpuCooler: rig.slots?.cpuCooler ?? null,
            motherboard: rig.slots?.motherboard ?? null,
            gpu: rig.slots?.gpu ?? null,
            ram: Array.isArray(rig.slots?.ram) ? rig.slots.ram : [],
            storage: Array.isArray(rig.slots?.storage) ? rig.slots.storage : [],
            psu: rig.slots?.psu ?? null,
            pcCase: rig.slots?.pcCase ?? null,
          };
          const report = evaluateRigCompatibility(slots);
          return {
            id: String(rig.id),
            name: typeof rig.name === 'string' && rig.name.trim() ? rig.name : 'Saved Rig',
            createdAt: typeof rig.createdAt === 'string' ? rig.createdAt : new Date().toISOString(),
            updatedAt: typeof rig.updatedAt === 'string' ? rig.updatedAt : new Date().toISOString(),
            estimatedWattage: report.wattage.totalEstimatedWatts,
            totalPriceUsd: computeBuildTotalPrice(slots),
            compatibilitySeverity: report.severity,
            slots,
            partMetadataSnapshot:
              Array.isArray(rig.partMetadataSnapshot) && rig.partMetadataSnapshot.length > 0
                ? rig.partMetadataSnapshot
                : buildPartMetadataSnapshot(slots),
          };
        })
    : [];

  const compareCategory: HardwareCategory =
    typeof raw.compareCategory === 'string'
      ? (raw.compareCategory as HardwareCategory)
      : 'gpu';

  const compareItems: HardwareComponent[] = Array.isArray(raw.compareItems)
    ? raw.compareItems.filter((item) => item && item.category === compareCategory).slice(0, 3)
    : [];

  return {
    schemaVersion: SAVED_RIGS_SCHEMA_VERSION,
    activeBuild: normalizedActiveBuild,
    savedRigs: normalizedSavedRigs,
    compareCategory,
    compareItems,
  };
}

export const useRigStore = create<RigStoreState>()(
  persist(
    (set, get) => ({
      schemaVersion: SAVED_RIGS_SCHEMA_VERSION,
      // Always start completely clean so the user builds their own rig from scratch
      activeBuild: createEmptyBuildSlots(),
      savedRigs: [],
      compareCategory: 'gpu',
      compareItems: [],
      pickerTargetCategory: null,

      setPickerTargetCategory: (category) => set({ pickerTargetCategory: category }),

      addComponentToBuild: (component) =>
        set((state) => {
          const next = { ...state.activeBuild };
          switch (component.category) {
            case 'cpu':
              next.cpu = component;
              break;
            case 'cpuCooler':
              next.cpuCooler = component;
              break;
            case 'motherboard':
              next.motherboard = component;
              break;
            case 'gpu':
              next.gpu = component;
              break;
            case 'psu':
              next.psu = component;
              break;
            case 'case':
              next.pcCase = component;
              break;
            case 'ram':
              next.ram = [...next.ram, component];
              break;
            case 'storage':
              next.storage = [...next.storage, component];
              break;
          }
          return { activeBuild: next, pickerTargetCategory: null };
        }),

      removeSingleSlot: (slot) =>
        set((state) => ({
          activeBuild: {
            ...state.activeBuild,
            [slot]: null,
          },
        })),

      removeRamAtIndex: (index) =>
        set((state) => ({
          activeBuild: {
            ...state.activeBuild,
            ram: state.activeBuild.ram.filter((_, idx) => idx !== index),
          },
        })),

      removeStorageAtIndex: (index) =>
        set((state) => ({
          activeBuild: {
            ...state.activeBuild,
            storage: state.activeBuild.storage.filter((_, idx) => idx !== index),
          },
        })),

      resetActiveBuild: () => set({ activeBuild: createEmptyBuildSlots() }),

      saveCurrentBuild: (name) => {
        const slots = get().activeBuild;
        const report = evaluateRigCompatibility(slots);
        const now = new Date().toISOString();
        const record: SavedRigRecord = {
          id: `rig-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: name.trim() || 'Custom Rig',
          createdAt: now,
          updatedAt: now,
          estimatedWattage: report.wattage.totalEstimatedWatts,
          totalPriceUsd: computeBuildTotalPrice(slots),
          compatibilitySeverity: report.severity,
          slots: {
            ...slots,
            ram: [...slots.ram],
            storage: [...slots.storage],
          },
          partMetadataSnapshot: buildPartMetadataSnapshot(slots),
        };

        set((state) => ({
          savedRigs: [record, ...state.savedRigs],
        }));

        return record;
      },

      loadSavedRig: (rigId) => {
        const target = get().savedRigs.find((r) => r.id === rigId) ?? null;
        if (!target) return null;
        set({
          activeBuild: {
            ...target.slots,
            ram: [...target.slots.ram],
            storage: [...target.slots.storage],
          },
        });
        return target;
      },

      deleteSavedRig: (rigId) =>
        set((state) => ({
          savedRigs: state.savedRigs.filter((r) => r.id !== rigId),
        })),

      setCompareCategory: (category) =>
        set((state) => {
          if (state.compareCategory === category) return state;
          const matching = state.compareItems.filter((item) => item.category === category);
          return {
            compareCategory: category,
            compareItems: matching,
          };
        }),

      addToCompare: (component) => {
        const state = get();
        if (state.compareCategory !== component.category) {
          set({
            compareCategory: component.category,
            compareItems: [component],
          });
          return 'replaced_category';
        }
        if (state.compareItems.some((item) => item.id === component.id)) {
          return 'already_present';
        }
        if (state.compareItems.length >= 3) {
          return 'max_reached';
        }
        set({
          compareItems: [...state.compareItems, component],
        });
        return 'added';
      },

      toggleCompareItem: (component) => {
        const state = get();
        if (state.compareItems.some((item) => item.id === component.id)) {
          set({
            compareItems: state.compareItems.filter((item) => item.id !== component.id),
          });
          return 'removed';
        }
        if (state.compareCategory !== component.category) {
          set({
            compareCategory: component.category,
            compareItems: [component],
          });
          return 'replaced_category';
        }
        if (state.compareItems.length >= 3) {
          return 'max_reached';
        }
        set({
          compareItems: [...state.compareItems, component],
        });
        return 'added';
      },

      removeFromCompare: (componentId) =>
        set((state) => ({
          compareItems: state.compareItems.filter((item) => item.id !== componentId),
        })),

      clearCompare: () => set({ compareItems: [] }),
    }),
    {
      name: 'rigforge-saved-rigs-v1',
      version: SAVED_RIGS_SCHEMA_VERSION,
      storage: createJSONStorage(() => mmkvZustandStorage),
      migrate: migrateSavedRigs,
      partialize: (state): PersistedRigState => ({
        schemaVersion: SAVED_RIGS_SCHEMA_VERSION,
        activeBuild: state.activeBuild,
        savedRigs: state.savedRigs,
        compareCategory: state.compareCategory,
        compareItems: state.compareItems,
      }),
    }
  )
);
