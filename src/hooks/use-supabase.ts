import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'

export function useQueryClientContext() {
  return useQueryClient()
}

export function createSupabaseQuery(
  table: string,
  options?: {
    select?: string
    where?: Record<string, unknown>
    orderBy?: { column: string; ascending?: boolean }
  }
) {
  return useQuery({
    queryKey: [table, options],
    queryFn: async () => {
      const supabase = createClient()
      let query = supabase.from(table).select(options?.select || '*')

      if (options?.where) {
        Object.entries(options.where).forEach(([key, value]) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          query = (query as any).eq(key, value)
        })
      }

      if (options?.orderBy) {
        query = query.order(options.orderBy.column, {
          ascending: options.orderBy.ascending ?? true,
        })
      }

      const { data, error } = await query
      if (error) throw error
      return data
    },
  })
}

export function createSupabaseMutation(
  table: string,
  action: 'insert' | 'update' | 'delete',
  options?: {
    invalidateKeys?: string[][]
  }
) {
  const queryClient = useQueryClient()

  return useMutation({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mutationFn: async (payload: any) => {
      const supabase = createClient()

      if (action === 'insert') {
        const { data, error } = await (supabase as any).from(table).insert(payload).select().single()
        if (error) throw error
        return data
      }

      if (action === 'update') {
        const { id, ...updates } = payload
        const { data, error } = await (supabase as any).from(table).update(updates).eq('id', id).select().single()
        if (error) throw error
        return data
      }

      if (action === 'delete') {
        const { id } = payload
        const { error } = await (supabase as any).from(table).delete().eq('id', id)
        if (error) throw error
        return { id }
      }

      throw new Error(`Unknown action: ${action}`)
    },
    onSuccess: () => {
      if (options?.invalidateKeys) {
        options.invalidateKeys.forEach((key) => {
          queryClient.invalidateQueries({ queryKey: key })
        })
      }
      queryClient.invalidateQueries({ queryKey: [table] })
    },
  })
}
