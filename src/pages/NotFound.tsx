import { Card, PillLink } from "../components/ui";

export default function NotFound() {
  return (
    <Card className="px-8 py-7">
      <h1 className="text-3xl font-extrabold">Không tìm thấy trang</h1>
      <p className="mt-2 text-muted">Đường dẫn này không có trong Eika.</p>
      <PillLink to="/" className="mt-5">Về trang chủ</PillLink>
    </Card>
  );
}
