export type ScreenId =
  | 'login'
  | 'dashboard'
  | 'kelompok-tani'
  | 'anggota'
  | 'kegiatan'
  | 'laporan';

export type JenisKegiatanPenyuluhan =
  | 'Anjangsana Kelompok Tani'
  | 'Anjangsana Perorangan'
  | 'Anjangsana Kelompok Tani & Demca'
  | 'Penyuluhan Lapangan'
  | 'Sekolah Lapang'
  | 'Demonstrasi Plot (Demplot)'
  | 'Pembinaan Kelompok'
  | 'Pendampingan Pupuk & OPT';

export interface KelompokTani {
  id: string;
  kode: string;
  nama: string;
  desa: string;
  komoditas: string;
  ketua: string;
  tahunBerdiri: number;
}

export interface AnggotaKelompok {
  id: string;
  kelompokId: string;
  nik: string;
  nama: string;
  jabatan: 'Ketua' | 'Sekretaris' | 'Bendahara' | 'Anggota';
  noHp: string;
  luasLahanHa: number;
  komoditas: string;
}

export interface KegiatanPenyuluhan {
  id: string;
  tanggal: string; // YYYY-MM-DD
  kelompokId: string;
  jenisKegiatan: JenisKegiatanPenyuluhan;
  materiDiseminasi?: string;
  mediaPenyuluhan?: string;
  lokasi: string;
  jumlahPeserta: number;
  uraian: string;
  hasilKegiatan?: string;
  penyuluh: string;
}

export interface DokumentasiFoto {
  id: string;
  kegiatanId?: string;
  periode: string; // YYYY-MM
  tanggal: string; // YYYY-MM-DD
  judulKegiatan: string;
  keterangan: string;
  fotoDataUrl: string;
}

export interface LaporanProfilPenyuluh {
  namaPenyuluh: string;
  nipPenyuluh: string;
  pangkatGol: string;
  jabatan: string;
  unitKerja: string;
  dasarPelaksanaan: string;
  mediaPenyuluhan: string;
  tempatSinopsis: string;
  koordinatorNama: string;
  koordinatorNip: string;
  instansiPusat: string;
  instansiKementerian: string;
  logoDataUrl?: string;
}
