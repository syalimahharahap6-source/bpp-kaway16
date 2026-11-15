import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  FileDown,
  FileText,
  Printer,
  Save,
  Search,
  Settings2,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  DokumentasiFoto,
  KegiatanPenyuluhan,
  KelompokTani,
  LaporanProfilPenyuluh,
} from '../../types';
import { BULAN_OPTIONS, formatTanggalIndonesia } from '../../data/mockWireframeData';
import { compressImageToDataUrl } from '../../utils/imageCompressor';
import { exportLaporanDOCX, exportLaporanPDF } from '../../utils/reportExporter';
import {
  buildActivityReportSections,
  getUnmatchedPeriodPhotos,
} from '../../utils/reportContentHelper';
import { KementanLogo } from '../KementanLogo';

interface LaporanScreenProps {
  kelompokList: KelompokTani[];
  kegiatanList: KegiatanPenyuluhan[];
  dokumentasiList: DokumentasiFoto[];
  reportProfil: LaporanProfilPenyuluh;
  onSaveReportProfil: (profil: LaporanProfilPenyuluh) => Promise<void>;
  onNavigateToKegiatan: () => void;
  onAddDokumentasi: (data: Omit<DokumentasiFoto, 'id'>) => Promise<void>;
  onDeleteDokumentasi: (id: string) => Promise<void>;
}

const TAHUN_OPTIONS = ['2024', '2025', '2026', '2027'];

function parseMonthYearKeyword(raw: string): { month?: string; year?: string; textTokens: string[] } {
  const tokens = raw
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  let detectedMonth: string | undefined;
  let detectedYear: string | undefined;
  const textTokens: string[] = [];

  for (const tok of tokens) {
    if (/^20(2[0-9]|30)$/.test(tok)) {
      detectedYear = tok;
      continue;
    }

    const matchedMonth = BULAN_OPTIONS.find((b) => {
      const lowerLabel = b.label.toLowerCase();
      return lowerLabel === tok || (tok.length >= 3 && lowerLabel.startsWith(tok));
    });

    if (matchedMonth) {
      detectedMonth = matchedMonth.value;
      continue;
    }

    textTokens.push(tok);
  }

  return { month: detectedMonth, year: detectedYear, textTokens };
}

