import { useState, useSyncExternalStore } from 'react'
import { Card } from './ui'
import { signIn, signOut, signUp, syncNow, syncStore } from '../lib/sync'

const STATUS: Record<string, string> = {
  off: 'Chưa bật',
  idle: 'Đã đồng bộ',
  syncing: 'Đang đồng bộ…',
  error: 'Lỗi đồng bộ',
}

const ERRORS: Record<string, string> = {
  'Invalid login credentials': 'Sai email hoặc mật khẩu.',
  'Email not confirmed': 'Email chưa được xác nhận. Mở thư xác nhận trong hộp thư rồi đăng nhập lại.',
  'User already registered': 'Email này đã có tài khoản, hãy bấm "Đăng nhập".',
}

export function SyncCard() {
  const s = useSyncExternalStore(syncStore.subscribe, syncStore.get)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function run(fn: () => Promise<void>) {
    setBusy(true)
    setMsg('')
    try {
      await fn()
    } catch (e) {
      const m = (e as Error).message
      setMsg(ERRORS[m] ?? `Lỗi: ${m}`)
    } finally {
      setBusy(false)
    }
  }

  const dot = s.status === 'error' ? 'bg-pink' : s.status === 'off' ? 'bg-line' : 'bg-mint'

  return (
    <Card className="flex flex-col gap-5 px-8 py-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="m-0 text-3xl font-extrabold">Đồng bộ giữa các máy</h1>
        <span className="flex items-center gap-2 rounded-full bg-sand px-4 py-2 text-sm font-bold">
          <span className={`h-2.5 w-2.5 rounded-full ${dot}`} aria-hidden />
          {STATUS[s.status]}
        </span>
      </div>

      {s.email ? (
        <>
          <p className="m-0 max-w-[680px] leading-relaxed text-muted">
            Đang đăng nhập bằng <b className="text-ink">{s.email}</b>. Mỗi lần bạn học, tiến độ tự gửi lên và tự tải về trên laptop, tablet,
            điện thoại cùng đăng nhập tài khoản này.
          </p>
          <div className="flex flex-wrap gap-3 text-sm">
            <span className="rounded-full bg-sand px-4 py-2 font-bold">
              Lần đồng bộ gần nhất: {s.lastSync ? new Date(s.lastSync).toLocaleString('vi-VN') : 'chưa có'}
            </span>
            {s.pending > 0 && <span className="rounded-full bg-sun px-4 py-2 font-bold">{s.pending} thay đổi chờ gửi</span>}
          </div>
          {s.error && <span className="text-sm font-bold">Lỗi: {s.error}</span>}
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => run(syncNow)}
              disabled={busy || s.status === 'syncing'}
              className="rounded-full bg-ink px-6 py-3 font-bold text-white hover:bg-[#2a2a2a] disabled:opacity-60"
            >
              Đồng bộ ngay
            </button>
            <button onClick={() => run(signOut)} disabled={busy} className="rounded-full border-2 border-ink px-6 py-3 font-bold">
              Đăng xuất
            </button>
          </div>
        </>
      ) : (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            run(() => signIn(email.trim(), password))
          }}
        >
          <p className="m-0 max-w-[680px] leading-relaxed text-muted">
            Đăng nhập cùng một tài khoản trên mọi máy để tiến độ học tự đồng bộ. Lần đầu dùng, nhập email và mật khẩu rồi bấm "Tạo tài khoản". Dữ
            liệu đang có trên máy này sẽ được gộp lên, không bị mất.
          </p>
          <div className="flex flex-wrap gap-3">
            <label className="flex flex-[1_1_240px] flex-col gap-1.5">
              <span className="lbl">Email</span>
              <input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-full border-2 border-line bg-white px-5 py-3 focus:border-ink"
              />
            </label>
            <label className="flex flex-[1_1_240px] flex-col gap-1.5">
              <span className="lbl">Mật khẩu</span>
              <input
                type="password"
                autoComplete="current-password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="rounded-full border-2 border-line bg-white px-5 py-3 focus:border-ink"
              />
            </label>
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={busy} className="rounded-full bg-ink px-6 py-3 font-bold text-white hover:bg-[#2a2a2a] disabled:opacity-60">
              Đăng nhập
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={(e) => {
                const form = (e.target as HTMLElement).closest('form')!
                if (!form.reportValidity()) return
                run(async () => {
                  const signedIn = await signUp(email.trim(), password)
                  if (!signedIn) setMsg('Đã tạo tài khoản. Mở thư xác nhận trong hộp thư email, sau đó quay lại đây đăng nhập.')
                })
              }}
              className="rounded-full border-2 border-ink px-6 py-3 font-bold"
            >
              Tạo tài khoản
            </button>
          </div>
        </form>
      )}
      {msg && <span className="font-bold">{msg}</span>}
    </Card>
  )
}
