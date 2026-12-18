import { supabase } from '@/lib/supabase';

export type ReportReason =
  | 'sexual_content'
  | 'harassment'
  | 'violence'
  | 'spam'
  | 'impersonation'
  | 'other';

/** Los motivos son el CHECK de `reports.reason` en la base. */
export const REPORT_REASONS: readonly { id: ReportReason; label: string }[] = [
  { id: 'sexual_content', label: 'Desnudez o contenido sexual' },
  { id: 'harassment', label: 'Acoso u odio' },
  { id: 'violence', label: 'Violencia o peligro' },
  { id: 'spam', label: 'Spam o engaño' },
  { id: 'impersonation', label: 'Se hace pasar por otra persona' },
  { id: 'other', label: 'Otro motivo' },
];

export interface ModerationTarget {
  type: 'post' | 'comment' | 'user';
  id: string;
  /** Autor del contenido: a quien se bloquea. */
  userId: string;
  username?: string;
  /** Nombre de lo denunciado cuando no coincide con `type` (evento, comunidad). */
  subject?: string;
  /** Referencia para quien revisa; la base solo guarda post, comentario o usuario. */
  details?: string;
}

export interface BlockedUser {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
}

export async function reportContent(target: ModerationTarget, reason: ReportReason): Promise<void> {
  const { error } = await supabase.rpc('report_content', {
    p_target_type: target.type,
    p_target_id: target.id,
    p_reason: reason,
    p_details: target.details ?? null,
  });
  if (error) throw error;
}

export async function blockUser(userId: string): Promise<void> {
  const { error } = await supabase.rpc('block_user', { p_target_id: userId });
  if (error) throw error;
}

export async function unblockUser(userId: string): Promise<void> {
  const { error } = await supabase.rpc('unblock_user', { p_target_id: userId });
  if (error) throw error;
}

export async function listBlockedUsers(): Promise<BlockedUser[]> {
  const { data, error } = await supabase.rpc('list_blocked_users');
  if (error) throw error;
  return ((data ?? []) as {
    id: string;
    username: string;
    display_name: string;
    avatar_url: string | null;
  }[]).map((row) => ({
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    avatarUrl: row.avatar_url ?? undefined,
  }));
}
