import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Eye,
  FileSpreadsheet,
  Pencil,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  DokumentasiFoto,
  JenisKegiatanPenyuluhan,
  KegiatanPenyuluhan,
  KelompokTani,
} from '../../types';
import {
  BULAN_OPTIONS,
  formatHariTanggalIndonesia,
  formatTanggalIndonesia,
  JENIS_KEGIATAN_OPTIONS,
} from '../../data/mockWireframeData';
import { compressImageToDataUrl } from '../../utils/imageCompressor';

interface KegiatanScreenProps {
  kelompokList: KelompokTani[];
  kegiatanList: KegiatanPenyuluhan[];
  dokumentasiList: DokumentasiFoto[];
  loggedInUser: string;
  onAddKegiatan: (data: Omit<KegiatanPenyuluhan, 'id'>) => Promise<string>;
  onUpdateKegiatan: (data: KegiatanPenyuluhan) => Promise<void>;
  onDeleteKegiatan: (id: string) => Promise<void>;
  onAddDokumentasi: (data: Omit<DokumentasiFoto, 'id'>) => Promise<void>;
  onDeleteDokumentasi: (id: string) => Promise<void>;
  onOpenInLaporan?: (kegiatan: KegiatanPenyuluhan) => void;
}

export const KegiatanScreen: React.FC<KegiatanScreenProps> = ({
  kelompokList,
  kegiatanList,
  dokumentasiList,
  loggedInUser,
  onAddKegiatan,
  onUpdateKegiatan,
  onDeleteKegiatan,
  onAddDokumentasi,
  onDeleteDokumentasi,
  onOpenInLaporan,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [tanggal, setTanggal] = useState('2026-11-15');
  const [kelompokId, setKelompokId] = useState(kelompokList[0]?.id ?? '');
  const [jenisKegiatan, setJenisKegiatan] = useState<JenisKegiatanPenyuluhan>(
    'Anjangsana Kelompok Tani'
  );
  const [materiDiseminasi, setMateriDiseminasi] = useState('');
  const [mediaPenyuluhan, setMediaPenyuluhan] = useState(
    'Sinopsis yang dibagikan kepada petani'
  );
  const [lokasi, setLokasi] = useState('');
  const [jumlahPeserta, setJumlahPeserta] = useState<string>('5');
  const [uraian, setUraian] = useState('');
  const [hasilKegiatan, setHasilKegiatan] = useState('');

  // Optional Photo Upload inside Activity Form
  const [fotoDataUrl, setFotoDataUrl] = useState<string>('');
  const [fotoKeterangan, setFotoKeterangan] = useState<string>('');
  const [processingPhoto, setProcessingPhoto] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const [detailItem, setDetailItem] = useState<KegiatanPenyuluhan | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<KegiatanPenyuluhan | null>(null);

  const formSectionRef = useRef<HTMLDivElement | null>(null);
  const materiInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const historyTableRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (kelompokList.length > 0 && !kelompokList.some((k) => k.id === kelompokId)) {
      setKelompokId(kelompokList[0].id);
    }
  }, [kelompokList, kelompokId]);

  const clearPhotoInput = () => {
    setFotoDataUrl('');
    setFotoKeterangan('');
    if (photoInputRef.current) {
      photoInputRef.current.value = '';
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setTanggal('2026-11-15');
    setKelompokId(kelompokList[0]?.id ?? '');
    setJenisKegiatan('Anjangsana Kelompok Tani');
    setMateriDiseminasi('');
    setMediaPenyuluhan('Sinopsis yang dibagikan kepada petani');
    setLokasi('');
    setJumlahPeserta('5');
    setUraian('');
    setHasilKegiatan('');
    clearPhotoInput();
    setErrorMsg('');
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProcessingPhoto(true);
    setErrorMsg('');
    try {
      const compressed = await compressImageToDataUrl(file);
      setFotoDataUrl(compressed);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memproses foto.');
    } finally {
      setProcessingPhoto(false);
    }
  };

  const getKelompokInfo = (id: string) => kelompokList.find((k) => k.id === id);

  const getKelompokNama = (id: string) =>
    getKelompokInfo(id)?.nama ?? 'Kelompok Tidak Diketahui';

  const getAttachedPhotos = (item: KegiatanPenyuluhan) =>
    dokumentasiList.filter(
      (d) => d.kegiatanId === item.id || (!d.kegiatanId && d.tanggal === item.tanggal)
    );

  const editingAttachedPhotos = useMemo(() => {
    if (!editingId) return [];
    const current = kegiatanList.find((k) => k.id === editingId);
    if (!current) return [];
    return dokumentasiList.filter(
      (d) => d.kegiatanId === current.id || (!d.kegiatanId && d.tanggal === current.tanggal)
    );
  }, [editingId, kegiatanList, dokumentasiList]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tanggal || !kelompokId || !materiDiseminasi.trim() || !lokasi.trim() || !uraian.trim()) {
      setErrorMsg(
        'Harap lengkapi Tanggal, Kelompok Tani, Materi Diseminasi, Lokasi, dan Uraian Materi Kegiatan.'
      );
      return;
    }

    if (lokasi.trim().length < 2 || uraian.trim().length < 2) {
      setErrorMsg('Lokasi dan Uraian Materi minimal terdiri dari 2 karakter.');
      return;
    }

    if (fotoDataUrl && !fotoKeterangan.trim()) {
      setErrorMsg('Harap isi keterangan foto dokumentasi sebelum menyimpan.');
      return;
    }

    const pesertaNum = Math.max(1, parseInt(jumlahPeserta, 10) || 1);
    setSubmitting(true);
    setErrorMsg('');

    try {
      const poktanNama = getKelompokNama(kelompokId);

      if (editingId) {
        await onUpdateKegiatan({
          id: editingId,
          tanggal,
          kelompokId,
          jenisKegiatan,
          materiDiseminasi: materiDiseminasi.trim(),
          mediaPenyuluhan: mediaPenyuluhan.trim() || 'Sinopsis yang dibagikan kepada petani',
          lokasi: lokasi.trim(),
          jumlahPeserta: pesertaNum,
          uraian: uraian.trim(),
          hasilKegiatan: hasilKegiatan.trim() || undefined,
          penyuluh: loggedInUser,
        });

        if (fotoDataUrl) {
          await onAddDokumentasi({
            kegiatanId: editingId,
            periode: tanggal.slice(0, 7),
            tanggal,
            judulKegiatan: `${materiDiseminasi.trim()} — ${poktanNama}`.slice(0, 160),
            keterangan: fotoKeterangan.trim(),
            fotoDataUrl,
          });
        }

        setSavedNotice('Perubahan catatan kegiatan penyuluhan berhasil disimpan.');
      } else {
        const createdId = await onAddKegiatan({
          tanggal,
          kelompokId,
          jenisKegiatan,
          materiDiseminasi: materiDiseminasi.trim(),
          mediaPenyuluhan: mediaPenyuluhan.trim() || 'Sinopsis yang dibagikan kepada petani',
          lokasi: lokasi.trim(),
          jumlahPeserta: pesertaNum,
          uraian: uraian.trim(),
          hasilKegiatan: hasilKegiatan.trim() || undefined,
          penyuluh: loggedInUser,
        });

        if (fotoDataUrl) {
          await onAddDokumentasi({
            kegiatanId: createdId,
            periode: tanggal.slice(0, 7),
            tanggal,
            judulKegiatan: `${materiDiseminasi.trim()} — ${poktanNama}`.slice(0, 160),
            keterangan: fotoKeterangan.trim(),
            fotoDataUrl,
          });
        }

        setSavedNotice(
          fotoDataUrl
            ? 'Kegiatan diseminasi dan foto dokumentasi berhasil disimpan ke laporan resmi.'
            : 'Catatan kegiatan diseminasi berhasil disimpan dan masuk ke laporan resmi.'
        );
      }

      resetForm();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan kegiatan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditRow = (item: KegiatanPenyuluhan) => {
    setEditingId(item.id);
    setTanggal(item.tanggal);
    setKelompokId(item.kelompokId || (kelompokList[0]?.id ?? ''));
    setJenisKegiatan(item.jenisKegiatan);
    setMateriDiseminasi(item.materiDiseminasi || item.jenisKegiatan);
    setMediaPenyuluhan(item.mediaPenyuluhan ?? 'Sinopsis yang dibagikan kepada petani');
    setLokasi(item.lokasi);
    setJumlahPeserta(String(item.jumlahPeserta));
    setUraian(item.uraian);
    setHasilKegiatan(item.hasilKegiatan ?? '');
    clearPhotoInput();
    setErrorMsg('');
    setSavedNotice('');

    window.setTimeout(() => {
      formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      materiInputRef.current?.focus();
    }, 60);
  };

  const filteredKegiatan = useMemo(() => {
    const sorted = [...kegiatanList].sort((a, b) => b.tanggal.localeCompare(a.tanggal));
    const tokens = searchQuery
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    if (tokens.length === 0) return sorted;

    return sorted.filter((item) => {
      const monthPart = item.tanggal.slice(5, 7);
      const yearPart = item.tanggal.slice(0, 4);
      const monthName =
        BULAN_OPTIONS.find((b) => b.value === monthPart)?.label.toLowerCase() ?? '';
      const poktan = kelompokList.find((k) => k.id === item.kelompokId);
      const formattedDate = formatTanggalIndonesia(item.tanggal).toLowerCase();

      const haystack = [
        item.tanggal,
        formattedDate,
        monthName,
        yearPart,
        poktan?.nama ?? '',
        poktan?.desa ?? '',
        poktan?.ketua ?? '',
        item.materiDiseminasi ?? '',
        item.mediaPenyuluhan ?? '',
        item.jenisKegiatan,
        item.lokasi,
        item.uraian,
        item.hasilKegiatan ?? '',
      ]
        .join(' ')
        .toLowerCase();

      return tokens.every((t) => haystack.includes(t));
    });
  }, [kegiatanList, searchQuery, kelompokList]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    historyTableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  return (
    <div className="space-y-6">
      {/* Formulir Pencatatan Kegiatan Diseminasi Penyuluhan */}
      <div
        ref={formSectionRef}
        className={`bg-white border p-5 sm:p-6 space-y-4 transition-colors ${
          editingId ? 'border-emerald-700 ring-1 ring-emerald-700/20' : 'border-slate-200'
        }`}
      >
        <div className="pb-3 border-b border-slate-200 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              {editingId
                ? 'Ubah Catatan Kegiatan Diseminasi'
                : 'Formulir Pencatatan Kegiatan Diseminasi Penyuluhan'}
            </h2>
            <p className="text-xs text-slate-500">
              Lengkapi isian berikut sesuai format Laporan Pelaksanaan Tugas Fungsi Penyuluh
              Pertanian (BPPSDMP Kementan).
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 shadow-xs"
            >
              <X className="w-3.5 h-3.5" />
              <span>Batal Ubah</span>
            </button>
          )}
        </div>

        {editingId && (
          <div className="p-3 border border-emerald-300 bg-emerald-50 text-xs text-emerald-950 flex flex-wrap items-center justify-between gap-2">
            <span>
              Mode Ubah Aktif untuk kegiatan tanggal{' '}
              <strong className="font-mono">{formatTanggalIndonesia(tanggal)}</strong> — silakan
              perbarui data di bawah lalu klik <strong>Simpan Perubahan</strong>.
            </span>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 border border-red-300 bg-red-50 text-xs text-red-800">{errorMsg}</div>
        )}

        {savedNotice && (
          <div className="p-3 border border-emerald-300 bg-emerald-50 text-xs text-emerald-900 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5">
              <Check className="w-4 h-4 shrink-0" />
              <span>{savedNotice}</span>
            </span>
            <button
              type="button"
              onClick={() => setSavedNotice('')}
              className="text-xs underline underline-offset-2"
            >
              Tutup
            </button>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label htmlFor="keg-tanggal" className="block text-xs font-semibold text-slate-800">
                Waktu Pelaksanaan (Tanggal)
              </label>
              <input
                id="keg-tanggal"
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-emerald-800"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="keg-poktan" className="block text-xs font-semibold text-slate-800">
                Kelompok Tani / KWT Sasaran
              </label>
              <select
                id="keg-poktan"
                value={kelompokId}
                onChange={(e) => setKelompokId(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-emerald-800"
              >
                {kelompokList.length === 0 ? (
                  <option value="">Tambahkan kelompok tani terlebih dahulu</option>
                ) : (
                  kelompokList.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.nama} ({k.desa})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="keg-jenis" className="block text-xs font-semibold text-slate-800">
                Metode Penyuluhan
              </label>
              <select
                id="keg-jenis"
                value={jenisKegiatan}
                onChange={(e) => setJenisKegiatan(e.target.value as JenisKegiatanPenyuluhan)}
                className="w-full px-3 py-2 text-xs border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-emerald-800"
              >
                {JENIS_KEGIATAN_OPTIONS.map((jenis) => (
                  <option key={jenis} value={jenis}>
                    {jenis}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 space-y-1">
              <label htmlFor="keg-materi" className="block text-xs font-semibold text-slate-800">
                Materi Diseminasi (Judul Materi & Sinopsis)
              </label>
              <input
                ref={materiInputRef}
                id="keg-materi"
                type="text"
                value={materiDiseminasi}
                onChange={(e) => setMateriDiseminasi(e.target.value)}
                placeholder="Contoh: Teknis Pengendalian Walang Sangit Padi Sawah / Teknologi Penanaman Sayuran Gambas"
                className="w-full px-3 py-2 text-xs border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-800"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="keg-media" className="block text-xs font-semibold text-slate-800">
                Media Penyuluhan
              </label>
              <input
                id="keg-media"
                type="text"
                value={mediaPenyuluhan}
                onChange={(e) => setMediaPenyuluhan(e.target.value)}
                placeholder="Sinopsis yang dibagikan kepada petani"
                className="w-full px-3 py-2 text-xs border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1">
              <label htmlFor="keg-lokasi" className="block text-xs font-semibold text-slate-800">
                Tempat / Lokasi Pelaksanaan
              </label>
              <input
                id="keg-lokasi"
                type="text"
                value={lokasi}
                onChange={(e) => setLokasi(e.target.value)}
                placeholder="Contoh: Kebun Kelompok / Hamparan Sawah Anggota Kelompok Tani"
                className="w-full px-3 py-2 text-xs border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-800"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="keg-peserta" className="block text-xs font-semibold text-slate-800">
                Jumlah Peserta (Orang)
              </label>
              <input
                id="keg-peserta"
                type="number"
                min="1"
                value={jumlahPeserta}
                onChange={(e) => setJumlahPeserta(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-emerald-800"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="keg-uraian" className="block text-xs font-semibold text-slate-800">
              Uraian Materi Diseminasi & Isi Sinopsis
            </label>
            <textarea
              id="keg-uraian"
              rows={4}
              value={uraian}
              onChange={(e) => setUraian(e.target.value)}
              placeholder="Tuliskan penjelasan teknis materi diseminasi (otomatis mengisi Bab Materi Diseminasi dan Lampiran Sinopsis)..."
              className="w-full px-3 py-2 text-xs border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-800"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="keg-hasil" className="block text-xs font-semibold text-slate-800">
              Hasil / Output Kegiatan (Opsional — Otomatis Disusun Jika Dikosongkan)
            </label>
            <textarea
              id="keg-hasil"
              rows={2}
              value={hasilKegiatan}
              onChange={(e) => setHasilKegiatan(e.target.value)}
              placeholder="Contoh: Melalui kegiatan diseminasi ini diperoleh peningkatan pengetahuan, keterampilan, dan sikap petani..."
              className="w-full px-3 py-2 text-xs border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-800"
            />
          </div>

          {/* Upload Foto Dokumentasi (tersedia saat tambah baru maupun ubah kegiatan) */}
          <div className="border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                <Camera className="w-4 h-4 text-emerald-800" />
                <span>
                  {editingId
                    ? 'Foto Dokumentasi Kegiatan Ini (Tambah Foto Baru atau Kelola Foto Terlampir)'
                    : 'Unggah Foto Kegiatan Lapangan (Opsional — Masuk ke Lampiran 2 Foto Kegiatan)'}
                </span>
              </div>
              {fotoDataUrl && (
                <button
                  type="button"
                  onClick={clearPhotoInput}
                  className="inline-flex items-center gap-1 text-xs text-red-700 hover:text-red-900"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Batalkan Foto Baru</span>
                </button>
              )}
            </div>

            {editingId && editingAttachedPhotos.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-2 border-b border-slate-200">
                {editingAttachedPhotos.map((dok) => (
                  <div
                    key={dok.id}
                    className="flex items-start gap-2.5 bg-white border border-slate-200 p-2"
                  >
                    <img
                      src={dok.fotoDataUrl}
                      alt={dok.judulKegiatan}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1 space-y-1 text-[11px]">
                      <div className="font-semibold text-slate-900 truncate">
                        {dok.judulKegiatan}
                      </div>
                      <div className="text-slate-600 line-clamp-2">{dok.keterangan}</div>
                      <button
                        type="button"
                        onClick={() => void onDeleteDokumentasi(dok.id)}
                        className="inline-flex items-center gap-1 text-red-700 hover:text-red-900"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Hapus Foto Ini</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
              <div className="space-y-1.5">
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handlePhotoChange(e)}
                  className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-white file:text-slate-800 hover:file:bg-slate-100"
                />
                {processingPhoto && (
                  <div className="text-[11px] text-slate-500">Memproses &amp; mengompres foto...</div>
                )}
                {fotoDataUrl && (
                  <img
                    src={fotoDataUrl}
                    alt="Pratinjau foto dokumentasi kegiatan"
                    referrerPolicy="no-referrer"
                    className="w-full h-28 object-cover border border-slate-300 bg-white"
                  />
                )}
              </div>

              <div className="md:col-span-2 space-y-1">
                <label
                  htmlFor="keg-foto-ket"
                  className="block text-xs font-semibold text-slate-800"
                >
                  Keterangan Foto Dokumentasi
                </label>
                <input
                  id="keg-foto-ket"
                  type="text"
                  value={fotoKeterangan}
                  onChange={(e) => setFotoKeterangan(e.target.value)}
                  placeholder="Contoh: Anjangsana Poktan Sepakat Desa Tumpok Ladang — Pengendalian hama walang sangit"
                  className="w-full px-3 py-2 text-xs border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-800"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-200">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 shadow-xs"
              >
                Batal Ubah
              </button>
            )}
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 shadow-xs"
            >
              Atur Ulang
            </button>
            <button
              type="submit"
              disabled={submitting || kelompokList.length === 0}
              className="px-5 py-2 text-xs font-semibold rounded-lg text-white bg-emerald-800 hover:bg-emerald-900 shadow-sm hover:shadow transition-all disabled:opacity-50"
            >
              {submitting
                ? 'Menyimpan...'
                : editingId
                  ? 'Simpan Perubahan'
                  : 'Simpan Kegiatan'}
            </button>
          </div>
        </form>
      </div>

      {/* Daftar Riwayat Kegiatan */}
      <div ref={historyTableRef} className="bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900">
              Riwayat Kegiatan Diseminasi ({filteredKegiatan.length})
            </h3>
            <p className="text-xs text-slate-500">
              Klik salah satu baris kegiatan untuk membuka detailnya, atau gunakan tombol Ubah /
              Buka.
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="flex items-stretch w-full sm:w-96">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari: November, Maret 2026, Gambas..."
                aria-label="Cari riwayat kegiatan"
                className="w-full pl-9 pr-8 py-2 text-xs rounded-l-lg border border-r-0 border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-800"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-slate-400 hover:text-slate-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white rounded-r-lg bg-emerald-800 hover:bg-emerald-900 border border-emerald-800 shadow-xs transition-all whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Cari</span>
            </button>
          </form>
        </div>

        <div className="border border-slate-200 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                <th className="py-2.5 px-3 whitespace-nowrap">Tanggal</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Kelompok Tani</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Metode</th>
                <th className="py-2.5 px-3">Materi Diseminasi</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Peserta</th>
                <th className="py-2.5 px-3 text-center whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs text-slate-800">
              {filteredKegiatan.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    {searchQuery
                      ? `Tidak ditemukan kegiatan dengan kata kunci "${searchQuery}".`
                      : 'Belum ada kegiatan penyuluhan yang tersimpan.'}
                  </td>
                </tr>
              ) : (
                filteredKegiatan.map((item) => {
                  const isBeingEdited = editingId === item.id;
                  const attachedCount = getAttachedPhotos(item).length;
                  return (
                    <tr
                      key={item.id}
                      onClick={() => setDetailItem(item)}
                      className={`cursor-pointer align-top transition-colors ${
                        isBeingEdited ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap tabular-nums">
                        {formatTanggalIndonesia(item.tanggal)}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900 whitespace-nowrap">
                        <div>{getKelompokNama(item.kelompokId)}</div>
                        <div className="text-[11px] font-normal text-slate-500">{item.lokasi}</div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                        <div>{item.jenisKegiatan}</div>
                        {attachedCount > 0 && (
                          <div className="text-[11px] text-emerald-800 font-medium mt-0.5">
                            {attachedCount} foto lampiran
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 max-w-md">
                        <div className="font-semibold text-slate-900">
                          {item.materiDiseminasi || item.jenisKegiatan}
                        </div>
                        <div className="text-slate-600 line-clamp-2 mt-0.5 leading-relaxed">
                          {item.uraian}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                        {item.jumlahPeserta}
                      </td>
                      <td
                        className="py-2.5 px-3 whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailItem(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 bg-white text-emerald-800 hover:bg-emerald-50 shadow-xs text-[11px] font-medium"
                            title="Buka detail kegiatan ini"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Buka</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEditRow(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 shadow-xs text-[11px] font-medium"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Ubah</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 bg-white text-red-700 hover:bg-red-50 shadow-xs text-[11px] font-medium"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Detail Kegiatan (Klik baris atau tombol Buka) */}
      {detailItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-detail-keg-title"
          onClick={() => setDetailItem(null)}
        >
          <div
            className="bg-white border border-slate-400 w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
              <div className="space-y-0.5">
                <div className="text-[11px] font-mono text-emerald-800 font-semibold">
                  {formatHariTanggalIndonesia(detailItem.tanggal)}
                </div>
                <h3
                  id="modal-detail-keg-title"
                  className="font-display text-base font-bold text-slate-900"
                >
                  {detailItem.materiDiseminasi || detailItem.jenisKegiatan}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                className="p-1 text-slate-500 hover:text-slate-900"
                aria-label="Tutup detail kegiatan"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 border border-slate-200 p-3.5">
              <div>
                <span className="text-slate-500 block">Kelompok Tani Sasaran</span>
                <strong className="text-slate-900">
                  {getKelompokNama(detailItem.kelompokId)} (
                  {getKelompokInfo(detailItem.kelompokId)?.desa ?? 'Kaway XVI'})
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Tempat / Lokasi</span>
                <strong className="text-slate-900">{detailItem.lokasi}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Metode Penyuluhan</span>
                <strong className="text-slate-900">{detailItem.jenisKegiatan}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Peserta &amp; Media</span>
                <strong className="text-slate-900">
                  {detailItem.jumlahPeserta} Orang ·{' '}
                  {detailItem.mediaPenyuluhan || 'Sinopsis yang dibagikan kepada petani'}
                </strong>
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="font-semibold text-slate-900">Uraian Materi Diseminasi</div>
              <p className="text-slate-700 leading-relaxed whitespace-pre-line border border-slate-200 p-3 bg-white">
                {detailItem.uraian}
              </p>
            </div>

            {detailItem.hasilKegiatan && (
              <div className="space-y-1.5 text-xs">
                <div className="font-semibold text-slate-900">Hasil Kegiatan</div>
                <p className="text-slate-700 leading-relaxed border border-slate-200 p-3 bg-white">
                  {detailItem.hasilKegiatan}
                </p>
              </div>
            )}

            {getAttachedPhotos(detailItem).length > 0 && (
              <div className="space-y-2 text-xs">
                <div className="font-semibold text-slate-900">
                  Foto Dokumentasi Terlampir ({getAttachedPhotos(detailItem).length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {getAttachedPhotos(detailItem).map((dok) => (
                    <div key={dok.id} className="border border-slate-200 p-2 space-y-1.5">
                      <img
                        src={dok.fotoDataUrl}
                        alt={dok.judulKegiatan}
                        referrerPolicy="no-referrer"
                        className="w-full h-36 object-cover border border-slate-200"
                      />
                      <div className="font-semibold text-slate-900">{dok.judulKegiatan}</div>
                      <p className="text-slate-600">{dok.keterangan}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 shadow-xs"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = detailItem;
                  setDetailItem(null);
                  handleEditRow(target);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-900 hover:bg-slate-50 shadow-xs"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Ubah Kegiatan Ini</span>
              </button>
              {onOpenInLaporan && (
                <button
                  type="button"
                  onClick={() => {
                    const target = detailItem;
                    setDetailItem(null);
                    onOpenInLaporan(target);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg text-white bg-emerald-800 hover:bg-emerald-900 shadow-sm"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Buka di Laporan Resmi</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Kegiatan */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="bg-white border border-slate-400 w-full max-w-sm p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-base font-bold text-slate-900">
              Hapus Catatan Kegiatan?
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Anda yakin ingin menghapus kegiatan{' '}
              <span className="font-semibold text-slate-900">
                {deleteTarget.materiDiseminasi || deleteTarget.jenisKegiatan}
              </span>{' '}
              tanggal {formatTanggalIndonesia(deleteTarget.tanggal)}?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 shadow-xs"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = deleteTarget.id;
                  setDeleteTarget(null);
                  if (editingId === id) resetForm();
                  void onDeleteKegiatan(id);
                }}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-red-700 text-white hover:bg-red-800 shadow-sm"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
