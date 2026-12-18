/**
 * Giai đoạn 0 – Phát âm. Nội dung tự soạn, so sánh với tiếng Việt cho dễ hình dung.
 * Âm tiết viết dạng số (ma1), ü viết là ü.
 */

export interface SoundGroup {
  title: string
  note?: string
  /** Mỗi mục: [nhãn hiển thị, âm tiết dùng để nghe (không có số thanh), mô tả] */
  items: [string, string, string][]
}

export interface Drill {
  kind: 'tone' | 'choose'
  /** tone: các âm tiết gốc (không số) để hỏi thanh. choose: các nhóm âm dễ nhầm. */
  bases?: string[]
  groups?: string[][]
}

export interface PinyinLesson {
  n: number
  title: string
  short: string
  intro: string[]
  groups: SoundGroup[]
  drill: Drill
}

export const PINYIN_LESSONS: PinyinLesson[] = [
  {
    n: 1,
    title: 'Bốn thanh điệu',
    short: 'Thanh 1–4 và thanh nhẹ',
    intro: [
      'Tiếng Trung có 4 thanh và 1 thanh nhẹ. Đổi thanh là đổi nghĩa: mā (mẹ) – má (cây gai) – mǎ (ngựa) – mà (mắng).',
      'Thanh 1 (ā): cao và giữ ngang, giống thanh ngang tiếng Việt nhưng cao hơn hẳn.',
      'Thanh 2 (á): đi lên từ giữa lên cao, giống thanh sắc nhưng chậm và đều hơn.',
      'Thanh 3 (ǎ): xuống thấp rồi lên, gần thanh hỏi. Khi nói nhanh thường chỉ còn phần trầm thấp.',
      'Thanh 4 (à): rơi mạnh từ cao xuống thấp, gần thanh huyền nhưng dứt khoát như khi ra lệnh.',
      'Thanh nhẹ (a): đọc ngắn, nhẹ, không đánh dấu. Ví dụ: māma, xièxie.',
    ],
    groups: [
      {
        title: 'Nghe 4 thanh',
        items: [
          ['ma', 'ma', 'mẹ / gai / ngựa / mắng'],
          ['ba', 'ba', 'tám / nhổ / cầm / bố'],
          ['yi', 'yi', 'một / dì / ghế / nghĩa'],
          ['shi', 'shi', 'thầy / mười / sử / là'],
        ],
      },
    ],
    drill: { kind: 'tone', bases: ['ma', 'ba', 'yi', 'shi', 'da', 'ni', 'hao', 'wo', 'mai', 'tang', 'li', 'wu'] },
  },
  {
    n: 2,
    title: 'Nguyên âm đơn',
    short: 'a o e i u ü',
    intro: [
      'Sáu nguyên âm đơn là nền tảng của mọi vần.',
      'e: KHÔNG đọc như “e” tiếng Việt — gần “ưa”/“ơ” đọc từ sâu trong họng.',
      'ü: tròn môi như “u” nhưng lưỡi đặt như “i” — tiếng Việt không có. Thử nói “i” rồi chu môi lại.',
      'o: gần “ua” (môi tròn, hơi trượt từ u sang ô).',
    ],
    groups: [
      {
        title: 'Nguyên âm đơn',
        note: 'Khi đứng một mình, i/u/ü viết là yi/wu/yu.',
        items: [
          ['a', 'a', 'như “a” tiếng Việt, mở to miệng'],
          ['o', 'o', 'gần “ua”, môi tròn'],
          ['e', 'e', 'gần “ơ/ưa” trong họng'],
          ['i (yi)', 'yi', 'như “i”'],
          ['u (wu)', 'wu', 'như “u”, chu môi'],
          ['ü (yu)', 'yu', '“i” + tròn môi'],
          ['er', 'er', '“ơ” rồi cong lưỡi lên'],
        ],
      },
    ],
    drill: { kind: 'choose', groups: [['wu', 'yu'], ['e', 'a'], ['yi', 'yu'], ['o', 'e'], ['er', 'e']] },
  },
  {
    n: 3,
    title: 'Phụ âm đầu (1)',
    short: 'b p m f · d t n l · g k h',
    intro: [
      'b / p, d / t, g / k là các cặp không bật hơi / bật hơi. Đặt tờ giấy trước miệng: p, t, k làm giấy rung mạnh.',
      'b gần “p” tiếng Việt (không rung dây thanh), p là “ph” bật hơi mạnh (không phải “ph” = f).',
      'd gần “t”, t là “th” bật hơi mạnh. g gần “c/k”, k là “kh” bật hơi (không xát như “kh” Việt).',
      'h gần “h” nhưng ma sát ở cuống lưỡi, nghe hơi giống “kh”.',
    ],
    groups: [
      {
        title: 'Môi',
        items: [
          ['b', 'ba', '≈ “p” Việt, không bật hơi'],
          ['p', 'pa', '“p” bật hơi mạnh'],
          ['m', 'ma', 'như “m”'],
          ['f', 'fa', 'như “ph”'],
        ],
      },
      {
        title: 'Đầu lưỡi',
        items: [
          ['d', 'da', '≈ “t” Việt'],
          ['t', 'ta', '“th” bật hơi mạnh'],
          ['n', 'na', 'như “n”'],
          ['l', 'la', 'như “l”'],
        ],
      },
      {
        title: 'Cuống lưỡi',
        items: [
          ['g', 'ge', '≈ “c/k” Việt'],
          ['k', 'ke', '“k” bật hơi'],
          ['h', 'he', '“h” xát ở họng'],
        ],
      },
    ],
    drill: { kind: 'choose', groups: [['ba', 'pa'], ['da', 'ta'], ['ge', 'ke'], ['bu', 'pu'], ['de', 'te'], ['gu', 'ku'], ['fa', 'ha'], ['na', 'la']] },
  },
  {
    n: 4,
    title: 'Phụ âm đầu (2)',
    short: 'j q x',
    intro: [
      'j, q, x chỉ đi với i và ü. Mặt lưỡi áp lên vòm cứng, môi dẹt như đang cười.',
      'j ≈ “ch” nhẹ (không bật hơi), q ≈ “ch” bật hơi mạnh, x ≈ “x” Việt nhưng lưỡi chạm vòm hơn.',
      'Sau j q x, ü viết thành u: ju, qu, xu (nhưng vẫn đọc là ü!).',
    ],
    groups: [
      {
        title: 'Mặt lưỡi',
        items: [
          ['j', 'ji', '≈ “ch” nhẹ'],
          ['q', 'qi', '“ch” bật hơi'],
          ['x', 'xi', '≈ “x”, môi dẹt'],
          ['ju', 'ju', 'j + ü'],
          ['qu', 'qu', 'q + ü'],
          ['xu', 'xu', 'x + ü'],
        ],
      },
    ],
    drill: { kind: 'choose', groups: [['ji', 'qi', 'xi'], ['ju', 'qu', 'xu'], ['ji', 'ju'], ['xi', 'xu'], ['qi', 'qu']] },
  },
  {
    n: 5,
    title: 'Phụ âm đầu (3)',
    short: 'z c s · zh ch sh r',
    intro: [
      'z c s: đầu lưỡi chạm sau răng trên. z ≈ “ch” rất nhẹ đầu lưỡi (như “ts”), c ≈ “ts” bật hơi, s ≈ “x”.',
      'zh ch sh r: uốn đầu lưỡi lên chạm vòm miệng phía trước (âm quặt lưỡi). zh ≈ “tr”, ch ≈ “tr” bật hơi, sh ≈ “s” miền Bắc đọc nặng, r ≈ “r” nhẹ, gần “gi”.',
      'zi ci si / zhi chi shi ri: chữ “i” ở đây KHÔNG đọc là “i”, mà là âm “ư” kéo dài theo vị trí lưỡi.',
      'Người Việt hay nhầm: z/zh/j, c/ch/q, s/sh/x. Luyện kỹ phần nghe phân biệt bên dưới.',
    ],
    groups: [
      {
        title: 'Đầu lưỡi trước',
        items: [
          ['z', 'zi', '“ts” nhẹ + ư'],
          ['c', 'ci', '“ts” bật hơi + ư'],
          ['s', 'si', '“x” + ư'],
        ],
      },
      {
        title: 'Uốn lưỡi',
        items: [
          ['zh', 'zhi', '≈ “tr” + ư'],
          ['ch', 'chi', '“tr” bật hơi + ư'],
          ['sh', 'shi', '≈ “s” uốn lưỡi + ư'],
          ['r', 'ri', '≈ “r” nhẹ + ư'],
        ],
      },
    ],
    drill: {
      kind: 'choose',
      groups: [
        ['zi', 'zhi', 'ji'],
        ['ci', 'chi', 'qi'],
        ['si', 'shi', 'xi'],
        ['zu', 'zhu', 'ju'],
        ['cu', 'chu', 'qu'],
        ['su', 'shu', 'xu'],
        ['zao', 'zhao', 'jiao'],
        ['san', 'shan', 'xian'],
      ],
    },
  },
  {
    n: 6,
    title: 'Vần kép và vần mũi',
    short: 'ai ei ao ou · an en ang eng ong',
    intro: [
      'ai ≈ “ai”, ei ≈ “ây”, ao ≈ “ao”, ou ≈ “âu”.',
      '-n và -ng: -n đặt đầu lưỡi sau răng trên (như “n” cuối tiếng Việt), -ng ở cuống lưỡi, miệng mở hơn.',
      'an ≈ “an”, ang ≈ “ang”; en ≈ “ân”, eng ≈ “âng”; ong ≈ “ung”.',
    ],
    groups: [
      {
        title: 'Vần kép',
        items: [
          ['ai', 'mai', '≈ “ai”'],
          ['ei', 'mei', '≈ “ây”'],
          ['ao', 'mao', '≈ “ao”'],
          ['ou', 'mou', '≈ “âu”'],
        ],
      },
      {
        title: 'Vần mũi',
        items: [
          ['an', 'man', '≈ “an”'],
          ['en', 'men', '≈ “ân”'],
          ['ang', 'mang', '≈ “ang”'],
          ['eng', 'meng', '≈ “âng”'],
          ['ong', 'tong', '≈ “ung”'],
        ],
      },
    ],
    drill: {
      kind: 'choose',
      groups: [
        ['ban', 'bang'],
        ['men', 'meng'],
        ['fan', 'fang'],
        ['gen', 'geng'],
        ['mai', 'mei'],
        ['dao', 'dou'],
        ['tan', 'tang'],
        ['ren', 'reng'],
      ],
    },
  },
  {
    n: 7,
    title: 'Vần bắt đầu bằng i, u, ü',
    short: 'ia ie iao iu ian in iang ing · ua uo uai ui uan un uang · üe üan ün',
    intro: [
      'i-: ia ≈ “i-a”, ie ≈ “iê”, iao ≈ “i-ao”, iu (= iou) ≈ “iêu”, ian ≈ “iên” (không phải “i-an”!), in ≈ “in”, iang ≈ “i-ang”, ing ≈ “inh”.',
      'u-: ua ≈ “oa”, uo ≈ “uô”, uai ≈ “oai”, ui (= uei) ≈ “uây”, uan ≈ “oan”, un (= uen) ≈ “uân”, uang ≈ “oang”.',
      'ü-: üe ≈ “uy-ê”, üan ≈ “uy-en”, ün ≈ “uyn”. Sau j q x y viết ue, uan, un.',
      'Khi không có phụ âm đầu: i → y (ya, ye, yao, you, yan, yin, yang, ying), u → w (wa, wo, wai, wei, wan, wen, wang), ü → yu (yue, yuan, yun).',
    ],
    groups: [
      {
        title: 'Bắt đầu bằng i',
        items: [
          ['ia', 'jia', '≈ “i-a”'],
          ['ie', 'xie', '≈ “iê”'],
          ['iao', 'xiao', '≈ “i-ao”'],
          ['iu', 'liu', '≈ “iêu”'],
          ['ian', 'tian', '≈ “iên”'],
          ['in', 'xin', '≈ “in”'],
          ['iang', 'xiang', '≈ “i-ang”'],
          ['ing', 'ming', '≈ “inh”'],
        ],
      },
      {
        title: 'Bắt đầu bằng u',
        items: [
          ['ua', 'hua', '≈ “oa”'],
          ['uo', 'guo', '≈ “uô”'],
          ['uai', 'kuai', '≈ “oai”'],
          ['ui', 'gui', '≈ “uây”'],
          ['uan', 'huan', '≈ “oan”'],
          ['un', 'kun', '≈ “uân”'],
          ['uang', 'huang', '≈ “oang”'],
        ],
      },
      {
        title: 'Bắt đầu bằng ü',
        items: [
          ['üe', 'xue', 'ü + ê'],
          ['üan', 'yuan', 'ü + en'],
          ['ün', 'jun', 'ü + n'],
        ],
      },
    ],
    drill: {
      kind: 'choose',
      groups: [
        ['xin', 'xing'],
        ['jian', 'jiang'],
        ['min', 'ming'],
        ['xian', 'xiang'],
        ['guan', 'guang'],
        ['xie', 'xue'],
        ['jian', 'juan'],
        ['huo', 'hou'],
      ],
    },
  },
  {
    n: 8,
    title: 'Biến điệu và thanh nhẹ',
    short: '3+3, 不, 一, thanh nhẹ, 儿 hoá',
    intro: [
      'Hai thanh 3 đứng liền nhau: thanh 3 đầu đọc thành thanh 2. 你好 nǐ hǎo → đọc ní hǎo. (Pinyin vẫn viết nǐ hǎo.)',
      '不 bù: trước thanh 4 đọc thành bú. 不是 bú shì, 不要 bú yào. Trước thanh 1, 2, 3 giữ bù.',
      '一 yī: trước thanh 4 đọc yí (一个 yí ge); trước thanh 1, 2, 3 đọc yì (一些 yì xiē, 一点儿 yì diǎnr). Khi đếm số hoặc đứng cuối thì giữ yī.',
      'Thanh nhẹ: âm tiết thứ hai của từ lặp (妈妈, 谢谢), trợ từ (的, 了, 吗, 呢, 吧), hậu tố (们, 子). Đọc ngắn, nhẹ.',
      '儿 hoá: thêm -r cuối âm tiết, cong lưỡi lên: 哪儿 nǎr, 一点儿 yìdiǎnr. Phổ biến ở miền Bắc Trung Quốc.',
    ],
    groups: [
      {
        title: 'Ví dụ biến điệu (nghe từng âm tiết gốc)',
        items: [
          ['nǐ hǎo → ní hǎo', 'ni', '3+3'],
          ['bù shì → bú shì', 'bu', '不 + thanh 4'],
          ['yī ge → yí ge', 'yi', '一 + thanh 4'],
        ],
      },
    ],
    drill: { kind: 'tone', bases: ['ni', 'hao', 'bu', 'yi', 'shi', 'xie', 'ma', 'mai', 'wo', 'hen'] },
  },
]

