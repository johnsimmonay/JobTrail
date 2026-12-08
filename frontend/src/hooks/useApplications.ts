/*
  TanStack Query hooks for applications.

  Query = reading data (GET). TanStack Query caches the result under a "query key",
  and gives us isPending / isError / data so pages don't manage that by hand.
  Mutation = changing data (POST / PATCH / DELETE). After a mutation succeeds we
  "invalidate" the cached lists, which makes them refetch fresh data.
*/
import {
  keepPreviousData,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  createApplication,
  createReminder,
  deleteApplication,
  getApplication,
  listApplications,
  updateApplication,
} from '../api/applications'
import { APPLICATION_STATUSES } from '../api/types'
import type {
  ApplicationCreate,
  ApplicationListParams,
  ApplicationStatus,
  ApplicationUpdate,
} from '../api/types'

// Keys are arrays, from general to specific. Invalidating ['applications']
// also invalidates every key that starts with it (all lists and details).
export const applicationKeys = {
  all: ['applications'] as const,
  list: (params: ApplicationListParams) => ['applications', 'list', params] as const,
  detail: (id: number) => ['applications', 'detail', id] as const,
}

export function useApplicationList(params: ApplicationListParams) {
  return useQuery({
    queryKey: applicationKeys.list(params),
    queryFn: () => listApplications(params),
    // While the next page or filter loads, keep showing the old rows instead of a blank table.
    placeholderData: keepPreviousData,
  })
}

export function useApplication(id: number) {
  return useQuery({
    queryKey: applicationKeys.detail(id),
    queryFn: () => getApplication(id),
  })
}

export function useCreateApplication() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: ApplicationCreate) => createApplication(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: applicationKeys.all }),
  })
}

export function useUpdateApplication(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: ApplicationUpdate) => updateApplication(id, data),
    onSuccess: (updated) => {
      // We already have the new version from the response, so put it straight in the cache.
      queryClient.setQueryData(applicationKeys.detail(id), updated)
      return queryClient.invalidateQueries({ queryKey: ['applications', 'list'] })
    },
  })
}

export function useDeleteApplication() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deleteApplication(id),
    // The detail query is removed by the page after it navigates away.
    // Removing it here, while the detail page is still on screen, makes
    // React Query fetch it again and get a 404 for the deleted row.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['applications', 'list'] }),
  })
}

export function useCreateReminder(id: number) {
  return useMutation({
    mutationFn: (days: number) => createReminder(id, days),
  })
}

/*
  Counts for the status tabs ("Interview 3").
  The API has no "stats" endpoint, so we ask the list endpoint with limit=1
  once per status and read `total`. useQueries runs these requests in parallel.
*/
export function useStatusCounts(q: string | undefined) {
  const statuses = [undefined, ...APPLICATION_STATUSES] as const
  return useQueries({
    queries: statuses.map((status) => ({
      queryKey: applicationKeys.list({ status, q, limit: 1, offset: 0 }),
      queryFn: () => listApplications({ status, q, limit: 1, offset: 0 }),
      placeholderData: keepPreviousData,
      select: (page: { total: number }) => page.total,
    })),
    // Turn the array of query results into { all: 12, applied: 5, ... }.
    combine: (results) => {
      const counts: Partial<Record<ApplicationStatus | 'all', number>> = {}
      results.forEach((result, index) => {
        counts[statuses[index] ?? 'all'] = result.data
      })
      return counts
    },
  })
}
