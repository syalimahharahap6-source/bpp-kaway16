import {
  DokumentasiFoto,
  KegiatanPenyuluhan,
  KelompokTani,
  LaporanProfilPenyuluh,
} from '../types';
import {
  BULAN_OPTIONS,
  formatHariTanggalIndonesia,
  formatTanggalIndonesia,
} from '../data/mockWireframeData';

export interface ActivityReportSections {
  kegiatan: KegiatanPenyuluhan;
  poktanNama: string;
  poktanDesa: string;
  poktanKomoditas: string;
  materiJudul: string;
  mediaLabel: string;
  waktuPelaksanaanLengkap: string;
  tempatLokasiLengkap: string;
  bulanTahunLabel: string;
  tahunLabel: string;
  kataPengantar: string;
  latarBelakangParagraf: string[];
  tujuanList: string[];
  materiParagraf: string[];
  pelaksanaanWaktuTempat: string[];
  pelaksanaanSasaranPeserta: string[];
  pelaksanaanMetodaMedia: string[];
  hasilParagraf: string;
  sinopsisBagianAwal: string;
  sinopsisBagianUtama: string[];
  sinopsisBagianAkhir: string;
  attachedPhotos: DokumentasiFoto[];
}

export function deriveMateriJudul(item: KegiatanPenyuluhan): string {
  if (item.materiDiseminasi && item.materiDiseminasi.trim().length > 0) {
    return item.materiDiseminasi.trim();
  }
  const firstSentence = item.uraian.split(/[.!?\n]/)[0]?.trim() ?? '';
  if (firstSentence.length >= 6 && firstSentence.length <= 120) {
    return firstSentence;
  }
  return item.jenisKegiatan;
}

export function getBulanTahunFromIsoDate(isoDate: string): {
  bulanTahun: string;
  tahun: string;
} {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return { bulanTahun: '2026', tahun: '2026' };
  const [year, month] = parts;
  const bulan = BULAN_OPTIONS.find((b) => b.value === month)?.label ?? month;
  return { bulanTahun: `${bulan} ${year}`, tahun: year };
}

