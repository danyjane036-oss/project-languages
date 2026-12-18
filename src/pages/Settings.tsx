import { useRef, useState } from "react";
import { exportAll, importAll, today } from "../lib/db";
import { Card, Label, PillButton, GhostButton } from "../components/ui";

export default function Settings() {
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  async function backup() {
    const data = await exportAll();
    const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `eika-sao-luu-${today()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMsg("Đã tạo file sao lưu.");
  }
  async function restore(f: File) {
    try {
      await importAll(JSON.parse(await f.text()));
      setMsg("Đã khôi phục dữ liệu từ file.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Không đọc được file.");
    }
  }
  return (
    <Card className="flex flex-col gap-5 px-8 py-7 sm:px-9 sm:py-8">
      <div>
        <Label>Cài đặt</Label>
        <h1 className="mt-2 text-3xl font-extrabold sm:text-[40px]">Sao lưu dữ liệu</h1>
        <p className="mt-2 max-w-[60ch] leading-relaxed text-muted">
          Tiến độ học, câu bạn đặt, mẫu ngữ pháp và podcast chỉ nằm trong trình duyệt này. Hãy tải file sao lưu thường xuyên, và dùng nó để chuyển dữ liệu sang máy khác.
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <PillButton onClick={backup}>Tải file sao lưu</PillButton>
        <GhostButton onClick={() => file.current?.click()} className="bg-sand px-6 py-3 text-base">Khôi phục từ file</GhostButton>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])} />
      </div>
      <p className="text-sm text-muted">Khôi phục sẽ thay toàn bộ dữ liệu hiện tại bằng dữ liệu trong file.</p>
      {msg && <p role="status" className="font-bold">{msg}</p>}
    </Card>
  );
}
