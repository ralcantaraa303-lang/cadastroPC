import { useEffect, useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import type { HardwareCategory } from '@/domain/hardware';
import {
  fetchHardwareById,
  fetchHardwareCatalogPage,
  HardwareApiError,
  type CatalogSortOrder,
} from './hardwareApi';

export function useDebouncedValue<T>(value: T, delayMs = 350): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const handle = setTimeout(() => {
      setDebounced(value);
    }, delayMs);
    return () => clearTimeout(handle);
  }, [value, delayMs]);

  return debounced;
}

interface UseHardwareCatalogOptions {
  category: HardwareCategory | 'all';
  searchQuery: string;
  sort?: CatalogSortOrder;
  onlyWithPrice?: boolean;
  pageSize?: number;
  enabled?: boolean;
}

export function useHardwareCatalog({
  category,
  searchQuery,
  sort = 'relevance',
  onlyWithPrice = false,
  pageSize = 20,
  enabled = true,
}: UseHardwareCatalogOptions) {
  const debouncedQuery = useDebouncedValue(searchQuery, 350);

  return useInfiniteQuery({
    queryKey: [
      'hardware-catalog',
      category,
      debouncedQuery,
      sort,
      onlyWithPrice,
      pageSize,
    ] as const,
    enabled,
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      fetchHardwareCatalogPage({
        page: pageParam,
        pageSize,
        category,
        query: debouncedQuery,
        sort,
        onlyWithPrice,
        signal,
      }),
    getNextPageParam: (lastPage) => lastPage.nextPage,
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 30,
    retry: (failureCount, error) => {
      if (error instanceof HardwareApiError && error.isRateLimited) {
        return false;
      }
      return failureCount < 1;
    },
  });
}

export function useHardwareDetail(id: string | undefined) {
  return useQuery({
    queryKey: ['hardware-detail', id] as const,
    enabled: Boolean(id),
    queryFn: ({ signal }) => fetchHardwareById(id ?? '', signal),
    staleTime: 1000 * 60 * 10,
    retry: (failureCount, error) => {
      if (error instanceof HardwareApiError && error.isRateLimited) {
        return false;
      }
      return failureCount < 1;
    },
  });
}
