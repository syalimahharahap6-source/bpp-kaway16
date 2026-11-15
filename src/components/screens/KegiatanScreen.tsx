import React, { useEffect, useMemo, useState } from 'react';
import { Camera, Check, Pencil, Search, Trash2, X } from 'lucide-react';
import {
  DokumentasiFoto,
  JenisKegiatanPenyuluhan,
  KegiatanPenyuluhan,
  KelompokTani,
} from '../../types';
import {
  BULAN_OPTIONS,
  formatTanggalIndonesia,
  JENIS_KEGIATAN_OPTIONS,
} from '../../data/mockWireframeData';
import { compressImageToDataUrl } from '../../utils/imageCompressor';

interface KegiatanScreenProps {
  kelompokList: KelompokTani[];
  kegiatanList: KegiatanPenyuluhan[];
  loggedInUser: string;
  onAddKegiatan: (data: Omit<KegiatanPenyuluhan, 'id'>) => Promise<string>;
  onUpdateKegiatan: (data: KegiatanPenyuluhan) => Promise<void>;
  onDeleteKegiatan: (id: string) => Promise<void>;
  onAddDokumentasi: (data: Omit<DokumentasiFoto, 'id'>) => Promise<void>;
}

export const KegiatanScreen: React.FC<KegiatanScreenProps> = ({
  kelompokList,
  kegiatanList,
  loggedInUser,
  onAddKegiatan,
  onUpdateKegiatan,
  onDeleteKegiatan,
  onAddDokumentasi,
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

  useEffect(() => {
    if (kelompokList.length > 0 && !kelompokList.some((k) => k.id === kelompokId)) {
      setKelompokId(kelompokList[0].id);
    }
  }, [kelompokList, kelompokId]);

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
    setFotoDataUrl('');
    setFotoKeterangan('');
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

  const getKelompokNama = (id: string) =>
    kelompokList.find((k) => k.id === id)?.nama ?? 'Kelompok Tidak Diketahui';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tanggal || !kelompokId || !materiDiseminasi.trim() || !lokasi.trim() || !uraian.trim()) {
      setErrorMsg(
        'Harap lengkapi Tanggal, Kelompok Tani, Materi Diseminasi, Lokasi, dan Uraian Materi Kegiatan.'
      );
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
          const poktanNama = getKelompokNama(kelompokId);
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
    setKelompokId(item.kelompokId);
    setJenisKegiatan(item.jenisKegiatan);
    setMateriDiseminasi(item.materiDiseminasi ?? '');
    setMediaPenyuluhan(item.mediaPenyuluhan ?? 'Sinopsis yang dibagikan kepada petani');
    setLokasi(item.lokasi);
    setJumlahPeserta(String(item.jumlahPeserta));
    setUraian(item.uraian);
    setHasilKegiatan(item.hasilKegiatan ?? '');
    setFotoDataUrl('');
    setFotoKeterangan('');
    setErrorMsg('');
    setSavedNotice('');
  };

  const filteredKegiatan = useMemo(() => {
    const sorted = [...kegiatanList].sort((a, b) => b.tanggal.localeCompare(a.tanggal));
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sorted;

    return sorted.filter((item) => {
      const monthPart = item.tanggal.slice(5, 7);
      const yearPart = item.tanggal.slice(0, 4);
      const monthName =
        BULAN_OPTIONS.find((b) => b.value === monthPart)?.label.toLowerCase() ?? '';
      const poktanName = getKelompokNama(item.kelompokId).toLowerCase();
      const formattedDate = formatTanggalIndonesia(item.tanggal).toLowerCase();

      return (
        formattedDate.includes(q) ||
        monthName.includes(q) ||
        yearPart.includes(q) ||
        poktanName.includes(q) ||
        (item.materiDiseminasi ?? '').toLowerCase().includes(q) ||
        item.jenisKegiatan.toLowerCase().includes(q) ||
        item.lokasi.toLowerCase().includes(q) ||
        item.uraian.toLowerCase().includes(q)
      );
    });
  }, [kegiatanList, searchQuery, kelompokList]);

  return (
    <div className="space-y-6">
      {/* Formulir Pencatatan Kegiatan Diseminasi Penyuluhan */}
      <div className="bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="pb-3 border-b border-slate-200">
          <h2 className="font-display text-base font-bold text-slate-900">
            {editingId
              ? 'Ubah Catatan Kegiatan Diseminasi'
              : 'Formulir Pencatatan Kegiatan Diseminasi Penyuluhan'}
          </h2>
          <p className="text-xs text-slate-500">
            Lengkapi isian berikut sesuai format Laporan Pelaksanaan Tugas Fungsi Penyuluh Pertanian
            (BPPSDMP Kementan).
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 border border-red-300 bg-red-50 text-xs text-red-800">
            {errorMsg}
          </div>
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

          {/* Optional Upload Foto Dokumentasi */}
          {!editingId && (
            <div className="border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                  <Camera className="w-4 h-4 text-emerald-800" />
                  <span>Unggah Foto Kegiatan Lapangan (Opsional — Masuk ke Lampiran 2 Foto Kegiatan)</span>
                </div>
                {fotoDataUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setFotoDataUrl('');
                      setFotoKeterangan('');
                    }}
                    className="inline-flex items-center gap-1 text-xs text-red-700 hover:text-red-900"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Hapus Foto</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
                <div className="space-y-1.5">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handlePhotoChange(e)}
                    className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-white file:text-slate-800 hover:file:bg-slate-100"
                  />
                  {processingPhoto && (
                    <div className="text-[11px] text-slate-500">Memproses & mengompres foto...</div>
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
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-200">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 text-xs font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
              >
                Batal Ubah
              </button>
            )}
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 text-xs font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
            >
              Atur Ulang
            </button>
            <button
              type="submit"
              disabled={submitting || kelompokList.length === 0}
              className="px-5 py-2 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 transition-colors disabled:opacity-50"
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
      <div className="bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900">
              Riwayat Kegiatan Diseminasi ({filteredKegiatan.length})
            </h3>
            <p className="text-xs text-slate-500">
              Cari berdasarkan kata kunci bulan, tahun, materi, kelompok tani, atau lokasi
            </p>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari: November, Maret, 2026, Gambas..."
              aria-label="Cari riwayat kegiatan"
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-800"
            />
          </div>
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
                filteredKegiatan.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 align-top">
                    <td className="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap tabular-nums">
                      {formatTanggalIndonesia(item.tanggal)}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-900 whitespace-nowrap">
                      <div>{getKelompokNama(item.kelompokId)}</div>
                      <div className="text-[11px] font-normal text-slate-500">{item.lokasi}</div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                      {item.jenisKegiatan}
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
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEditRow(item)}
                          className="inline-flex items-center gap-1 px-2 py-1 border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 text-[11px]"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Ubah</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteKegiatan(item.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 border border-slate-300 bg-white text-red-700 hover:bg-red-50 text-[11px]"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
