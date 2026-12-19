import { createClient } from '@supabase/supabase-js'

/**
 * Dự án Supabase "eika" trong tài khoản Danyjane.
 * Khóa publishable được phép để công khai trong mã web: dữ liệu được bảo vệ bằng đăng nhập + RLS
 * (mỗi tài khoản chỉ đọc/ghi được hàng của chính mình).
 */
const URL = import.meta.env.VITE_SUPABASE_URL ?? 'https://dtiwmskjuxzyxirbwnxg.supabase.co'
const KEY = import.meta.env.VITE_SUPABASE_KEY ?? 'sb_publishable_JUtizryPcc9MoYr1-B2S9g_9bCrUgfu'

export const supabase = createClient(URL, KEY, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'eika-auth' },
})