/** Các vần (cột của bảng pinyin) theo thứ tự trong giáo trình. */
export const FINALS = [
  'a', 'o', 'e', 'i', 'u', 'ü', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', 'ong', 'er',
  'ia', 'ie', 'iao', 'iu', 'ian', 'in', 'iang', 'ing', 'iong',
  'ua', 'uo', 'uai', 'ui', 'uan', 'un', 'uang',
  'üe', 'üan', 'ün',
]

export const INITIALS = ['', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'zh', 'ch', 'sh', 'r', 'z', 'c', 's']

/** Ghép phụ âm đầu + vần theo quy tắc viết pinyin. Trả về dạng viết (không số). */
export function spell(ini: string, fin: string): string {
  if (!ini) {
    const zero: Record<string, string> = {
      i: 'yi', u: 'wu', ü: 'yu', ia: 'ya', ie: 'ye', iao: 'yao', iu: 'you', ian: 'yan', in: 'yin', iang: 'yang',
      ing: 'ying', iong: 'yong', ua: 'wa', uo: 'wo', uai: 'wai', ui: 'wei', uan: 'wan', un: 'wen', uang: 'wang',
      üe: 'yue', üan: 'yuan', ün: 'yun',
    }
    return zero[fin] ?? fin
  }
  if (['j', 'q', 'x'].includes(ini) && fin.startsWith('ü')) return ini + fin.replace('ü', 'u')
  return ini + fin
}

/** Tên file âm thanh tương ứng (ü → v, trừ khi đã viết thành u sau j q x y). */
export const fileSyl = (written: string) => written.replace(/ü/g, 'v')
