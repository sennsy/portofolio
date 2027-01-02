export interface SeedQuestionItem {
  id: string;
  order: number;
  text: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
}

export const INITIAL_STUDENTS: string[] = Array.from(
  { length: 40 },
  (_, i) => `Siswa ${String(i + 1).padStart(2, '0')}`,
);

export const INITIAL_QUESTIONS: SeedQuestionItem[] = [
  { id: 'q01', order: 0, text: '5 + 7 = ?', options: ['10', '11', '12', '13'], correctIndex: 2 },
  { id: 'q02', order: 1, text: '9 × 3 = ?', options: ['27', '24', '21', '18'], correctIndex: 0 },
  { id: 'q03', order: 2, text: 'Pancasila terdiri dari … sila', options: ['Tiga', 'Lima', 'Empat', 'Enam'], correctIndex: 1 },
  { id: 'q04', order: 3, text: 'Hewan pemakan tumbuhan disebut …', options: ['Karnivora', 'Omnivora', 'Insektivora', 'Herbivora'], correctIndex: 3 },
  { id: 'q05', order: 4, text: 'Warna bendera Indonesia adalah …', options: ['Merah putih', 'Biru putih', 'Merah kuning', 'Hijau putih'], correctIndex: 0 },
  { id: 'q06', order: 5, text: '20 − 8 = ?', options: ['10', '12', '14', '11'], correctIndex: 1 },
  { id: 'q07', order: 6, text: 'Matahari terbit dari arah …', options: ['Barat', 'Utara', 'Timur', 'Selatan'], correctIndex: 2 },
  { id: 'q08', order: 7, text: 'Satu minggu ada … hari', options: ['5', '6', '8', '7'], correctIndex: 3 },
  { id: 'q09', order: 8, text: 'Lawan kata “besar” adalah …', options: ['Kecil', 'Tinggi', 'Panjang', 'Luas'], correctIndex: 0 },
  { id: 'q10', order: 9, text: 'Tumbuhan membuat makanan lewat …', options: ['Bernapas', 'Fotosintesis', 'Menguap', 'Berakar'], correctIndex: 1 },
];
