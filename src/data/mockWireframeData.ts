import {
  AnggotaKelompok,
  JenisKegiatanPenyuluhan,
  KegiatanPenyuluhan,
  KelompokTani,
  LaporanProfilPenyuluh,
} from '../types';

export const DEFAULT_LAPORAN_PROFIL: LaporanProfilPenyuluh = {
  namaPenyuluh: 'Penyuluh Pertanian BPP Kaway XVI',
  nipPenyuluh: '19840611 201706 2 004',
  pangkatGol: 'Penata Muda TK.I / IIIb',
  jabatan: 'Penyuluh Pertanian Ahli Pertama',
  unitKerja: 'BPP Kaway XVI',
  dasarPelaksanaan: 'Rencana Kerja penyuluh pertanian',
  mediaPenyuluhan: 'Sinopsis yang dibagikan kepada petani',
  tempatSinopsis: 'Peureumeu',
  koordinatorNama: 'Mukhtazar, SP',
  koordinatorNip: '19690914 199303 1 005',
  instansiPusat: 'PUSAT PENYULUHAN PERTANIAN',
  instansiKementerian: 'BPPSDMP – KEMENTERIAN PERTANIAN',
  logoDataUrl: '',
};

export const INITIAL_KELOMPOK_TANI: KelompokTani[] = [
  {
    id: 'kt-1',
    kode: 'KT-KW16-001',
    nama: 'Poktan Maju Bersama',
    desa: 'Gampong Meunasah Buloh',
    komoditas: 'Padi Sawah',
    ketua: 'Tgk. Abdurrahman',
    tahunBerdiri: 2018,
  },
  {
    id: 'kt-2',
    kode: 'KT-KW16-002',
    nama: 'Poktan Sepakat',
    desa: 'Desa Tumpok Ladang',
    komoditas: 'Padi Sawah',
    ketua: 'M. Yusuf',
    tahunBerdiri: 2019,
  },
  {
    id: 'kt-3',
    kode: 'KT-KW16-003',
    nama: 'KWT Bunga Melati',
    desa: 'Desa Tumpok Ladang',
    komoditas: 'Sayuran Gambas & Hortikultura',
    ketua: 'Nurhayati',
    tahunBerdiri: 2020,
  },
  {
    id: 'kt-4',
    kode: 'KT-KW16-004',
    nama: 'Poktan Bahagia',
    desa: 'Desa Tumpok Ladang',
    komoditas: 'Padi Sawah',
    ketua: 'Zulkifli',
    tahunBerdiri: 2017,
  },
  {
    id: 'kt-5',
    kode: 'KT-KW16-005',
    nama: 'KWT Cempala Biru',
    desa: 'Desa Tumpok Ladang',
    komoditas: 'Hortikultura & Gambas',
    ketua: 'Cut Mariani',
    tahunBerdiri: 2021,
  },
  {
    id: 'kt-6',
    kode: 'KT-KW16-006',
    nama: 'Poktan Makmur Jaya',
    desa: 'Gampong Alue Peudeung',
    komoditas: 'Padi & Kedelai',
    ketua: 'Ridwan H.',
    tahunBerdiri: 2022,
  },
];

export const INITIAL_ANGGOTA: AnggotaKelompok[] = [
  {
    id: 'ang-1',
    kelompokId: 'kt-1',
    nik: '1105021204780001',
    nama: 'Tgk. Abdurrahman',
    jabatan: 'Ketua',
    noHp: '0852-6011-2301',
    luasLahanHa: 1.5,
    komoditas: 'Padi Sawah',
  },
  {
    id: 'ang-2',
    kelompokId: 'kt-1',
    nik: '1105020508820003',
    nama: 'Samsul Bahri',
    jabatan: 'Sekretaris',
    noHp: '0852-6011-4412',
    luasLahanHa: 1.2,
    komoditas: 'Padi Sawah',
  },
  {
    id: 'ang-3',
    kelompokId: 'kt-2',
    nik: '1105021406800001',
    nama: 'M. Yusuf',
    jabatan: 'Ketua',
    noHp: '0852-7701-5521',
    luasLahanHa: 2.0,
    komoditas: 'Padi Sawah',
  },
  {
    id: 'ang-4',
    kelompokId: 'kt-3',
    nik: '1105021903850002',
    nama: 'Nurhayati',
    jabatan: 'Ketua',
    noHp: '0813-7740-1920',
    luasLahanHa: 0.8,
    komoditas: 'Sayuran Gambas',
  },
  {
    id: 'ang-5',
    kelompokId: 'kt-4',
    nik: '1105021102750001',
    nama: 'Zulkifli',
    jabatan: 'Ketua',
    noHp: '0852-7012-9044',
    luasLahanHa: 1.8,
    komoditas: 'Padi Sawah',
  },
  {
    id: 'ang-6',
    kelompokId: 'kt-5',
    nik: '1105021608900003',
    nama: 'Cut Mariani',
    jabatan: 'Ketua',
    noHp: '0852-6088-4102',
    luasLahanHa: 0.75,
    komoditas: 'Hortikultura',
  },
  {
    id: 'ang-7',
    kelompokId: 'kt-6',
    nik: '1105022509860001',
    nama: 'Ridwan H.',
    jabatan: 'Ketua',
    noHp: '0853-7110-3345',
    luasLahanHa: 1.6,
    komoditas: 'Padi & Kedelai',
  },
];