export function buildActivityReportSections(
  item: KegiatanPenyuluhan,
  kelompokList: KelompokTani[],
  profil: LaporanProfilPenyuluh,
  allDocs: DokumentasiFoto[]
): ActivityReportSections {
  const poktan = kelompokList.find((k) => k.id === item.kelompokId);
  const poktanNama = poktan?.nama ?? 'Kelompok Tani Binaan';
  const poktanDesa = poktan?.desa ?? 'Kecamatan Kaway XVI';
  const poktanKomoditas = poktan?.komoditas ?? 'Pertanian';

  const materiJudul = deriveMateriJudul(item);
  const mediaLabel =
    (item.mediaPenyuluhan && item.mediaPenyuluhan.trim()) ||
    profil.mediaPenyuluhan ||
    'Sinopsis yang dibagikan kepada petani';

  const waktuPelaksanaanLengkap = formatHariTanggalIndonesia(item.tanggal);
  const tempatLokasiLengkap = `${poktanNama} ${poktanDesa} / ${item.lokasi}`;
  const { bulanTahun, tahun } = getBulanTahunFromIsoDate(item.tanggal);

  const kataPengantar =
    'Puji dan syukur kita panjatkan kehadirat Allah SWT, karena atas rahmat dan hidayah-Nya penyusunan laporan Diseminasi Informasi Pertanian dapat diselesaikan. Harapannya laporan Diseminasi Informasi Pertanian ini dapat menjadi bahan penyuluhan bagi penyuluh dalam hal menyelenggarakan kegiatan penyuluhan. Namun disadari bahwa laporan ini masih memiliki kekurangan sehingga kritik dan saran yang sifatnya membangun sangat diharapkan. Terima kasih kepada semua pihak yang telah membantu kelancaran penyusunan laporan baik secara langsung maupun tidak langsung. Demikian, semoga laporan Diseminasi Informasi Pertanian yang disusun bermanfaat dan dapat menjadi bahan pengambilan keputusan bagi penyuluh ke depannya.';

  const latarBelakangParagraf = [
    'Diseminasi adalah suatu kegiatan penyebaran informasi yang ditujukan kepada kelompok target atau individu agar mereka memperoleh informasi, timbul kesadaran, menerima, mengubah perilaku sasaran, dan akhirnya mereka mampu memanfaatkan informasi tersebut. Perubahan yang diharapkan dari kegiatan diseminasi adalah akan terjadi pada aspek kognitif (pengetahuan - P), afektif (sikap - S) dan psikomotorik (keterampilan - K). Perubahan tersebut menuju ke arah yang sesuai dengan konsep dan cara yang benar atau seharusnya.',
    `Kegiatan diseminasi informasi pertanian khususnya materi "${materiJudul}" pada komoditas ${poktanKomoditas} di ${poktanNama} ${poktanDesa} masih sangat diperlukan. Berdasarkan identifikasi di lapangan, petani memerlukan pendampingan teknis berkelanjutan agar mampu menerapkan inovasi budidaya maupun pengendalian organisme pengganggu tanaman secara tepat.`,
  ];

  const tujuanList = [
    `Meningkatkan Produktivitas Pertanian komoditas ${poktanKomoditas}`,
    'Meningkatkan Kesejahteraan Petani',
    'Memperkuat Ketahanan Pangan',
    'Memfasilitasi Transfer Pengetahuan dan Teknologi',
    'Meningkatkan Adopsi Teknologi Pertanian',
  ];

  const materiParagraf = item.uraian
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const pelaksanaanWaktuTempat = [
    `Diseminasi ini dilaksanakan di lokasi ${item.lokasi}, ${poktanNama} ${poktanDesa}, Kecamatan Kaway XVI, Kabupaten Aceh Barat.`,
    `Waktu pelaksanaan Diseminasi Informasi Pertanian dilakukan pada hari ${waktuPelaksanaanLengkap}.`,
  ];

  const pelaksanaanSasaranPeserta = [
    `Sasaran kegiatan diseminasi ini adalah anggota ${poktanNama} ${poktanDesa}, Kecamatan Kaway XVI, Kabupaten Aceh Barat.`,
    `Adapun yang menjadi sasaran kegiatan diseminasi ini adalah berjumlah ${item.jumlahPeserta} orang.`,
  ];

  const pelaksanaanMetodaMedia = [
    `Metode yang digunakan dalam melakukan diseminasi informasi pertanian yaitu menggunakan metode ${item.jenisKegiatan}.`,
    `Media yang digunakan dalam pelaksanaan Diseminasi Informasi Pertanian adalah ${mediaLabel}.`,
  ];

  const hasilParagraf =
    item.hasilKegiatan && item.hasilKegiatan.trim().length > 0
      ? item.hasilKegiatan.trim()
      : `Berdasarkan hasil identifikasi kegiatan pada ${poktanNama} (${poktanDesa}), melalui diseminasi materi "${materiJudul}" diperoleh adanya peningkatan pengetahuan, keterampilan, dan sikap petani dalam menerapkan teknologi budidaya dan pengendalian lapangan secara tepat.`;

  const sinopsisBagianAwal = `Penerapan materi "${materiJudul}" merupakan bagian penting dalam pengembangan usaha tani ${poktanKomoditas} di wilayah binaan ${poktanDesa}, Kecamatan Kaway XVI. Penyampaian informasi teknis melalui media sinopsis bertujuan agar petani memiliki panduan praktis yang mudah dipahami dan diterapkan langsung di lahan.`;

  const sinopsisBagianUtama =
    materiParagraf.length > 0 ? materiParagraf : [item.uraian];

  const sinopsisBagianAkhir = `Demi peningkatan hasil produksi dan mutu komoditas ${poktanKomoditas}, sebaiknya seluruh tahapan kegiatan yang telah disampaikan dalam sinopsis ini diterapkan secara konsisten oleh anggota ${poktanNama}.`;

  const attachedPhotos = allDocs.filter(
    (d) => d.kegiatanId === item.id || (!d.kegiatanId && d.tanggal === item.tanggal)
  );

  return {
    kegiatan: item,
    poktanNama,
    poktanDesa,
    poktanKomoditas,
    materiJudul,
    mediaLabel,
    waktuPelaksanaanLengkap,
    tempatLokasiLengkap,
    bulanTahunLabel: bulanTahun,
    tahunLabel: tahun,
    kataPengantar,
    latarBelakangParagraf,
    tujuanList,
    materiParagraf,
    pelaksanaanWaktuTempat,
    pelaksanaanSasaranPeserta,
    pelaksanaanMetodaMedia,
    hasilParagraf,
    sinopsisBagianAwal,
    sinopsisBagianUtama,
    sinopsisBagianAkhir,
    attachedPhotos,
  };
}

export function getUnmatchedPeriodPhotos(
  filteredDocs: DokumentasiFoto[],
  activitySections: ActivityReportSections[]
): DokumentasiFoto[] {
  const usedIds = new Set<string>();
  activitySections.forEach((sec) => {
    sec.attachedPhotos.forEach((p) => usedIds.add(p.id));
  });
  return filteredDocs.filter((d) => !usedIds.has(d.id));
}

export function formatPhotoSummaryDate(isoDate: string): string {
  return formatTanggalIndonesia(isoDate);
}
