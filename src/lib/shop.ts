import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Purchase } from './db'

/** Nước của món: Nhật, Anh, Trung, Việt Nam. */
export type ShopCountry = 'ja' | 'en' | 'zh' | 'vn'
export type ShopKind = 'food' | 'item'

export interface ShopItem {
  /** Khóa cố định, lưu trong lịch sử mua: KHÔNG đổi. */
  id: string
  country: ShopCountry
  kind: ShopKind
  /** Tên bằng tiếng gốc */
  name: string
  /** Cách đọc (kana / pinyin), có thể trống */
  reading?: string
  /** Tên tiếng Việt (món Việt Nam không cần) */
  vi?: string
  price: number
  icon: string
  /** Một câu giới thiệu ngắn, hiện ở trang chi tiết trong sổ */
  note: string
}

export const COUNTRIES: { id: ShopCountry; label: string; title: string; color: string }[] = [
  { id: 'ja', label: 'Nhật', title: '日本 · Nhật Bản', color: '#FFB5C1' },
  { id: 'en', label: 'Anh', title: 'United Kingdom · Anh', color: '#A9D3FF' },
  { id: 'zh', label: 'Trung', title: '中国 · Trung Quốc', color: '#B7E1D1' },
  { id: 'vn', label: 'Việt Nam', title: 'Việt Nam', color: '#FFE59A' },
]
export const COUNTRY = Object.fromEntries(COUNTRIES.map((c) => [c.id, c])) as Record<ShopCountry, (typeof COUNTRIES)[number]>

