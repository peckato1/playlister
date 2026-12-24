import Axios from 'axios'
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

/** Whether the request took too long: the server interrupted its queries (503), or the client stopped waiting */
export function isTooLong(error: unknown) {
  return Axios.isAxiosError(error)
    && (error.response?.status === 503 || error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT')
}

/** Whether what was asked for does not exist, or could not: 422 is of an id which is not a number */
export function isNotFound(error: unknown) {
  return Axios.isAxiosError(error) && (error.response?.status === 404 || error.response?.status === 422)
}

/**
 * Whether to try a failed request again, up to three times: not when it took too long, it would take as long again and
 * load the server, nor when the server refused it, e.g. 404
 */
export function shouldRetry(failureCount: number, error: unknown) {
  if (failureCount >= 3 || isTooLong(error)) return false
  return !(Axios.isAxiosError(error) && error.response && error.response.status < 500)
}

/** The error of a query which has nothing to show; a failed refetch keeps the data shown */
export function loadError(query: { data: unknown, error: unknown }) {
  return query.data === undefined ? query.error : null
}
