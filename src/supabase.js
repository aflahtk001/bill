import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabase = url && key?.startsWith('sb_publishable_') ? createClient(url, key) : null;

export async function listBills(userId) {
  const bills = [];
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase.from('trip_b_bills').select('*')
      .eq('user_id', userId).order('issued_at', { ascending: false }).order('id')
      .range(offset, offset + pageSize - 1);
    if (error) throw error;
    bills.push(...data);
    if (data.length < pageSize) return bills;
  }
}

export function errorMessage(error) {
  if (['PGRST205', '42P01'].includes(error.code)) {
    return 'The billing table is missing. Apply the Supabase migration, then retry.';
  }
  return error.message || 'Something went wrong. Please try again.';
}
