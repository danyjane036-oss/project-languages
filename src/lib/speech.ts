// Đọc bằng giọng của trình duyệt. Bấm lần hai khi đang đọc: đọc lại từ đầu.
export function speak(text: string, lang = "ja-JP") {
  if (!("speechSynthesis" in window)) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  u.rate = 0.9;
  const voice = synth.getVoices().find((v) => v.lang.replace("_", "-").startsWith(lang.slice(0, 2)));
  if (voice) u.voice = voice;
  synth.speak(u);
}
