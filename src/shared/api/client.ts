import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';
const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
function validConfig() {
  if (!url || !key || !/^sb_publishable_[a-z0-9_-]{10,}$/i.test(key)) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'https:' &&
      /^[a-z0-9-]+\.supabase\.co$/i.test(parsed.hostname) &&
      !parsed.username &&
      !parsed.password &&
      !parsed.port &&
      parsed.pathname === '/' &&
      !parsed.search &&
      !parsed.hash
    );
  } catch {
    return false;
  }
}
export const db = validConfig()
  ? createClient<Database>(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;
export function requiredDb() {
  if (!db) throw new Error('工作台尚未完成初始化');
  return db;
}
export function unwrap<T>({ data, error }: { data: T; error: unknown }) {
  if (error) throw error;
  return data;
}
export function requireRow<T>(
  response: { data: T | null; error: unknown },
  message = '没有收到完整记录，请刷新后核对。',
): T {
  const data = unwrap(response);
  if (data == null) throw new Error(message);
  return data;
}