export const INITIAL_KEGIATAN: KegiatanPenyuluhan[] = [
  {
    id: 'keg-1',
    tanggal: '2026-11-12',
    kelompokId: 'kt-1',
    jenisKegiatan: 'Sekolah Lapang',
    materiDiseminasi: 'Teknis Pengendalian Hama Wereng Batang Coklat & Sistem Tanam Jajar Legowo Padi Sawah',
    mediaPenyuluhan: 'Sinopsis yang dibagikan kepada petani',
    lokasi: 'Hamparan Sawah Meunasah Buloh',
    jumlahPeserta: 24,
    uraian:
      'Kegiatan diseminasi difokuskan pada penerapan sistem tanam jajar legowo 2:1 serta pengamatan populasi hama wereng batang coklat pada fase vegetatif padi sawah.\n\nPetani mempraktikkan cara identifikasi populasi hama per rumpun, sanitasi gulma pematang, pemupukan berimbang, dan pemanfaatan agens hayati Beauveria bassiana untuk menjaga keseimbangan ekosistem sawah.',
    hasilKegiatan:
      'Melalui kegiatan diseminasi ini diperoleh adanya peningkatan pengetahuan, keterampilan, dan sikap petani dalam melakukan pengendalian hama padi sawah secara terpadu.',
    penyuluh: 'Penyuluh Pertanian BPP Kaway XVI',
  },
  {
    id: 'keg-2',
    tanggal: '2026-11-09',
    kelompokId: 'kt-3',
    jenisKegiatan: 'Anjangsana Kelompok Tani & Demca',
    materiDiseminasi: 'Teknologi Penanaman Tanaman Sayuran Gambas',
    mediaPenyuluhan: 'Sinopsis yang dibagikan kepada petani',
    lokasi: 'Kebun Kelompok KWT Bunga Melati',
    jumlahPeserta: 5,
    uraian:
      'Persiapan lahan budidaya gambas diawali dengan pembersihan gulma, penggemburan tanah kedalaman 20 cm, pembuatan bedengan, dan pengairan awal.\n\nPembibitan menggunakan campuran tanah, pupuk kandang, dan pasir (2:1:1). Bibit berdaun 3-4 helai dipindahkan dengan jarak tanam 60 cm x 60 cm serta pemeliharaan rutin berupa penyiraman, pemupukan organik tiap dua minggu, dan pengendalian hama secara nabati.',
    hasilKegiatan:
      'Berdasarkan hasil identifikasi di kebun kelompok, petani memperoleh peningkatan pengetahuan, keterampilan, dan sikap dalam penanaman sayuran gambas dengan jarak tanam 60 cm x 60 cm.',
    penyuluh: 'Penyuluh Pertanian BPP Kaway XVI',
  },
  {
    id: 'keg-3',
    tanggal: '2026-11-04',
    kelompokId: 'kt-2',
    jenisKegiatan: 'Anjangsana Perorangan',
    materiDiseminasi: 'Teknis Pengendalian Walang Sangit Padi Sawah',
    mediaPenyuluhan: 'Sinopsis yang dibagikan kepada petani',
    lokasi: 'Hamparan Sawah Anggota Poktan Sepakat',
    jumlahPeserta: 2,
    uraian:
      'Walang sangit (Leptocorisa oratorius) menyerang bulir padi pada stadia masak susu sehingga menyebabkan bulir hampa dan menurunkan kualitas gabah hingga 50-80%.\n\nPengendalian terpadu dilakukan melalui sanitasi rumput inang, tanam serempak dalam satu hamparan (selisih maksimal 2,5 bulan), pemasangan perangkap organik di tepi sawah, pemanfaatan jamur Beauveria bassiana, dan penyemprotan insektisida selektif apabila melampaui ambang ekonomi 6 ekor/m2.',
    hasilKegiatan:
      'Melalui kegiatan diseminasi ini diperoleh adanya peningkatan pengetahuan, keterampilan, dan sikap petani dalam melakukan pengendalian hama walang sangit secara tepat.',
    penyuluh: 'Penyuluh Pertanian BPP Kaway XVI',
  },
  {
    id: 'keg-4',
    tanggal: '2026-10-24',
    kelompokId: 'kt-4',
    jenisKegiatan: 'Anjangsana Perorangan',
    materiDiseminasi: 'Teknologi Penanganan Panen dan Pasca Panen Padi Sawah',
    mediaPenyuluhan: 'Sinopsis yang dibagikan kepada petani',
    lokasi: 'Hamparan Sawah Poktan Bahagia',
    jumlahPeserta: 3,
    uraian:
      'Panen padi sawah ideal dilakukan saat 90-95% gabah menguning keemasan (30-35 hari setelah berbunga merata) dengan kadar air sekitar 22-26%.\n\nPenanganan pasca panen meliputi penggunaan alas terpal saat pengumpulan, perontokan segera menggunakan power thresher atau combine harvester untuk menekan kehilangan hasil di bawah 3-5%, serta pengeringan hingga kadar air standar simpan 14%.',
    hasilKegiatan:
      'Berdasarkan hasil kegiatan diseminasi ini diperoleh adanya peningkatan pengetahuan dan keterampilan petani dalam melakukan penanganan panen dan pasca panen padi sawah.',
    penyuluh: 'Penyuluh Pertanian BPP Kaway XVI',
  },
];

