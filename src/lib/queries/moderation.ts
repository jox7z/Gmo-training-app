import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  blockUser,
  listBlockedUsers,
  reportContent,
  unblockUser,
  type ModerationTarget,
  type ReportReason,
} from '@/lib/repos/moderation';
import { isSupabaseConfigured } from '@/lib/supabase';

const blockedUsersKey = ['blockedUsers'] as const;

export function useBlockedUsers() {
  return useQuery({
    queryKey: blockedUsersKey,
    queryFn: listBlockedUsers,
    enabled: isSupabaseConfigured,
  });
}

export function useReport() {
  return useMutation({
    mutationFn: ({ target, reason }: { target: ModerationTarget; reason: ReportReason }) =>
      reportContent(target, reason),
  });
}

/** Un bloqueo cambia feed, comentarios, búsqueda y seguidores: se refresca todo. */
export function useBlockUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: blockUser,
    onSuccess: () => {
      void queryClient.invalidateQueries();
    },
  });
}

export function useUnblockUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: unblockUser,
    onSuccess: () => {
      void queryClient.invalidateQueries();
    },
  });
}