export const SHOP_ITEMS: ShopItem[] = [
  // ── Nhật
  { id: 'ja-sushi', country: 'ja', kind: 'food', name: '寿司', reading: 'すし', vi: 'Sushi', price: 120, icon: 'sushi-01', note: 'Cơm trộn giấm với cá sống. Ngày xưa là món ăn nhanh ở các quầy ven đường Edo.' },
  { id: 'ja-ramen', country: 'ja', kind: 'food', name: 'ラーメン', reading: 'らーめん', vi: 'Mì ramen', price: 150, icon: 'noodles', note: 'Mì nước gốc Trung Hoa, thành món quốc dân của Nhật. Sapporo vị miso, Hakata nước hầm xương heo.' },
  { id: 'ja-matcha', country: 'ja', kind: 'food', name: '抹茶', reading: 'まっちゃ', vi: 'Trà matcha', price: 80, icon: 'tea', note: 'Bột trà xanh đánh bằng chổi tre, dùng trong trà đạo.' },
  { id: 'ja-kakigori', country: 'ja', kind: 'food', name: 'かき氷', reading: 'かきごおり', vi: 'Đá bào', price: 100, icon: 'ice-cream-bowl', note: 'Đá bào rưới siro, món giải nhiệt mùa hè ở các lễ hội.' },
  { id: 'ja-onigiri', country: 'ja', kind: 'food', name: 'おにぎり', reading: 'おにぎり', vi: 'Cơm nắm', price: 90, icon: 'onigiri', note: 'Cơm nắm tam giác bọc rong biển, có ở mọi cửa hàng tiện lợi.' },
  { id: 'ja-takoyaki', country: 'ja', kind: 'food', name: 'たこ焼き', reading: 'たこやき', vi: 'Bánh bạch tuộc', price: 180, icon: 'takoyaki', note: 'Bánh viên nhân bạch tuộc, đặc sản Osaka.' },
  { id: 'ja-dango', country: 'ja', kind: 'food', name: '団子', reading: 'だんご', vi: 'Bánh dango', price: 120, icon: 'dango', note: 'Ba viên bánh nếp xiên que, hay ăn khi ngắm hoa anh đào.' },
  { id: 'ja-manekineko', country: 'ja', kind: 'item', name: '招き猫', reading: 'まねきねこ', vi: 'Mèo vẫy tay', price: 400, icon: 'cat', note: 'Mèo giơ tay vẫy gọi khách và tài lộc, đặt trước cửa tiệm.' },
  { id: 'ja-sakura', country: 'ja', kind: 'item', name: '桜', reading: 'さくら', vi: 'Hoa anh đào', price: 250, icon: 'sakura', note: 'Biểu tượng mùa xuân Nhật Bản. Cả nước đi ngắm hoa (お花見) vào cuối tháng 3.' },
  { id: 'ja-shinkansen', country: 'ja', kind: 'item', name: '新幹線', reading: 'しんかんせん', vi: 'Tàu Shinkansen', price: 500, icon: 'speed-train-01', note: 'Tàu cao tốc chạy từ năm 1964, nổi tiếng đúng giờ tới từng giây.' },
  { id: 'ja-torii', country: 'ja', kind: 'item', name: '鳥居', reading: 'とりい', vi: 'Cổng torii', price: 350, icon: 'torii', note: 'Cổng đỏ trước đền Thần đạo, ranh giới giữa đời thường và nơi linh thiêng.' },
  { id: 'ja-sensu', country: 'ja', kind: 'item', name: '扇子', reading: 'せんす', vi: 'Quạt gấp', price: 220, icon: 'sensu', note: 'Quạt giấy gấp, dùng trong múa, trà đạo và cả kể chuyện rakugo.' },
  // ── Anh
  { id: 'en-fishchips', country: 'en', kind: 'food', name: 'Fish & chips', vi: 'Cá chiên khoai tây', price: 150, icon: 'french-fries-01', note: 'Cá tẩm bột chiên ăn với khoai tây, gói giấy, rưới giấm.' },
  { id: 'en-afternoontea', country: 'en', kind: 'food', name: 'Afternoon tea', vi: 'Trà chiều', price: 200, icon: 'teapot', note: 'Trà kèm bánh ngọt và sandwich nhỏ, vào khoảng 4 giờ chiều.' },
  { id: 'en-fullenglish', country: 'en', kind: 'food', name: 'Full English', vi: 'Bữa sáng kiểu Anh', price: 180, icon: 'egg-fried', note: 'Trứng, xúc xích, thịt xông khói, đậu sốt cà chua và bánh mì nướng.' },
  { id: 'en-sundayroast', country: 'en', kind: 'food', name: 'Sunday roast', vi: 'Thịt quay chủ nhật', price: 220, icon: 'chicken-thighs', note: 'Bữa trưa chủ nhật cả nhà quây quần với thịt quay và rau củ.' },
  { id: 'en-toast', country: 'en', kind: 'food', name: 'Toast & jam', vi: 'Bánh mì nướng mứt', price: 80, icon: 'bread-02', note: 'Bánh mì nướng phết bơ và mứt cam, bữa sáng quen thuộc.' },
  { id: 'en-pudding', country: 'en', kind: 'food', name: 'Pudding', vi: 'Bánh pudding', price: 120, icon: 'pudding', note: 'Người Anh gọi mọi món tráng miệng là "pudding", nổi tiếng nhất là sticky toffee pudding.' },
  { id: 'en-scone', country: 'en', kind: 'food', name: 'Scones', vi: 'Bánh scone', price: 100, icon: 'scone', note: 'Bánh nướng ăn với kem đặc và mứt dâu trong bữa trà chiều.' },
  { id: 'en-bus', country: 'en', kind: 'item', name: 'Double-decker', vi: 'Xe buýt hai tầng', price: 400, icon: 'bus-03', note: 'Xe buýt đỏ hai tầng, biểu tượng của London.' },
  { id: 'en-blackcab', country: 'en', kind: 'item', name: 'Black cab', vi: 'Taxi đen London', price: 350, icon: 'taxi', note: 'Tài xế taxi London phải thuộc lòng 25.000 con phố ("The Knowledge").' },
  { id: 'en-umbrella', country: 'en', kind: 'item', name: 'Umbrella', vi: 'Ô đen', price: 150, icon: 'umbrella', note: 'Trời London hay mưa bất chợt, nên ô là vật bất ly thân.' },
  { id: 'en-crown', country: 'en', kind: 'item', name: 'Crown', vi: 'Vương miện', price: 600, icon: 'crown', note: 'Vương miện hoàng gia được cất giữ ở Tháp London.' },
  { id: 'en-phonebox', country: 'en', kind: 'item', name: 'Phone box', vi: 'Bốt điện thoại đỏ', price: 350, icon: 'phonebox', note: 'Bốt điện thoại đỏ thiết kế năm 1924, nay nhiều bốt thành thư viện mini.' },
  // ── Trung
  { id: 'zh-jiaozi', country: 'zh', kind: 'food', name: '饺子', reading: 'jiǎozi', vi: 'Sủi cảo', price: 150, icon: 'dim-sum-01', note: 'Người miền Bắc Trung Quốc gói sủi cảo cả nhà vào đêm giao thừa.' },
  { id: 'zh-baozi', country: 'zh', kind: 'food', name: '包子', reading: 'bāozi', vi: 'Bánh bao', price: 100, icon: 'dim-sum-02', note: 'Bánh bột mì hấp nhân thịt, bữa sáng phổ biến.' },
  { id: 'zh-naicha', country: 'zh', kind: 'food', name: '珍珠奶茶', reading: 'zhēnzhū nǎichá', vi: 'Trà sữa trân châu', price: 120, icon: 'bubble-tea-01', note: 'Ra đời ở Đài Loan những năm 1980, nay có mặt khắp thế giới.' },
  { id: 'zh-huoguo', country: 'zh', kind: 'food', name: '火锅', reading: 'huǒguō', vi: 'Lẩu', price: 250, icon: 'soup', note: 'Lẩu Tứ Xuyên cay tê nhờ hoa tiêu, hay chia nồi hai ngăn cay và không cay.' },
  { id: 'zh-kaoya', country: 'zh', kind: 'food', name: '北京烤鸭', reading: 'Běijīng kǎoyā', vi: 'Vịt quay Bắc Kinh', price: 400, icon: 'duck', note: 'Da vịt giòn cuốn bánh tráng mỏng với hành và tương ngọt.' },
  { id: 'zh-tanghulu', country: 'zh', kind: 'food', name: '糖葫芦', reading: 'tánghúlu', vi: 'Kẹo hồ lô', price: 80, icon: 'tanghulu', note: 'Quả sơn tra xiên que phủ đường, món ăn vặt mùa đông Bắc Kinh.' },
  { id: 'zh-yuebing', country: 'zh', kind: 'food', name: '月饼', reading: 'yuèbing', vi: 'Bánh trung thu', price: 200, icon: 'mooncake', note: 'Bánh tròn như trăng rằm, ăn vào Tết Trung thu.' },
  { id: 'zh-denglong', country: 'zh', kind: 'item', name: '灯笼', reading: 'dēnglong', vi: 'Đèn lồng đỏ', price: 250, icon: 'lantern', note: 'Đèn lồng đỏ treo dịp Tết và Lễ hội đèn lồng (元宵节).' },
  { id: 'zh-xiongmao', country: 'zh', kind: 'item', name: '熊猫', reading: 'xióngmāo', vi: 'Gấu trúc', price: 500, icon: 'panda', note: 'Quốc bảo của Trung Quốc, sống ở rừng tre Tứ Xuyên.' },
  { id: 'zh-tiantan', country: 'zh', kind: 'item', name: '天坛', reading: 'Tiāntán', vi: 'Thiên Đàn', price: 450, icon: 'china-temple', note: 'Nơi các hoàng đế cầu mùa màng, ở Bắc Kinh.' },
  { id: 'zh-fengzheng', country: 'zh', kind: 'item', name: '风筝', reading: 'fēngzheng', vi: 'Con diều', price: 200, icon: 'kite', note: 'Diều được phát minh ở Trung Quốc hơn 2.000 năm trước.' },
  { id: 'zh-hongbao', country: 'zh', kind: 'item', name: '红包', reading: 'hóngbāo', vi: 'Bao lì xì', price: 150, icon: 'hongbao', note: 'Phong bao đỏ đựng tiền mừng tuổi ngày Tết.' },
  // ── Việt Nam
  { id: 'vn-pho', country: 'vn', kind: 'food', name: 'Phở', price: 100, icon: 'pho', note: 'Phở bò Hà Nội nước trong, thơm quế hồi, ăn kèm hành và rau thơm.' },
  { id: 'vn-banhmi', country: 'vn', kind: 'food', name: 'Bánh mì', price: 80, icon: 'bread-01', note: 'Có tên riêng "banh mi" trong từ điển Oxford.' },
  { id: 'vn-caphe', country: 'vn', kind: 'food', name: 'Cà phê sữa đá', price: 120, icon: 'coffee-02', note: 'Cà phê pha phin với sữa đặc, thêm đá.' },
  { id: 'vn-banhxeo', country: 'vn', kind: 'food', name: 'Bánh xèo', price: 150, icon: 'taco-01', note: 'Tên gọi từ tiếng "xèo" khi đổ bột vào chảo nóng.' },
  { id: 'vn-buncha', country: 'vn', kind: 'food', name: 'Bún chả', price: 150, icon: 'buncha', note: 'Chả nướng than hoa chấm nước mắm chua ngọt, đặc sản Hà Nội.' },
  { id: 'vn-nuocdua', country: 'vn', kind: 'food', name: 'Nước dừa', price: 80, icon: 'milk-coconut', note: 'Dừa xiêm Bến Tre uống ngay trong trái.' },
  { id: 'vn-goicuon', country: 'vn', kind: 'food', name: 'Gỏi cuốn', price: 120, icon: 'goicuon', note: 'Bánh tráng cuốn tôm, thịt, bún và rau sống, chấm tương đậu.' },
  { id: 'vn-xemay', country: 'vn', kind: 'item', name: 'Xe máy', price: 400, icon: 'motorbike-01', note: 'Phương tiện gắn với mọi con phố Việt Nam.' },
  { id: 'vn-thuyen', country: 'vn', kind: 'item', name: 'Thuyền Hạ Long', price: 450, icon: 'sailboat', note: 'Thuyền buồm nâu trên vịnh Hạ Long, di sản thiên nhiên thế giới.' },
  { id: 'vn-hoasen', country: 'vn', kind: 'item', name: 'Hoa sen', price: 250, icon: 'lotus', note: 'Gần bùn mà chẳng hôi tanh mùi bùn.' },
  { id: 'vn-aodai', country: 'vn', kind: 'item', name: 'Áo dài', price: 500, icon: 'aodai', note: 'Trang phục truyền thống, tà áo dài thướt tha.' },
  { id: 'vn-nonla', country: 'vn', kind: 'item', name: 'Nón lá', price: 200, icon: 'nonla', note: 'Nón lá bài thơ xứ Huế có hình và thơ giữa các lớp lá.' },
]
export const SHOP_BY_ID = new Map(SHOP_ITEMS.map((i) => [i.id, i]))

/** Giọng đọc cho tên món (món Việt không có nút đọc). */
export const VOICE: Partial<Record<ShopCountry, 'ja-JP' | 'en-US' | 'zh-CN'>> = { ja: 'ja-JP', en: 'en-US', zh: 'zh-CN' }

export function usePurchases() {
  return useLiveQuery(() => db.purchases.toArray(), [])
}

/** Tổng điểm đã tiêu ở cửa hàng. */
export function spentOf(list: Purchase[] | undefined) {
  return (list ?? []).reduce((s, p) => s + p.price, 0)
}

/** Mua các món trong giỏ (bỏ qua món đã có). */
export async function buyItems(ids: string[]) {
  const at = Date.now()
  await db.transaction('rw', db.purchases, async () => {
    for (const id of ids) {
      const it = SHOP_BY_ID.get(id)
      if (!it || (await db.purchases.get(id))) continue
      await db.purchases.put({ id, price: it.price, at })
    }
  })
}
