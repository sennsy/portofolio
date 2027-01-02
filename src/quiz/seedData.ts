export interface SeedQuestion {
  id: string;
  order: number;
  type: 'mcq' | 'essay';
  text: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  answerKey?: string;
}

export const INITIAL_STUDENTS: string[] = [
  'ADAM RIZKY ALZETTA',
  'ADISTIA FATHIYYATURAHMA',
  'ADZAN AHWAS PRAYOGO',
  'AISYAH KHAIRUNNISA RAMADHANI',
  'AL FATH ALAN AKSENA',
  'ALESHA INARA MELODIA',
  'ARDHAN AZKA PERMANA',
  'ARETA ARINDA SAKHI',
  'ARSYA ASWINANDA FADOLAH',
  'AYESHA MIKHAYLA',
  'AYYUBI NUR ISKANDAR',
  'Betari Putri Pratiwi',
  'DANISH ABIYYU AL MUBAROQ',
  'DEWA SUKMA ATHA AZZALLAH HENDARMOKO',
  'DEWI SUKMA ATHA AZZALLAH HENDARMOKO',
  'EGI KURNIAWAN',
  'FEBRIANI ALFIANA',
  'HANUN ALEA SURYADI PUTRI',
  'HAYLA LUTHFIYAH HASANAH',
  'Illona Azalia Aprilian',
  'IZZY DAFFA ARDIANSYAH',
  'KAYLA FEMIZIYA ARIZAL',
  'MUAMAR ABDAD QADAFI',
  'MUHAMAD RASHID ALFASALAM',
  'MUHAMAD REYHAN ARRAHMAN',
  'MUHAMMAD KEVIN PRASETYA',
  'Muhammad Rafi Al Siddiq',
  'NAJWA QAESYA AZ ZAHRA ARLANTO',
  'NANDITA AZAHROTUL HAFIDLOH',
  'NATASYA ANINDA SALSABILLA',
  'NAYA FITRIA',
  'NESTA DE MAHDI',
  'NUR WIBOWO',
  'PARISYA NADHIFA YURANIKA',
  'PUTRA KHOIRUL UMAM',
  'RAFFA ADI PRATAMA',
  'RURI KASIH ANGGRAENI',
  'SALWA DWI RAMADHANI',
  'SYAFIQ ZAKI',
  'SYIFA NAILA RAMADHANI',
  'TIARA AYUNDA MAHARANI',
];

export const INITIAL_QUESTIONS: SeedQuestion[] = [
  { id: 'q01', order: 0, type: 'mcq', text: '5 + 7 = ?', options: ['10', '11', '12', '13'], correctIndex: 2 },
  { id: 'q02', order: 1, type: 'mcq', text: '9 × 3 = ?', options: ['27', '24', '21', '18'], correctIndex: 0 },
  { id: 'q03', order: 2, type: 'mcq', text: 'Pancasila terdiri dari … sila', options: ['Tiga', 'Lima', 'Empat', 'Enam'], correctIndex: 1 },
  { id: 'q04', order: 3, type: 'mcq', text: 'Hewan pemakan tumbuhan disebut …', options: ['Karnivora', 'Omnivora', 'Insektivora', 'Herbivora'], correctIndex: 3 },
  { id: 'q05', order: 4, type: 'mcq', text: 'Warna bendera Indonesia adalah …', options: ['Merah putih', 'Biru putih', 'Merah kuning', 'Hijau putih'], correctIndex: 0 },
  { id: 'q06', order: 5, type: 'mcq', text: '20 − 8 = ?', options: ['10', '12', '14', '11'], correctIndex: 1 },
  { id: 'q07', order: 6, type: 'mcq', text: 'Matahari terbit dari arah …', options: ['Barat', 'Utara', 'Timur', 'Selatan'], correctIndex: 2 },
  { id: 'q08', order: 7, type: 'mcq', text: 'Satu minggu ada … hari', options: ['5', '6', '8', '7'], correctIndex: 3 },
  { id: 'q09', order: 8, type: 'mcq', text: 'Lawan kata “besar” adalah …', options: ['Kecil', 'Tinggi', 'Panjang', 'Luas'], correctIndex: 0 },
  { id: 'q10', order: 9, type: 'mcq', text: 'Tumbuhan membuat makanan lewat …', options: ['Bernapas', 'Fotosintesis', 'Menguap', 'Berakar'], correctIndex: 1 },
];
