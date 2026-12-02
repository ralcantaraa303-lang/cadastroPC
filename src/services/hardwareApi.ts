import {
  ALL_HARDWARE_CATEGORIES,
  type HardwareCategory,
  type HardwareComponent,
} from '@/domain/hardware';
import {
  sanitizeHardwareData,
  sanitizeHardwareItem,
  type RawHardwarePayload,
} from '@/domain/sanitizeHardwareData';
import {
  extractCategoryFromId,
  fetchOpenCategoryDataset,
} from './openHardwareAdapter';

export type CatalogSortOrder = 'relevance' | 'price_asc' | 'price_desc' | 'name_asc';

export interface FetchHardwarePageParams {
  page: number;
  pageSize?: number;
  category?: HardwareCategory | 'all';
  query?: string;
  sort?: CatalogSortOrder;
  onlyWithPrice?: boolean;
  signal?: AbortSignal;
}

export interface HardwarePageResponse {
  items: HardwareComponent[];
  page: number;
  nextPage: number | null;
  totalCount: number;
  source: 'custom_api' | 'online_dataset';
}

export class HardwareApiError extends Error {
  public readonly status: number;
  public readonly isRateLimited: boolean;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'HardwareApiError';
    this.status = status;
    this.isRateLimited = status === 429;
  }
}

const API_BASE_URL = (process.env.EXPO_PUBLIC_HARDWARE_API_URL ?? '').trim();

// Session memory cache per category + in-flight deduplication
const categoryCache = new Map<HardwareCategory, HardwareComponent[]>();
const inFlightCategoryFetches = new Map<HardwareCategory, Promise<HardwareComponent[]>>();

// Search index cache (lowercase searchable text per item id)
const searchableIndex = new Map<string, string>();

function buildSearchText(item: HardwareComponent): string {
  const cached = searchableIndex.get(item.id);
  if (cached !== undefined) return cached;

  const text = [
    item.name,
    item.brand,
    item.seriesBadge,
    item.summarySpec,
    item.category,
    item.tdpWatts > 0 ? `${item.tdpWatts}w` : '',
    'socket' in item ? item.socket : '',
    'memoryType' in item ? item.memoryType : '',
    'chipset' in item ? item.chipset : '',
    'wattage' in item ? `${item.wattage}w` : '',
    'architecture' in item ? item.architecture : '',
    'vramGb' in item ? `${item.vramGb}gb` : '',
    'efficiencyRating' in item ? item.efficiencyRating : '',
  ]
    .join(' ')
    .toLowerCase();

  searchableIndex.set(item.id, text);
  return text;
}

async function loadOnlineCategory(
  category: HardwareCategory,
  signal?: AbortSignal
): Promise<HardwareComponent[]> {
  if (signal?.aborted) {
    throw new DOMException('Request aborted', 'AbortError');
  }

  const cached = categoryCache.get(category);
  if (cached) return cached;

  let pending = inFlightCategoryFetches.get(category);
  if (!pending) {
    pending = fetchOpenCategoryDataset(category)
      .then((items) => {
        categoryCache.set(category, items);
        inFlightCategoryFetches.delete(category);
        return items;
      })
      .catch((err) => {
        inFlightCategoryFetches.delete(category);
        throw err;
      });
    inFlightCategoryFetches.set(category, pending);
  }

  // Respect per-caller AbortSignal even when joining an in-flight shared request
  if (!signal) {
    return pending;
  }

  return new Promise<HardwareComponent[]>((resolve, reject) => {
    const onAbort = () => {
      reject(new DOMException('Request aborted', 'AbortError'));
    };
    if (signal.aborted) {
      onAbort();
      return;
    }
    signal.addEventListener('abort', onAbort, { once: true });
    pending!
      .then((res) => {
        signal.removeEventListener('abort', onAbort);
        resolve(res);
      })
      .catch((err) => {
        signal.removeEventListener('abort', onAbort);
        reject(err);
      });
  });
}

/**
 * Interleaves items across categories when viewing "All" without a search query,
 * so the user immediately sees CPUs, GPUs, Motherboards, RAM, Storage, PSUs, Coolers, and Cases
 * instead of 1,400 CPUs before seeing the first GPU.
 */
function interleaveCategories(buckets: HardwareComponent[][]): HardwareComponent[] {
  const result: HardwareComponent[] = [];
  const maxLen = buckets.reduce((max, b) => Math.max(max, b.length), 0);
  for (let i = 0; i < maxLen; i += 1) {
    for (let c = 0; c < buckets.length; c += 1) {
      const item = buckets[c][i];
      if (item) result.push(item);
    }
  }
  return result;
}

