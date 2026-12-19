import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { axios } from '../config'

export type Params = Record<string, string | number | undefined>

interface Options {
  enabled?: boolean;
  keepPrevious?: boolean;  // show the previous data while the parameters change, e.g. when paging
  refetchInterval?: number;  // ms
}

/** GET from the API; undefined parameters are left out */
export function useApi<T>(resource: string, params: Params = {}, options: Options = {}) {
  const cleanParams = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined))
  return useQuery<T>({
    queryKey: [resource, cleanParams],
    queryFn: async ({ signal }) => (await axios.get<T>(resource, { params: cleanParams, signal })).data,
    enabled: options.enabled,
    placeholderData: options.keepPrevious ? keepPreviousData : undefined,
    refetchInterval: options.refetchInterval,
  })
}
