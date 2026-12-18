// Giữ tham chiếu để Chrome không thu hồi utterance giữa chừng (lỗi làm mất tiếng).
let queue: SpeechSynthesisUtterance[] = []
let pending: ReturnType<typeof setTimeout> | undefined

/** Chia đoạn dài theo câu: Chrome hay tự dừng khi một lần đọc quá dài. */
function chunks(text: string) {
  const parts = text.match(/[^。！？!?\.\n]+[。！？!?\.]*\s*/g) ?? [text]
  return parts.map((t) => t.trim()).filter(Boolean)
}

/** Đọc to bằng giọng có sẵn của trình duyệt (miễn phí, không cần mạng với nhiều máy). */
export function speak(text: string, lang: 'ja-JP' | 'en-US' | 'zh-CN' = 'ja-JP', rate = 0.9) {
  if (!('speechSynthesis' in window)) return
  const synth = window.speechSynthesis
  const busy = synth.speaking || synth.pending
  synth.cancel()
  if (pending) clearTimeout(pending)
  const voices = synth.getVoices()
  const norm = (v: SpeechSynthesisVoice) => v.lang.replace('_', '-')
  const voice = voices.find((v) => norm(v) === lang) ?? voices.find((v) => norm(v).startsWith(lang.slice(0, 2)))
  const start = () => {
    pending = undefined
    queue = chunks(text).map((t) => {
      const u = new SpeechSynthesisUtterance(t)
      u.lang = lang
      u.rate = rate
      if (voice) u.voice = voice
      return u
    })
    synth.resume()
    for (const u of queue) synth.speak(u)
  }
  // Gọi speak() ngay sau cancel() khi đang đọc thì Chrome bỏ qua lượt đọc mới,
  // nên phải chờ một nhịp để lần bấm thứ hai đọc lại từ đầu.
  if (busy) pending = setTimeout(start, 120)
  else start()
}

/** Bỏ ký hiệu furigana {漢字|かな} để đọc to. */
export function plainText(marked: string) {
  return marked.replace(/\{([^|}]+)\|([^}]+)\}/g, '$1')
}