function filterAndSortItems(
  items: HardwareComponent[],
  query: string,
  sort: CatalogSortOrder,
  onlyWithPrice: boolean
): HardwareComponent[] {
  const normalizedQuery = query.trim().toLowerCase();
  const tokens = normalizedQuery ? normalizedQuery.split(/\s+/).filter(Boolean) : [];

  let filtered = items.filter((item) => {
    if (onlyWithPrice && item.priceUsd <= 0) return false;
    if (tokens.length === 0) return true;
    const searchable = buildSearchText(item);
    return tokens.every((token) => searchable.includes(token));
  });

  if (sort === 'price_asc') {
    // Place valid prices first, items without price at the end
    filtered = [...filtered].sort((a, b) => {
      if (a.priceUsd <= 0 && b.priceUsd <= 0) return 0;
      if (a.priceUsd <= 0) return 1;
      if (b.priceUsd <= 0) return -1;
      return a.priceUsd - b.priceUsd;
    });
  } else if (sort === 'price_desc') {
    filtered = [...filtered].sort((a, b) => b.priceUsd - a.priceUsd);
  } else if (sort === 'name_asc') {
    filtered = [...filtered].sort((a, b) => a.name.localeCompare(b.name));
  } else if (tokens.length > 0) {
    // Relevance boost: exact name starts/contains + priced items rank higher
    filtered = [...filtered].sort((a, b) => {
      const aName = a.name.toLowerCase();
      const bName = b.name.toLowerCase();
      const aExact = aName.includes(normalizedQuery) ? 2 : 0;
      const bExact = bName.includes(normalizedQuery) ? 2 : 0;
      const aPriced = a.priceUsd > 0 ? 1 : 0;
      const bPriced = b.priceUsd > 0 ? 1 : 0;
      return bExact + bPriced - (aExact + aPriced);
    });
  }

  return filtered;
}

/**
 * Fetches paginated hardware components 100% online.
 * Uses EXPO_PUBLIC_HARDWARE_API_URL if configured; otherwise queries the live
 * open PC hardware dataset (45,000+ real components across all 8 categories).
 */
export async function fetchHardwareCatalogPage({
  page,
  pageSize = 20,
  category = 'all',
  query = '',
  sort = 'relevance',
  onlyWithPrice = false,
  signal,
}: FetchHardwarePageParams): Promise<HardwarePageResponse> {
  if (API_BASE_URL.length > 0) {
    const url = new URL('/v1/hardware', API_BASE_URL);
    url.searchParams.set('page', String(page));
    url.searchParams.set('pageSize', String(pageSize));
    if (category !== 'all') url.searchParams.set('category', category);
    if (query.trim().length > 0) url.searchParams.set('q', query.trim());
    if (sort !== 'relevance') url.searchParams.set('sort', sort);

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });

    if (!response.ok) {
      throw new HardwareApiError(
        `Hardware API failed with status ${response.status}`,
        response.status
      );
    }

    const json = (await response.json()) as {
      items?: unknown;
      totalCount?: number;
      nextPage?: number | null;
    };

    const sanitized = sanitizeHardwareData(json.items ?? []);
    const totalCount =
      typeof json.totalCount === 'number' && Number.isFinite(json.totalCount)
        ? json.totalCount
        : sanitized.length;

    return {
      items: sanitized,
      page,
      nextPage:
        typeof json.nextPage === 'number' || json.nextPage === null
          ? json.nextPage
          : sanitized.length === pageSize
            ? page + 1
            : null,
      totalCount,
      source: 'custom_api',
    };
  }

  // Live online public PC hardware dataset (45,000+ real SKUs)
  try {
    let pool: HardwareComponent[];

    if (category === 'all') {
      const results = await Promise.all(
        ALL_HARDWARE_CATEGORIES.map((cat) => loadOnlineCategory(cat, signal))
      );
      pool = interleaveCategories(results);
    } else {
      pool = await loadOnlineCategory(category, signal);
    }

    if (signal?.aborted) {
      throw new DOMException('Request aborted', 'AbortError');
    }

    const matched = filterAndSortItems(pool, query, sort, onlyWithPrice);
    const start = (page - 1) * pageSize;
    const slice = matched.slice(start, start + pageSize);
    const nextPage = start + pageSize < matched.length ? page + 1 : null;

    return {
      items: slice,
      page,
      nextPage,
      totalCount: matched.length,
      source: 'online_dataset',
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    const status = (err as { status?: number })?.status ?? 503;
    throw new HardwareApiError(
      err instanceof Error ? err.message : 'Failed to load online hardware catalog',
      status
    );
  }
}

export async function fetchHardwareById(
  id: string,
  signal?: AbortSignal
): Promise<HardwareComponent | null> {
  if (!id) return null;

  if (API_BASE_URL.length > 0) {
    const url = new URL(`/v1/hardware/${encodeURIComponent(id)}`, API_BASE_URL);
    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });

    if (response.status === 404) return null;
    if (!response.ok) {
      throw new HardwareApiError(
        `Failed to fetch component ${id}: ${response.status}`,
        response.status
      );
    }

    const raw = (await response.json()) as RawHardwarePayload;
    return sanitizeHardwareItem(raw);
  }

  // Fast path: check cached category inferred from ID prefix (e.g. "gpu:12:...")
  const inferredCategory = extractCategoryFromId(id);
  if (inferredCategory) {
    const list = await loadOnlineCategory(inferredCategory, signal);
    return list.find((item) => item.id === id) ?? null;
  }

  // Fallback: search across all loaded online categories
  const allBuckets = await Promise.all(
    ALL_HARDWARE_CATEGORIES.map((cat) => loadOnlineCategory(cat, signal))
  );
  for (const bucket of allBuckets) {
    const found = bucket.find((item) => item.id === id);
    if (found) return found;
  }
  return null;
}

export function clearHardwareApiCache(): void {
  categoryCache.clear();
  searchableIndex.clear();
}