export const BULAN_OPTIONS = [
  { value: '01', label: 'Januari' },
  { value: '02', label: 'Februari' },
  { value: '03', label: 'Maret' },
  { value: '04', label: 'April' },
  { value: '05', label: 'Mei' },
  { value: '06', label: 'Juni' },
  { value: '07', label: 'Juli' },
  { value: '08', label: 'Agustus' },
  { value: '09', label: 'September' },
  { value: '10', label: 'Oktober' },
  { value: '11', label: 'November' },
  { value: '12', label: 'Desember' },
];

export const JENIS_KEGIATAN_OPTIONS: JenisKegiatanPenyuluhan[] = [
  'Anjangsana Kelompok Tani',
  'Anjangsana Perorangan',
  'Anjangsana Kelompok Tani & Demca',
  'Penyuluhan Lapangan',
  'Sekolah Lapang',
  'Demonstrasi Plot (Demplot)',
  'Pembinaan Kelompok',
  'Pendampingan Pupuk & OPT',
];

const HARI_INDONESIA = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

export function formatTanggalIndonesia(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [year, month, day] = parts;
  const bulan = BULAN_OPTIONS.find((b) => b.value === month)?.label ?? month;
  return `${day.padStart(2, '0')} ${bulan} ${year}`;
}

export function formatHariTanggalIndonesia(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [y, m, d] = parts.map((v) => parseInt(v, 10));
  if (Number.isNaN(y) || Number.isNaN(m) || Number.isNaN(d)) return isoDate;
  const dateObj = new Date(y, m - 1, d);
  const hari = HARI_INDONESIA[dateObj.getDay()] ?? '';
  return `${hari}, ${formatTanggalIndonesia(isoDate)}`;
}

export function formatNipDisplay(raw: string | undefined): string {
  const cleaned = (raw ?? '')
    .trim()
    .replace(/^nip\.?\s*/i, '')
    .trim();
  if (!cleaned) return '-';
  const digitsOnly = cleaned.replace(/\D/g, '');
  if (digitsOnly.length === 18 && /^[\d\s.\-]+$/.test(cleaned)) {
    return `${digitsOnly.slice(0, 8)} ${digitsOnly.slice(8, 14)} ${digitsOnly.slice(14, 15)} ${digitsOnly.slice(15, 18)}`;
  }
  return cleaned.replace(/\s+/g, ' ');
}