export const LaporanScreen: React.FC<LaporanScreenProps> = ({
  kelompokList,
  kegiatanList,
  dokumentasiList,
  reportProfil,
  onSaveReportProfil,
  onNavigateToKegiatan,
  onAddDokumentasi,
  onDeleteDokumentasi,
}) => {
  const [selectedBulan, setSelectedBulan] = useState<string>('11');
  const [selectedTahun, setSelectedTahun] = useState<string>('2026');
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const [selectedKegiatanId, setSelectedKegiatanId] = useState<string>('ALL');

  // Editable Profile / Signatory Settings for Official BPPSDMP Template
  const [showProfilForm, setShowProfilForm] = useState(false);
  const [profilDraft, setProfilDraft] = useState<LaporanProfilPenyuluh>(reportProfil);
  const [savingProfil, setSavingProfil] = useState(false);
  const [profilSavedMsg, setProfilSavedMsg] = useState('');

  useEffect(() => {
    setProfilDraft(reportProfil);
  }, [reportProfil]);

  // Upload Photo Documentation State
  const [fotoDataUrl, setFotoDataUrl] = useState<string>('');
  const [fotoKegiatanId, setFotoKegiatanId] = useState<string>('');
  const [fotoTanggal, setFotoTanggal] = useState<string>('2026-11-15');
  const [fotoJudul, setFotoJudul] = useState<string>('');
  const [fotoKeterangan, setFotoKeterangan] = useState<string>('');
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [photoSuccess, setPhotoSuccess] = useState('');

  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingDocx, setExportingDocx] = useState(false);

  const parsedKeyword = useMemo(() => parseMonthYearKeyword(searchKeyword), [searchKeyword]);

  const effectiveBulan = parsedKeyword.month ?? selectedBulan;
  const effectiveTahun = parsedKeyword.year ?? selectedTahun;

  const bulanLabel =
    effectiveBulan === 'ALL'
      ? 'Semua Bulan'
      : (BULAN_OPTIONS.find((b) => b.value === effectiveBulan)?.label ?? effectiveBulan);

  const bulanUpperLabel =
    effectiveBulan === 'ALL' ? 'BULANAN' : bulanLabel.toUpperCase();

  const tahunLabel = effectiveTahun === 'ALL' ? '2026' : effectiveTahun;
  const periodeLabel =
    effectiveBulan === 'ALL' && effectiveTahun === 'ALL'
      ? 'Seluruh Periode'
      : effectiveBulan === 'ALL'
        ? `Tahun ${tahunLabel}`
        : effectiveTahun === 'ALL'
          ? `Bulan ${bulanLabel}`
          : `${bulanLabel} ${tahunLabel}`;

  const getKelompokInfo = (id: string) => kelompokList.find((k) => k.id === id);

  const filteredKegiatanByPeriod = useMemo(() => {
    return kegiatanList
      .filter((k) => {
        const yearMatch = effectiveTahun === 'ALL' || k.tanggal.startsWith(effectiveTahun);
        const monthMatch =
          effectiveBulan === 'ALL' || k.tanggal.slice(5, 7) === effectiveBulan;
        if (!yearMatch || !monthMatch) return false;

        if (parsedKeyword.textTokens.length === 0) return true;
        const poktan = getKelompokInfo(k.kelompokId);
        const haystack = [
          k.tanggal,
          k.jenisKegiatan,
          k.materiDiseminasi ?? '',
          k.lokasi,
          k.uraian,
          poktan?.nama ?? '',
          poktan?.desa ?? '',
        ]
          .join(' ')
          .toLowerCase();

        return parsedKeyword.textTokens.every((t) => haystack.includes(t));
      })
      .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  }, [kegiatanList, effectiveBulan, effectiveTahun, parsedKeyword, kelompokList]);

  const displayedKegiatan = useMemo(() => {
    if (selectedKegiatanId === 'ALL') return filteredKegiatanByPeriod;
    const match = filteredKegiatanByPeriod.find((k) => k.id === selectedKegiatanId);
    return match ? [match] : filteredKegiatanByPeriod;
  }, [filteredKegiatanByPeriod, selectedKegiatanId]);

  const filteredDokumentasi = useMemo(() => {
    return dokumentasiList
      .filter((d) => {
        const yearMatch = effectiveTahun === 'ALL' || d.tanggal.startsWith(effectiveTahun);
        const monthMatch =
          effectiveBulan === 'ALL' || d.tanggal.slice(5, 7) === effectiveBulan;
        if (!yearMatch || !monthMatch) return false;

        if (parsedKeyword.textTokens.length === 0) return true;
        const haystack = `${d.judulKegiatan} ${d.keterangan} ${d.tanggal}`.toLowerCase();
        return parsedKeyword.textTokens.every((t) => haystack.includes(t));
      })
      .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  }, [dokumentasiList, effectiveBulan, effectiveTahun, parsedKeyword]);

  const activitySections = useMemo(
    () =>
      displayedKegiatan.map((item) =>
        buildActivityReportSections(item, kelompokList, profilDraft, filteredDokumentasi)
      ),
    [displayedKegiatan, kelompokList, profilDraft, filteredDokumentasi]
  );

  const unmatchedDocs = useMemo(
    () => getUnmatchedPeriodPhotos(filteredDokumentasi, activitySections),
    [filteredDokumentasi, activitySections]
  );

  const handleSearchChange = (val: string) => {
    setSearchKeyword(val);
    const parsed = parseMonthYearKeyword(val);
    if (parsed.month) setSelectedBulan(parsed.month);
    if (parsed.year) setSelectedTahun(parsed.year);
  };

  const handleSaveProfil = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfil(true);
    setProfilSavedMsg('');
    try {
      await onSaveReportProfil(profilDraft);
      setProfilSavedMsg('Identitas penyuluh dan koordinator laporan berhasil disimpan.');
    } finally {
      setSavingProfil(false);
    }
  };

  const handlePhotoFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError('');
    setPhotoSuccess('');
    setProcessingPhoto(true);
    try {
      const compressed = await compressImageToDataUrl(file);
      setFotoDataUrl(compressed);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Gagal memuat berkas foto.');
    } finally {
      setProcessingPhoto(false);
    }
  };

  const handleLinkedActivitySelect = (kegId: string) => {
    setFotoKegiatanId(kegId);
    if (kegId) {
      const found = kegiatanList.find((k) => k.id === kegId);
      if (found) {
        setFotoTanggal(found.tanggal);
        const poktan = getKelompokInfo(found.kelompokId);
        if (!fotoJudul.trim()) {
          setFotoJudul(
            `${found.materiDiseminasi || found.jenisKegiatan} — ${poktan?.nama ?? ''}`.slice(
              0,
              160
            )
          );
        }
      }
    }
  };

  const handleUploadDokumentasi = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhotoError('');
    setPhotoSuccess('');

    if (!fotoDataUrl) {
      setPhotoError('Silakan pilih berkas foto dokumentasi terlebih dahulu.');
      return;
    }
    if (!fotoTanggal || !fotoJudul.trim() || !fotoKeterangan.trim()) {
      setPhotoError('Harap isi Tanggal, Judul Kegiatan, dan Keterangan Dokumentasi.');
      return;
    }

    setUploadingPhoto(true);
    try {
      await onAddDokumentasi({
        kegiatanId: fotoKegiatanId || undefined,
        periode: fotoTanggal.slice(0, 7),
        tanggal: fotoTanggal,
        judulKegiatan: fotoJudul.trim(),
        keterangan: fotoKeterangan.trim(),
        fotoDataUrl,
      });

      setSelectedTahun(fotoTanggal.slice(0, 4));
      setSelectedBulan(fotoTanggal.slice(5, 7));

      setFotoDataUrl('');
      setFotoJudul('');
      setFotoKeterangan('');
      setFotoKegiatanId('');
      setPhotoSuccess(
        'Foto dokumentasi dan keterangan berhasil disimpan dan langsung masuk ke Lampiran 2 Laporan.'
      );
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Gagal menyimpan foto dokumentasi.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    setExportingPdf(true);
    try {
      await exportLaporanPDF({
        bulanUpperLabel,
        tahunLabel,
        periodeLabel,
        profil: profilDraft,
        kegiatanList: displayedKegiatan,
        kelompokList,
        dokumentasiList: filteredDokumentasi,
      });
    } finally {
      setExportingPdf(false);
    }
  };

  const handleDownloadDOCX = async () => {
    setExportingDocx(true);
    try {
      await exportLaporanDOCX({
        bulanUpperLabel,
        tahunLabel,
        periodeLabel,
        profil: profilDraft,
        kegiatanList: displayedKegiatan,
        kelompokList,
        dokumentasiList: filteredDokumentasi,
      });
    } finally {
      setExportingDocx(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Panel Pencarian Laporan & Filter Bulan/Tahun + Tombol Ekspor */}
      <div className="no-print bg-white border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 flex-1">
            <div className="sm:col-span-5 space-y-1">
              <label htmlFor="lap-search" className="block text-xs font-semibold text-slate-800">
                Pencarian Laporan (Bulan, Tahun, atau Materi)
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="lap-search"
                  type="text"
                  value={searchKeyword}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Contoh: Maret 2026, November, Gambas..."
                  className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-800"
                />
              </div>
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label htmlFor="lap-bulan" className="block text-xs font-semibold text-slate-800">
                Bulan
              </label>
              <select
                id="lap-bulan"
                value={effectiveBulan}
                onChange={(e) => {
                  setSelectedBulan(e.target.value);
                  setSearchKeyword('');
                  setSelectedKegiatanId('ALL');
                }}
                className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-emerald-800"
              >
                <option value="ALL">Semua Bulan</option>
                {BULAN_OPTIONS.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label htmlFor="lap-tahun" className="block text-xs font-semibold text-slate-800">
                Tahun
              </label>
              <select
                id="lap-tahun"
                value={effectiveTahun}
                onChange={(e) => {
                  setSelectedTahun(e.target.value);
                  setSearchKeyword('');
                  setSelectedKegiatanId('ALL');
                }}
                className="w-full px-3 py-2 text-xs sm:text-sm font-mono border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-emerald-800"
              >
                <option value="ALL">Semua</option>
                {TAHUN_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3 space-y-1">
              <label htmlFor="lap-keg" className="block text-xs font-semibold text-slate-800">
                Cakupan Kegiatan
              </label>
              <select
                id="lap-keg"
                value={selectedKegiatanId}
                onChange={(e) => setSelectedKegiatanId(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-emerald-800"
              >
                <option value="ALL">
                  Semua Kegiatan ({filteredKegiatanByPeriod.length})
                </option>
                {filteredKegiatanByPeriod.map((k) => (
                  <option key={k.id} value={k.id}>
                    {formatTanggalIndonesia(k.tanggal)} —{' '}
                    {(k.materiDiseminasi || k.jenisKegiatan).slice(0, 32)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Tombol Ekspor Resmi */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleDownloadPDF()}
              disabled={exportingPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>{exportingPdf ? 'Menyusun PDF...' : 'Unduh PDF'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadDOCX()}
              disabled={exportingDocx}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{exportingDocx ? 'Menyusun DOCX...' : 'Unduh DOCX'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Laporan</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
          <span>
            Format Aktif: <strong className="text-slate-900">Template Tugas Fungsi Penyuluh (BPPSDMP Kementan)</strong>{' '}
            · Periode <strong className="text-slate-900">{periodeLabel}</strong> ·{' '}
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {displayedKegiatan.length}
            </span>{' '}
            laporan kegiatan &{' '}
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {filteredDokumentasi.length}
            </span>{' '}
            foto dokumentasi
          </span>

          <div className="flex items-center gap-3">
            {searchKeyword && (
              <button
                type="button"
                onClick={() => setSearchKeyword('')}
                className="text-xs font-semibold text-emerald-800 hover:underline"
              >
                Reset Pencarian
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowProfilForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 hover:text-emerald-800"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>Identitas Penyuluh & Koordinator BPP</span>
              {showProfilForm ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Form Pengaturan Identitas Resmi Penyuluh & Penandatangan */}
        {showProfilForm && (
          <form
            onSubmit={(e) => void handleSaveProfil(e)}
            className="pt-4 border-t border-slate-200 space-y-4 bg-slate-50 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-display text-xs font-bold text-slate-900 uppercase">
                  Pengaturan Identitas Penyuluh, Dasar Pelaksanaan & Pejabat Penandatangan
                </h4>
                <p className="text-[11px] text-slate-500">
                  Data ini otomatis dipakai pada Sampul Laporan, Tabel Identitas (Poin 1–2), Sinopsis,
                  dan Tanda Tangan Pengesahan.
                </p>
              </div>
              {profilSavedMsg && (
                <span className="text-xs font-semibold text-emerald-800 inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  <span>{profilSavedMsg}</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-800">
                  Nama Penyuluh + Gelar
                </label>
                <input
                  type="text"
                  value={profilDraft.namaPenyuluh}
                  onChange={(e) =>
                    setProfilDraft({ ...profilDraft, namaPenyuluh: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 bg-white"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-800">
                  NIP Penyuluh
                </label>
                <input
                  type="text"
                  value={profilDraft.nipPenyuluh}
                  onChange={(e) =>
                    setProfilDraft({ ...profilDraft, nipPenyuluh: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 bg-white"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-800">
                  Pangkat / Golongan
                </label>
                <input
                  type="text"
                  value={profilDraft.pangkatGol}
                  onChange={(e) =>
                    setProfilDraft({ ...profilDraft, pangkatGol: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 bg-white"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-800">
                  Jabatan Fungsional
                </label>
                <input
                  type="text"
                  value={profilDraft.jabatan}
                  onChange={(e) => setProfilDraft({ ...profilDraft, jabatan: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-800">
                  Nama Koordinator BPP
                </label>
                <input
                  type="text"
                  value={profilDraft.koordinatorNama}
                  onChange={(e) =>
                    setProfilDraft({ ...profilDraft, koordinatorNama: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 bg-white"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-800">
                  NIP Koordinator BPP
                </label>
                <input
                  type="text"
                  value={profilDraft.koordinatorNip}
                  onChange={(e) =>
                    setProfilDraft({ ...profilDraft, koordinatorNip: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 bg-white"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-800">
                  Dasar Pelaksanaan
                </label>
                <input
                  type="text"
                  value={profilDraft.dasarPelaksanaan}
                  onChange={(e) =>
                    setProfilDraft({ ...profilDraft, dasarPelaksanaan: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 bg-white"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-800">
                  Tempat Penyusunan Sinopsis
                </label>
                <input
                  type="text"
                  value={profilDraft.tempatSinopsis}
                  onChange={(e) =>
                    setProfilDraft({ ...profilDraft, tempatSinopsis: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 bg-white"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingProfil}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingProfil ? 'Menyimpan...' : 'Simpan Profil Laporan'}</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Panel Upload Foto Dokumentasi untuk Laporan */}
      <div className="no-print bg-white border border-slate-200 p-5 space-y-4">
        <div className="pb-3 border-b border-slate-200">
          <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
            <Camera className="w-4 h-4 text-emerald-800" />
            <span>Unggah Foto Dokumentasi Kegiatan & Keterangan</span>
          </h3>
          <p className="text-xs text-slate-500">
            Pilih kegiatan terkait (atau tanggal kegiatan) dan isi keterangan agar foto otomatis
            terlampir pada bagian <strong>2. Dokumentasi / FOTO KEGIATAN</strong> di laporan resmi.
          </p>
        </div>

        {photoError && (
          <div className="p-3 border border-red-300 bg-red-50 text-xs text-red-800">
            {photoError}
          </div>
        )}

        {photoSuccess && (
          <div className="p-3 border border-emerald-300 bg-emerald-50 text-xs text-emerald-900 flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{photoSuccess}</span>
          </div>
        )}

        <form onSubmit={(e) => void handleUploadDokumentasi(e)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
            <div className="md:col-span-4 space-y-2">
              <label className="block text-xs font-semibold text-slate-800">
                Pilih Foto Dokumentasi (JPG / PNG)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => void handlePhotoFileSelect(e)}
                className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-slate-50 file:text-slate-800 hover:file:bg-slate-100"
              />
              {processingPhoto && (
                <div className="text-[11px] text-slate-500">Mengompres foto...</div>
              )}
              {fotoDataUrl ? (
                <img
                  src={fotoDataUrl}
                  alt="Pratinjau dokumentasi"
                  referrerPolicy="no-referrer"
                  className="w-full h-36 object-cover border border-slate-300"
                />
              ) : (
                <div className="w-full h-24 border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-[11px] text-slate-500">
                  Pratinjau foto akan muncul di sini
                </div>
              )}
            </div>

            <div className="md:col-span-8 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label htmlFor="dok-keg" className="block text-xs font-semibold text-slate-800">
                    Tautkan ke Kegiatan (Opsional)
                  </label>
                  <select
                    id="dok-keg"
                    value={fotoKegiatanId}
                    onChange={(e) => handleLinkedActivitySelect(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 bg-white focus:outline-none focus:border-emerald-800"
                  >
                    <option value="">Otomatis cocokkan berdasarkan tanggal foto</option>
                    {kegiatanList.map((k) => (
                      <option key={k.id} value={k.id}>
                        {formatTanggalIndonesia(k.tanggal)} —{' '}
                        {(k.materiDiseminasi || k.jenisKegiatan).slice(0, 48)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="dok-tanggal"
                    className="block text-xs font-semibold text-slate-800"
                  >
                    Tanggal Foto
                  </label>
                  <input
                    id="dok-tanggal"
                    type="date"
                    value={fotoTanggal}
                    onChange={(e) => setFotoTanggal(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 bg-white focus:outline-none focus:border-emerald-800"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="dok-judul" className="block text-xs font-semibold text-slate-800">
                  Judul Kegiatan / Kelompok Tani
                </label>
                <input
                  id="dok-judul"
                  type="text"
                  value={fotoJudul}
                  onChange={(e) => setFotoJudul(e.target.value)}
                  placeholder="Contoh: Anjangsana Poktan Sepakat Desa Tumpok Ladang"
                  className="w-full px-3 py-2 text-xs border border-slate-300 bg-white focus:outline-none focus:border-emerald-800"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="dok-ket" className="block text-xs font-semibold text-slate-800">
                  Keterangan Dokumentasi
                </label>
                <textarea
                  id="dok-ket"
                  rows={2}
                  value={fotoKeterangan}
                  onChange={(e) => setFotoKeterangan(e.target.value)}
                  placeholder="Contoh: Selasa, 03 Maret 2026 · Penanaman sayuran gambas di kebun KWT Bunga Melati, Desa Tumpok Ladang, Kec. Kaway XVI"
                  className="w-full px-3 py-2 text-xs border border-slate-300 bg-white focus:outline-none focus:border-emerald-800"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={uploadingPhoto || processingPhoto}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 transition-colors disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {uploadingPhoto ? 'Menyimpan ke Laporan...' : 'Simpan Foto ke Laporan'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>

      {/* ===================================================================== */}
      {/* DOKUMEN RESMI PEMERINTAH (EXACT MATCH TEMPLATE BPPSDMP KEMENTAN PDF)  */}
      {/* ===================================================================== */}
      <div className="print-only-container space-y-6">
        {/* HALAMAN 1: SAMPUL RESMI (COVER PAGE) */}
        <div className="bg-white border border-slate-400 px-8 py-14 sm:px-14 sm:py-20 flex flex-col items-center justify-between min-h-[760px] text-center text-slate-900">
          <div className="space-y-1.5 font-bold text-base sm:text-lg tracking-wide uppercase">
            <div>LAPORAN PELAKSANAAN {bulanUpperLabel}</div>
            <div>TUGAS FUNGSI PENYULUH PERTANIAN</div>
          </div>

          <div className="my-10">
            <KementanLogo className="w-36 h-36 sm:w-44 sm:h-44 mx-auto" />
          </div>

          <div className="space-y-1 font-bold text-sm sm:text-base uppercase">
            <div>OLEH</div>
            <div>{profilDraft.namaPenyuluh}</div>
            <div className="font-mono">NIP. {profilDraft.nipPenyuluh}</div>
            <div>{profilDraft.jabatan}</div>
          </div>

          <div className="mt-16 space-y-1 font-bold text-sm sm:text-base uppercase">
            <div>{profilDraft.instansiPusat}</div>
            <div>{profilDraft.instansiKementerian}</div>
            <div>TAHUN {tahunLabel}</div>
          </div>
        </div>

        {/* PESAN BILA BELUM ADA KEGIATAN PADA PERIODE INI */}
        {activitySections.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-300 py-12 px-6 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-800">
              Belum ada kegiatan diseminasi tercatat pada periode {periodeLabel}.
            </p>
            <p className="text-xs text-slate-500">
              Pilih bulan/tahun lain melalui filter di atas, atau catat kegiatan penyuluhan baru.
            </p>
            <button
              type="button"
              onClick={onNavigateToKegiatan}
              className="no-print text-xs font-semibold text-emerald-800 underline underline-offset-2 pt-1"
            >
              Buka Halaman Pencatatan Kegiatan
            </button>
          </div>
        ) : (
          activitySections.map((sec, idx) => (
            <div
              key={sec.kegiatan.id}
              className="bg-white border border-slate-400 p-6 sm:p-12 space-y-8 text-slate-900 break-before-page"
            >
              {/* Indikator Urutan Kegiatan (hanya di tampilan layar) */}
              <div className="no-print pb-2 border-b border-slate-200 flex items-center justify-between text-[11px] font-mono text-slate-500">
                <span>
                  BERKAS KEGIATAN #{idx + 1} · {formatTanggalIndonesia(sec.kegiatan.tanggal)}
                </span>
                <span>{sec.poktanNama}</span>
              </div>

              {/* LEMBAR IDENTITAS KEGIATAN (TABEL 1-5) + PENGESAHAN */}
              <div className="space-y-6">
                <h3 className="text-center font-bold text-sm sm:text-base uppercase">
                  KEGIATAN DISEMINASI MATERI, INOVASI DAN INFORMASI PERTANIAN
                </h3>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border border-slate-700 text-xs sm:text-sm">
                    <tbody>
                      <tr className="border-b border-slate-700">
                        <td className="w-8 py-1.5 px-2 text-center border-r border-slate-700">1</td>
                        <td className="w-8 py-1.5 px-2 text-center border-r border-slate-700" />
                        <td className="w-48 py-1.5 px-2.5 border-r border-slate-700 font-medium">
                          Penyuluh Pertanian
                        </td>
                        <td className="w-6 py-1.5 px-2 text-center border-r border-slate-700" />
                        <td className="py-1.5 px-2.5" />
                      </tr>
                      <tr className="border-b border-slate-700">
                        <td className="py-1.5 px-2 border-r border-slate-700" />
                        <td className="py-1.5 px-2 text-center border-r border-slate-700">a</td>
                        <td className="py-1.5 px-2.5 border-r border-slate-700">Nama/NIP</td>
                        <td className="py-1.5 px-2 text-center border-r border-slate-700">:</td>
                        <td className="py-1.5 px-2.5">
                          {profilDraft.namaPenyuluh} / {profilDraft.nipPenyuluh}
                        </td>
                      </tr>
                      <tr className="border-b border-slate-700">
                        <td className="py-1.5 px-2 border-r border-slate-700" />
                        <td className="py-1.5 px-2 text-center border-r border-slate-700">b</td>
                        <td className="py-1.5 px-2.5 border-r border-slate-700">Pangkat/Gol</td>
                        <td className="py-1.5 px-2 text-center border-r border-slate-700">:</td>
                        <td className="py-1.5 px-2.5">{profilDraft.pangkatGol}</td>
                      </tr>
                      <tr className="border-b border-slate-700">
                        <td className="py-1.5 px-2 border-r border-slate-700" />
                        <td className="py-1.5 px-2 text-center border-r border-slate-700">c</td>
                        <td className="py-1.5 px-2.5 border-r border-slate-700">Jabatan</td>
                        <td className="py-1.5 px-2 text-center border-r border-slate-700">:</td>
                        <td className="py-1.5 px-2.5">{profilDraft.jabatan}</td>
                      </tr>
                      <tr className="border-b border-slate-700">
                        <td className="py-1.5 px-2 text-center border-r border-slate-700">2</td>
                        <td className="py-1.5 px-2 border-r border-slate-700" />
                        <td className="py-1.5 px-2.5 border-r border-slate-700">
                          Dasar Pelaksanaan
                        </td>
                        <td className="py-1.5 px-2 text-center border-r border-slate-700">:</td>
                        <td className="py-1.5 px-2.5">{profilDraft.dasarPelaksanaan}</td>
                      </tr>
                      <tr className="border-b border-slate-700">
                        <td className="py-1.5 px-2 text-center border-r border-slate-700">3</td>
                        <td className="py-1.5 px-2 border-r border-slate-700" />
                        <td className="py-1.5 px-2.5 border-r border-slate-700">
                          Materi Diseminasi
                        </td>
                        <td className="py-1.5 px-2 text-center border-r border-slate-700">:</td>
                        <td className="py-1.5 px-2.5 font-medium">{sec.materiJudul}</td>
                      </tr>
                      <tr className="border-b border-slate-700">
                        <td className="py-1.5 px-2 text-center border-r border-slate-700">4</td>
                        <td className="py-1.5 px-2 border-r border-slate-700" />
                        <td className="py-1.5 px-2.5 border-r border-slate-700 font-medium">
                          Pelaksanaan Kegiatan
                        </td>
                        <td className="py-1.5 px-2 text-center border-r border-slate-700" />
                        <td className="py-1.5 px-2.5" />
                      </tr>
                      <tr className="border-b border-slate-700">
                        <td className="py-1.5 px-2 border-r border-slate-700" />
                        <td className="py-1.5 px-2 text-center border-r border-slate-700">a</td>
                        <td className="py-1.5 px-2.5 border-r border-slate-700">
                          Waktu Pelaksanaan
                        </td>
                        <td className="py-1.5 px-2 text-center border-r border-slate-700">:</td>
                        <td className="py-1.5 px-2.5">{sec.waktuPelaksanaanLengkap}</td>
                      </tr>
                      <tr className="border-b border-slate-700">
                        <td className="py-1.5 px-2 border-r border-slate-700" />
                        <td className="py-1.5 px-2 text-center border-r border-slate-700">b</td>
                        <td className="py-1.5 px-2.5 border-r border-slate-700">Tempat/Lokasi</td>
                        <td className="py-1.5 px-2 text-center border-r border-slate-700">:</td>
                        <td className="py-1.5 px-2.5">{sec.tempatLokasiLengkap}</td>
                      </tr>
                      <tr className="border-b border-slate-700">
                        <td className="py-1.5 px-2 border-r border-slate-700" />
                        <td className="py-1.5 px-2 text-center border-r border-slate-700">c</td>
                        <td className="py-1.5 px-2.5 border-r border-slate-700">Metode</td>
                        <td className="py-1.5 px-2 text-center border-r border-slate-700">:</td>
                        <td className="py-1.5 px-2.5">{sec.kegiatan.jenisKegiatan}</td>
                      </tr>
                      <tr className="border-b border-slate-700">
                        <td className="py-1.5 px-2 border-r border-slate-700" />
                        <td className="py-1.5 px-2 text-center border-r border-slate-700">d</td>
                        <td className="py-1.5 px-2.5 border-r border-slate-700">Peserta</td>
                        <td className="py-1.5 px-2 text-center border-r border-slate-700">:</td>
                        <td className="py-1.5 px-2.5">{sec.kegiatan.jumlahPeserta} Orang</td>
                      </tr>
                      <tr>
                        <td className="py-1.5 px-2 text-center border-r border-slate-700">5</td>
                        <td className="py-1.5 px-2 border-r border-slate-700" />
                        <td className="py-1.5 px-2.5 border-r border-slate-700">Hasil Kegiatan</td>
                        <td className="py-1.5 px-2 text-center border-r border-slate-700">:</td>
                        <td className="py-1.5 px-2.5">Terlampir</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Blok Pengesahan Koordinator BPP & Penyuluh */}
                <div className="pt-6 grid grid-cols-1 sm:grid-cols-2 gap-8 text-xs sm:text-sm px-2 sm:px-6">
                  <div>
                    <div>Mengetahui</div>
                    <div>Koordinator {profilDraft.unitKerja}</div>
                    <div className="h-16" />
                    <div className="font-semibold">{profilDraft.koordinatorNama}</div>
                    <div>NIP. {profilDraft.koordinatorNip}</div>
                  </div>
                  <div className="sm:pl-12">
                    <div>{sec.bulanTahunLabel}</div>
                    <div>Penyuluh Pertanian</div>
                    <div className="h-16" />
                    <div className="font-semibold">{profilDraft.namaPenyuluh}</div>
                    <div>NIP. {profilDraft.nipPenyuluh}</div>
                  </div>
                </div>
              </div>

              {/* KATA PENGANTAR */}
              <div className="pt-8 border-t border-slate-200 space-y-3">
                <h4 className="text-center font-bold text-sm uppercase">KATA PENGANTAR</h4>
                <p className="text-xs sm:text-sm leading-relaxed text-justify indent-8">
                  {sec.kataPengantar}
                </p>
              </div>

              {/* PENDAHULUAN */}
              <div className="pt-6 border-t border-slate-200 space-y-4">
                <h4 className="text-center font-bold text-sm uppercase">PENDAHULUAN</h4>
                <div className="space-y-2">
                  <div className="font-bold text-xs sm:text-sm">Latar Belakang</div>
                  {sec.latarBelakangParagraf.map((para, pIdx) => (
                    <p
                      key={pIdx}
                      className="text-xs sm:text-sm leading-relaxed text-justify indent-8"
                    >
                      {para}
                    </p>
                  ))}
                </div>
                <div className="space-y-2">
                  <div className="font-bold text-xs sm:text-sm">Tujuan</div>
                  <ol className="list-decimal pl-6 space-y-1 text-xs sm:text-sm">
                    {sec.tujuanList.map((t, tIdx) => (
                      <li key={tIdx}>{t}</li>
                    ))}
                  </ol>
                </div>
              </div>

              {/* MATERI DISEMINASI INFORMASI PERTANIAN */}
              <div className="pt-6 border-t border-slate-200 space-y-3">
                <h4 className="text-center font-bold text-sm uppercase">
                  MATERI DISEMINASI INFORMASI PERTANIAN
                </h4>
                <div className="font-bold text-xs sm:text-sm">{sec.materiJudul}</div>
                {sec.materiParagraf.map((para, mIdx) => (
                  <p
                    key={mIdx}
                    className="text-xs sm:text-sm leading-relaxed text-justify indent-8"
                  >
                    {para}
                  </p>
                ))}
              </div>

              {/* PELAKSANAAN KEGIATAN & HASIL KEGIATAN */}
              <div className="pt-6 border-t border-slate-200 space-y-4">
                <h4 className="text-center font-bold text-sm uppercase">PELAKSANAAN KEGIATAN</h4>
                <div className="space-y-1.5">
                  <div className="font-bold text-xs sm:text-sm">Waktu dan Tempat</div>
                  {sec.pelaksanaanWaktuTempat.map((p, i) => (
                    <p key={i} className="text-xs sm:text-sm leading-relaxed indent-8">
                      {p}
                    </p>
                  ))}
                </div>
                <div className="space-y-1.5">
                  <div className="font-bold text-xs sm:text-sm">Sasaran dan Jumlah Peserta</div>
                  {sec.pelaksanaanSasaranPeserta.map((p, i) => (
                    <p key={i} className="text-xs sm:text-sm leading-relaxed indent-8">
                      {p}
                    </p>
                  ))}
                </div>
                <div className="space-y-1.5">
                  <div className="font-bold text-xs sm:text-sm">Metoda dan Media</div>
                  {sec.pelaksanaanMetodaMedia.map((p, i) => (
                    <p key={i} className="text-xs sm:text-sm leading-relaxed indent-8">
                      {p}
                    </p>
                  ))}
                </div>

                <div className="pt-4 space-y-2">
                  <h4 className="text-center font-bold text-sm uppercase">HASIL KEGIATAN</h4>
                  <p className="text-xs sm:text-sm leading-relaxed text-justify indent-8">
                    {sec.hasilParagraf}
                  </p>
                </div>
              </div>

              {/* LAMPIRAN: 1. SINOPSIS & 2. FOTO KEGIATAN */}
              <div className="pt-6 border-t border-slate-200 space-y-5">
                <div className="space-y-1 font-bold text-xs sm:text-sm">
                  <div>LAMPIRAN</div>
                  <div>1. Media penyuluhan</div>
                </div>

                <h4 className="text-center font-bold text-sm uppercase">SINOPSIS</h4>

                <div className="font-bold text-xs sm:text-sm">Judul : {sec.materiJudul}</div>

                <div className="space-y-2">
                  <div className="font-bold underline text-xs sm:text-sm">Bagian Awal</div>
                  <p className="text-xs sm:text-sm leading-relaxed text-justify indent-8">
                    {sec.sinopsisBagianAwal}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="font-bold underline text-xs sm:text-sm">Bagian Utama</div>
                  {sec.sinopsisBagianUtama.map((p, i) => (
                    <p
                      key={i}
                      className="text-xs sm:text-sm leading-relaxed text-justify indent-8"
                    >
                      {p}
                    </p>
                  ))}
                </div>

                <div className="space-y-2">
                  <div className="font-bold underline text-xs sm:text-sm">Bagian Akhir</div>
                  <p className="text-xs sm:text-sm leading-relaxed text-justify indent-8">
                    {sec.sinopsisBagianAkhir}
                  </p>
                </div>

                <div className="pt-4 flex justify-end text-xs sm:text-sm">
                  <div className="w-60 text-left">
                    <div>
                      {profilDraft.tempatSinopsis}, {sec.tahunLabel}
                    </div>
                    <div>Penyusun Sinopsis</div>
                    <div className="h-14" />
                    <div className="font-bold underline uppercase">
                      {profilDraft.namaPenyuluh}
                    </div>
                  </div>
                </div>

                {/* 2. FOTO KEGIATAN */}
                <div className="pt-6 border-t border-slate-200 space-y-4">
                  <div className="font-bold text-xs sm:text-sm">
                    2. Dokumentasi / FOTO KEGIATAN
                  </div>

                  {sec.attachedPhotos.length === 0 ? (
                    <div className="border border-dashed border-slate-300 py-5 px-4 text-center text-xs text-slate-500">
                      Belum ada foto dokumentasi untuk tanggal {formatTanggalIndonesia(sec.kegiatan.tanggal)}.
                      Unggah foto melalui formulir di atas dan pilih tanggal kegiatan ini agar langsung tampil.
                    </div>
                  ) : (
                    <div className="space-y-5">
                      {sec.attachedPhotos.map((dok) => (
                        <div key={dok.id} className="space-y-2 border border-slate-300 p-3">
                          <img
                            src={dok.fotoDataUrl}
                            alt={dok.judulKegiatan}
                            referrerPolicy="no-referrer"
                            className="w-full max-h-96 object-cover border border-slate-200"
                          />
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="space-y-0.5 text-xs">
                              <div className="font-bold text-slate-900">
                                {formatTanggalIndonesia(dok.tanggal)} — {dok.judulKegiatan}
                              </div>
                              <p className="text-slate-700">{dok.keterangan}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => void onDeleteDokumentasi(dok.id)}
                              className="no-print inline-flex items-center gap-1 text-[11px] text-red-700 hover:text-red-900"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Hapus Foto</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}

        {/* LAMPIRAN FOTO TAMBAHAN PERIODE YANG BELUM TERKAIT KEGIATAN SPESIFIK */}
        {unmatchedDocs.length > 0 && (
          <div className="bg-white border border-slate-400 p-6 sm:p-12 space-y-5 text-slate-900 break-before-page">
            <h4 className="text-center font-bold text-sm uppercase">
              LAMPIRAN DOKUMENTASI FOTO KEGIATAN ({periodeLabel.toUpperCase()})
            </h4>
            <div className="space-y-5">
              {unmatchedDocs.map((dok) => (
                <div key={dok.id} className="space-y-2 border border-slate-300 p-3">
                  <img
                    src={dok.fotoDataUrl}
                    alt={dok.judulKegiatan}
                    referrerPolicy="no-referrer"
                    className="w-full max-h-96 object-cover border border-slate-200"
                  />
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5 text-xs">
                      <div className="font-bold text-slate-900">
                        {formatTanggalIndonesia(dok.tanggal)} — {dok.judulKegiatan}
                      </div>
                      <p className="text-slate-700">{dok.keterangan}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onDeleteDokumentasi(dok.id)}
                      className="no-print inline-flex items-center gap-1 text-[11px] text-red-700 hover:text-red-900"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Hapus Foto</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
