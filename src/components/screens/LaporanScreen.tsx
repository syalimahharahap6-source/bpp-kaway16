import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  FileDown,
  FileText,
  ImagePlus,
  Printer,
  RotateCcw,
  Save,
  Search,
  Settings2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  DokumentasiFoto,
  KegiatanPenyuluhan,
  KelompokTani,
  LaporanProfilPenyuluh,
} from '../../types';
import { BULAN_OPTIONS, formatNipDisplay, formatTanggalIndonesia } from '../../data/mockWireframeData';
import { compressImageToDataUrl, compressLogoToDataUrl } from '../../utils/imageCompressor';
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
  initialSearchKeyword?: string;
  onConsumeInitialSearch?: () => void;
  initialSelection?: { bulan: string; tahun: string; kegiatanId: string } | null;
  onConsumeInitialSelection?: () => void;
}

const TAHUN_OPTIONS = ['2024', '2025', '2026', '2027'];

const MONTH_ALIASES: Record<string, string> = {
  jan: '01',
  januari: '01',
  feb: '02',
  peb: '02',
  februari: '02',
  mar: '03',
  maret: '03',
  apr: '04',
  april: '04',
  mei: '05',
  jun: '06',
  juni: '06',
  jul: '07',
  juli: '07',
  agu: '08',
  agt: '08',
  ags: '08',
  agustus: '08',
  sep: '09',
  sept: '09',
  september: '09',
  okt: '10',
  oktober: '10',
  nov: '11',
  nop: '11',
  november: '11',
  des: '12',
  desember: '12',
};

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
    // Format YYYY-MM atau YYYY/MM
    const ymMatch = tok.match(/^(20\d{2})[-/](0?[1-9]|1[0-2])$/);
    if (ymMatch) {
      detectedYear = ymMatch[1];
      detectedMonth = ymMatch[2].padStart(2, '0');
      continue;
    }

    // Format MM-YYYY atau MM/YYYY
    const myMatch = tok.match(/^(0?[1-9]|1[0-2])[-/](20\d{2})$/);
    if (myMatch) {
      detectedMonth = myMatch[1].padStart(2, '0');
      detectedYear = myMatch[2];
      continue;
    }

    // Tahun 4 digit (2015-2035)
    if (/^20[1-3]\d$/.test(tok)) {
      detectedYear = tok;
      continue;
    }

    // Nama bulan penuh / singkatan
    if (MONTH_ALIASES[tok]) {
      detectedMonth = MONTH_ALIASES[tok];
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
  initialSearchKeyword,
  onConsumeInitialSearch,
  initialSelection,
  onConsumeInitialSelection,
}) => {
  const [selectedBulan, setSelectedBulan] = useState<string>('11');
  const [selectedTahun, setSelectedTahun] = useState<string>('2026');
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const [selectedKegiatanId, setSelectedKegiatanId] = useState<string>('ALL');
  const previewContainerRef = React.useRef<HTMLDivElement | null>(null);
  const photoFileInputRef = React.useRef<HTMLInputElement | null>(null);
  const logoFileInputRef = React.useRef<HTMLInputElement | null>(null);
  const justUploadedRef = React.useRef<boolean>(false);

  // Editable Profile / Signatory Settings for Official BPPSDMP Template
  const [showProfilForm, setShowProfilForm] = useState(false);
  const [profilDraft, setProfilDraft] = useState<LaporanProfilPenyuluh>(reportProfil);
  const [savingProfil, setSavingProfil] = useState(false);
  const [profilSavedMsg, setProfilSavedMsg] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoStatusMsg, setLogoStatusMsg] = useState('');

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
        const linkedDocs = dokumentasiList.filter(
          (d) => d.kegiatanId === k.id || d.tanggal === k.tanggal
        );
        const kMonth = BULAN_OPTIONS.find((b) => b.value === k.tanggal.slice(5, 7))?.label ?? '';
        const haystack = [
          k.tanggal,
          formatTanggalIndonesia(k.tanggal),
          kMonth,
          k.tanggal.slice(0, 4),
          k.jenisKegiatan,
          k.materiDiseminasi ?? '',
          k.mediaPenyuluhan ?? '',
          k.lokasi,
          k.uraian,
          k.hasilKegiatan ?? '',
          poktan?.nama ?? '',
          poktan?.desa ?? '',
          poktan?.komoditas ?? '',
          poktan?.ketua ?? '',
          ...linkedDocs.map((d) => `${d.judulKegiatan} ${d.keterangan}`),
        ]
          .join(' ')
          .toLowerCase();

        return parsedKeyword.textTokens.every((t) => haystack.includes(t));
      })
      .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  }, [kegiatanList, effectiveBulan, effectiveTahun, parsedKeyword, kelompokList, dokumentasiList]);

  const bulanLabel =
    effectiveBulan === 'ALL'
      ? 'Semua Bulan'
      : (BULAN_OPTIONS.find((b) => b.value === effectiveBulan)?.label ?? effectiveBulan);

  const bulanUpperLabel =
    effectiveBulan === 'ALL' ? 'BULANAN' : bulanLabel.toUpperCase();

  const tahunLabel =
    effectiveTahun === 'ALL'
      ? (filteredKegiatanByPeriod[0]?.tanggal.slice(0, 4) ?? String(new Date().getFullYear()))
      : effectiveTahun;

  const periodeLabel =
    effectiveBulan === 'ALL' && effectiveTahun === 'ALL'
      ? 'Seluruh Periode'
      : effectiveBulan === 'ALL'
        ? `Tahun ${tahunLabel}`
        : effectiveTahun === 'ALL'
          ? `Bulan ${bulanLabel}`
          : `${bulanLabel} ${tahunLabel}`;

  const displayedKegiatan = useMemo(() => {
    if (selectedKegiatanId === 'ALL') return filteredKegiatanByPeriod;
    const match = filteredKegiatanByPeriod.find((k) => k.id === selectedKegiatanId);
    return match ? [match] : filteredKegiatanByPeriod;
  }, [filteredKegiatanByPeriod, selectedKegiatanId]);

  const filteredDokumentasi = useMemo(() => {
    return dokumentasiList
      .filter((d) => {
        const docDate = d.tanggal || (d.periode ? `${d.periode}-01` : '');
        const docMonth = d.periode ? d.periode.slice(5, 7) : docDate.slice(5, 7);
        const docYear = d.periode ? d.periode.slice(0, 4) : docDate.slice(0, 4);
        const yearMatch =
          effectiveTahun === 'ALL' ||
          docDate.startsWith(effectiveTahun) ||
          docYear === effectiveTahun;
        const monthMatch =
          effectiveBulan === 'ALL' ||
          docDate.slice(5, 7) === effectiveBulan ||
          docMonth === effectiveBulan;
        if (!yearMatch || !monthMatch) return false;

        if (parsedKeyword.textTokens.length === 0) return true;
        const linkedKegiatan = kegiatanList.find(
          (k) => k.id === d.kegiatanId || k.tanggal === d.tanggal
        );
        const linkedPoktan = linkedKegiatan ? getKelompokInfo(linkedKegiatan.kelompokId) : undefined;
        const dMonth = BULAN_OPTIONS.find((b) => b.value === d.tanggal.slice(5, 7))?.label ?? '';
        const haystack = [
          d.judulKegiatan,
          d.keterangan,
          d.tanggal,
          formatTanggalIndonesia(d.tanggal),
          dMonth,
          linkedKegiatan?.materiDiseminasi ?? '',
          linkedKegiatan?.jenisKegiatan ?? '',
          linkedKegiatan?.lokasi ?? '',
          linkedPoktan?.nama ?? '',
          linkedPoktan?.desa ?? '',
        ]
          .join(' ')
          .toLowerCase();
        return parsedKeyword.textTokens.every((t) => haystack.includes(t));
      })
      .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  }, [dokumentasiList, effectiveBulan, effectiveTahun, parsedKeyword, kegiatanList, kelompokList]);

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

  const applyKeywordToPeriod = (val: string) => {
    setSearchKeyword(val);
    setSelectedKegiatanId('ALL');
    const parsed = parseMonthYearKeyword(val);
    if (parsed.month && parsed.year) {
      setSelectedBulan(parsed.month);
      setSelectedTahun(parsed.year);
    } else if (parsed.month) {
      setSelectedBulan(parsed.month);
    } else if (parsed.year) {
      setSelectedBulan('ALL');
      setSelectedTahun(parsed.year);
    } else if (parsed.textTokens.length > 0) {
      // Cari kata kunci di seluruh bulan dan tahun agar hasil dari bulan mana pun langsung ditemukan
      setSelectedBulan('ALL');
      setSelectedTahun('ALL');
    }
  };

  useEffect(() => {
    if (initialSearchKeyword && initialSearchKeyword.trim()) {
      applyKeywordToPeriod(initialSearchKeyword);
      onConsumeInitialSearch?.();
    }
  }, [initialSearchKeyword, onConsumeInitialSearch]);

  useEffect(() => {
    if (initialSelection) {
      setSearchKeyword('');
      setSelectedBulan(initialSelection.bulan);
      setSelectedTahun(initialSelection.tahun);
      setSelectedKegiatanId(initialSelection.kegiatanId);
      onConsumeInitialSelection?.();
      window.setTimeout(() => {
        previewContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    }
  }, [initialSelection, onConsumeInitialSelection]);

  // Saat berpindah bulan/tahun laporan, pastikan formulir upload foto ikut menyesuaikan ke periode aktif
  // dan tidak menyisakan berkas atau tanggal dari bulan sebelumnya.
  useEffect(() => {
    const targetYear = effectiveTahun === 'ALL' ? String(new Date().getFullYear()) : effectiveTahun;
    const targetMonth = effectiveBulan === 'ALL' ? fotoTanggal.slice(5, 7) || '11' : effectiveBulan;
    const targetPrefix = `${targetYear}-${targetMonth}`;

    if (effectiveBulan !== 'ALL' && !fotoTanggal.startsWith(targetPrefix)) {
      const firstActivityInPeriod = filteredKegiatanByPeriod[0]?.tanggal;
      setFotoTanggal(
        firstActivityInPeriod && firstActivityInPeriod.startsWith(targetPrefix)
          ? firstActivityInPeriod
          : `${targetPrefix}-01`
      );
    }

    if (fotoKegiatanId) {
      const linkedStillInPeriod = filteredKegiatanByPeriod.some((k) => k.id === fotoKegiatanId);
      if (!linkedStillInPeriod) {
        setFotoKegiatanId('');
      }
    }

    // Kosongkan draf unggahan jika pindah bulan agar foto bulan lalu tidak terasa "menempel"
    setFotoDataUrl('');
    setFotoJudul('');
    setFotoKeterangan('');
    setPhotoError('');
    if (justUploadedRef.current) {
      justUploadedRef.current = false;
    } else {
      setPhotoSuccess('');
    }
    if (photoFileInputRef.current) {
      photoFileInputRef.current.value = '';
    }
  }, [effectiveBulan, effectiveTahun]);

  const handleSearchChange = (val: string) => {
    applyKeywordToPeriod(val);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applyKeywordToPeriod(searchKeyword);
    previewContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleResetSearch = () => {
    setSearchKeyword('');
    setSelectedBulan('ALL');
    setSelectedTahun('ALL');
    setSelectedKegiatanId('ALL');
  };

  const handleSaveProfil = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfil(true);
    setProfilSavedMsg('');
    const normalizedProfil: LaporanProfilPenyuluh = {
      ...profilDraft,
      nipPenyuluh: formatNipDisplay(profilDraft.nipPenyuluh),
      koordinatorNip: formatNipDisplay(profilDraft.koordinatorNip),
    };
    setProfilDraft(normalizedProfil);
    try {
      await onSaveReportProfil(normalizedProfil);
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

  const handleLogoFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    setLogoStatusMsg('');
    try {
      const compressedLogo = await compressLogoToDataUrl(file);
      const updated = { ...profilDraft, logoDataUrl: compressedLogo };
      setProfilDraft(updated);
      await onSaveReportProfil(updated);
      setLogoStatusMsg('Logo sampul laporan berhasil diperbarui.');
    } catch (err) {
      setLogoStatusMsg(err instanceof Error ? err.message : 'Gagal mengganti logo laporan.');
    } finally {
      setUploadingLogo(false);
      if (logoFileInputRef.current) {
        logoFileInputRef.current.value = '';
      }
    }
  };

  const handleResetDefaultLogo = async () => {
    setUploadingLogo(true);
    setLogoStatusMsg('');
    try {
      const updated = { ...profilDraft, logoDataUrl: '' };
      setProfilDraft(updated);
      await onSaveReportProfil(updated);
      setLogoStatusMsg('Logo dikembalikan ke Lambang Kementan standar.');
    } finally {
      setUploadingLogo(false);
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

      justUploadedRef.current = true;
      setSelectedTahun(fotoTanggal.slice(0, 4));
      setSelectedBulan(fotoTanggal.slice(5, 7));

      setFotoDataUrl('');
      setFotoJudul('');
      setFotoKeterangan('');
      setFotoKegiatanId('');
      if (photoFileInputRef.current) {
        photoFileInputRef.current.value = '';
      }
      setPhotoSuccess(
        'Foto dokumentasi dan keterangan berhasil disimpan khusus untuk periode ' +
          `${BULAN_OPTIONS.find((b) => b.value === fotoTanggal.slice(5, 7))?.label ?? fotoTanggal.slice(5, 7)} ${fotoTanggal.slice(0, 4)}.`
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
            <form onSubmit={handleSearchSubmit} className="sm:col-span-5 space-y-1">
              <label htmlFor="lap-search" className="block text-xs font-semibold text-slate-800">
                Pencarian Laporan (Kata Kunci, Bulan, atau Tahun)
              </label>
              <div className="flex items-stretch">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="lap-search"
                    type="text"
                    value={searchKeyword}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    placeholder="Ketik kata kunci: Gambas, Panen, Maret 2026..."
                    className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm rounded-l-lg border border-r-0 border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-800"
                  />
                  {searchKeyword && (
                    <button
                      type="button"
                      onClick={handleResetSearch}
                      aria-label="Hapus kata kunci pencarian"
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
              </div>
            </form>

            <div className="sm:col-span-2 space-y-1">
              <label htmlFor="lap-bulan" className="block text-xs font-semibold text-slate-800">
                Bulan
              </label>
              <select
                id="lap-bulan"
                value={effectiveBulan}
                onChange={(e) => {
                  setSelectedBulan(e.target.value);
                  setSelectedKegiatanId('ALL');
                  if (parsedKeyword.month) {
                    setSearchKeyword(parsedKeyword.textTokens.join(' '));
                  }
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
                  setSelectedKegiatanId('ALL');
                  if (parsedKeyword.year) {
                    setSearchKeyword(parsedKeyword.textTokens.join(' '));
                  }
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
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 shadow-xs hover:shadow-sm transition-all whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>{exportingPdf ? 'Menyusun PDF...' : 'Unduh PDF'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadDOCX()}
              disabled={exportingDocx}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 shadow-xs hover:shadow-sm transition-all whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{exportingDocx ? 'Menyusun DOCX...' : 'Unduh DOCX'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white rounded-lg bg-emerald-800 hover:bg-emerald-900 shadow-sm hover:shadow transition-all whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Laporan</span>
            </button>
          </div>
        </div>

        {/* Ringkasan Hasil Pencarian Kata Kunci */}
        {searchKeyword.trim() && (
          <div className="border border-emerald-200 bg-emerald-50/70 p-3 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-emerald-950">
                Hasil pencarian kata kunci{' '}
                <strong className="font-semibold">&ldquo;{searchKeyword.trim()}&rdquo;</strong>:{' '}
                ditemukan{' '}
                <strong className="font-mono tabular-nums">{filteredKegiatanByPeriod.length}</strong>{' '}
                kegiatan &amp;{' '}
                <strong className="font-mono tabular-nums">{filteredDokumentasi.length}</strong>{' '}
                foto dokumentasi (Periode: <strong>{periodeLabel}</strong>).
              </div>
              <button
                type="button"
                onClick={handleResetSearch}
                className="font-semibold text-emerald-900 underline underline-offset-2 hover:text-emerald-950"
              >
                Tampilkan Semua Periode
              </button>
            </div>

            {filteredKegiatanByPeriod.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedKegiatanId('ALL')}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-all ${
                    selectedKegiatanId === 'ALL'
                      ? 'bg-emerald-800 text-white border-emerald-800 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  Semua Hasil ({filteredKegiatanByPeriod.length})
                </button>
                {filteredKegiatanByPeriod.map((k) => {
                  const poktan = getKelompokInfo(k.kelompokId);
                  const active = selectedKegiatanId === k.id;
                  return (
                    <button
                      key={k.id}
                      type="button"
                      onClick={() => {
                        setSelectedKegiatanId(k.id);
                        previewContainerRef.current?.scrollIntoView({
                          behavior: 'smooth',
                          block: 'start',
                        });
                      }}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-all text-left ${
                        active
                          ? 'bg-emerald-800 text-white border-emerald-800 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {formatTanggalIndonesia(k.tanggal)} ·{' '}
                      {(k.materiDiseminasi || k.jenisKegiatan).slice(0, 34)}
                      {poktan ? ` (${poktan.nama})` : ''}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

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
            {(searchKeyword || selectedBulan !== 'ALL' || selectedTahun !== 'ALL') && (
              <button
                type="button"
                onClick={handleResetSearch}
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
                  NIP Penyuluh (18 digit: 8-6-1-3)
                </label>
                <input
                  type="text"
                  value={profilDraft.nipPenyuluh}
                  onChange={(e) =>
                    setProfilDraft({ ...profilDraft, nipPenyuluh: e.target.value })
                  }
                  onBlur={() =>
                    setProfilDraft((prev) => ({
                      ...prev,
                      nipPenyuluh: formatNipDisplay(prev.nipPenyuluh),
                    }))
                  }
                  placeholder="Contoh: 19840611 201706 2 004"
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
                  NIP Koordinator BPP (18 digit: 8-6-1-3)
                </label>
                <input
                  type="text"
                  value={profilDraft.koordinatorNip}
                  onChange={(e) =>
                    setProfilDraft({ ...profilDraft, koordinatorNip: e.target.value })
                  }
                  onBlur={() =>
                    setProfilDraft((prev) => ({
                      ...prev,
                      koordinatorNip: formatNipDisplay(prev.koordinatorNip),
                    }))
                  }
                  placeholder="Contoh: 19780512 200604 1 009"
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
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg text-white bg-emerald-800 hover:bg-emerald-900 shadow-sm disabled:opacity-50"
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
                ref={photoFileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handlePhotoFileSelect(e)}
                className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-slate-50 file:text-slate-800 hover:file:bg-slate-100"
              />
              {processingPhoto && (
                <div className="text-[11px] text-slate-500">Mengompres foto...</div>
              )}
              {fotoDataUrl ? (
                <div className="relative">
                  <img
                    src={fotoDataUrl}
                    alt="Pratinjau dokumentasi"
                    referrerPolicy="no-referrer"
                    className="w-full h-36 object-cover border border-slate-300"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setFotoDataUrl('');
                      if (photoFileInputRef.current) photoFileInputRef.current.value = '';
                    }}
                    className="mt-1 text-[11px] text-red-700 hover:underline"
                  >
                    Batalkan foto ini
                  </button>
                </div>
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
                    Tautkan ke Kegiatan Periode {periodeLabel} (Opsional)
                  </label>
                  <select
                    id="dok-keg"
                    value={fotoKegiatanId}
                    onChange={(e) => handleLinkedActivitySelect(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 bg-white focus:outline-none focus:border-emerald-800"
                  >
                    <option value="">Otomatis cocokkan berdasarkan tanggal foto</option>
                    {filteredKegiatanByPeriod.map((k) => (
                      <option key={k.id} value={k.id}>
                        {formatTanggalIndonesia(k.tanggal)} —{' '}
                        {(k.materiDiseminasi || k.jenisKegiatan).slice(0, 48)}
                      </option>
                    ))}
                  </select>
                  {filteredKegiatanByPeriod.length === 0 && (
                    <p className="text-[11px] text-slate-500">
                      Belum ada kegiatan tercatat pada periode {periodeLabel}; foto akan tersimpan
                      berdasarkan Tanggal Foto di samping.
                    </p>
                  )}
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
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg text-white bg-[#14532D] hover:bg-[#0F3F22] shadow-sm transition-all disabled:opacity-50"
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

        {/* Daftar Foto Tersimpan Khusus untuk Periode Terpilih */}
        <div className="pt-3 border-t border-slate-200 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-800">
              Foto Tersimpan untuk Periode {periodeLabel} ({filteredDokumentasi.length})
            </span>
            <span className="text-[11px] text-slate-500">
              Hanya foto yang diambil pada periode {periodeLabel} yang muncul di laporan bulan ini.
            </span>
          </div>

          {filteredDokumentasi.length === 0 ? (
            <div className="border border-dashed border-slate-200 bg-slate-50 py-3 px-4 text-xs text-slate-500">
              Belum ada foto dokumentasi pada periode {periodeLabel}. Foto dari bulan lain tidak
              akan ikut masuk ke laporan ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredDokumentasi.map((dok) => (
                <div
                  key={dok.id}
                  className="border border-slate-200 bg-slate-50 p-2.5 flex items-start gap-2.5"
                >
                  <img
                    src={dok.fotoDataUrl}
                    alt={dok.judulKegiatan}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 object-cover border border-slate-300 shrink-0 bg-white"
                  />
                  <div className="min-w-0 flex-1 space-y-1 text-[11px]">
                    <div className="font-mono text-emerald-800 font-semibold">
                      {formatTanggalIndonesia(dok.tanggal)}
                    </div>
                    <div className="font-semibold text-slate-900 truncate">{dok.judulKegiatan}</div>
                    <div className="text-slate-600 line-clamp-2">{dok.keterangan}</div>
                    <button
                      type="button"
                      onClick={() => void onDeleteDokumentasi(dok.id)}
                      className="inline-flex items-center gap-1 text-red-700 hover:text-red-900 pt-0.5"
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

      {/* Tab Cepat Beralih Antar-Kegiatan dalam Periode yang Sama */}
      {filteredKegiatanByPeriod.length > 1 && (
        <div className="no-print bg-white border border-slate-200 p-4 space-y-2">
          <div className="text-xs font-semibold text-slate-800">
            Pilih Kegiatan yang Ditampilkan ({filteredKegiatanByPeriod.length} kegiatan pada periode{' '}
            {periodeLabel})
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedKegiatanId('ALL')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
                selectedKegiatanId === 'ALL'
                  ? 'bg-emerald-800 text-white border-emerald-800 shadow-xs'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              Semua Kegiatan ({filteredKegiatanByPeriod.length})
            </button>
            {filteredKegiatanByPeriod.map((k, index) => {
              const poktan = getKelompokInfo(k.kelompokId);
              const isSelected = selectedKegiatanId === k.id;
              return (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setSelectedKegiatanId(k.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-all text-left ${
                    isSelected
                      ? 'bg-emerald-800 text-white border-emerald-800 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {index + 1}. {formatTanggalIndonesia(k.tanggal)} —{' '}
                  {(k.materiDiseminasi || k.jenisKegiatan).slice(0, 36)}
                  {poktan ? ` (${poktan.nama})` : ''}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* DOKUMEN RESMI PEMERINTAH — STANDAR KERTAS A4 (210 × 297 MM)           */}
      {/* ===================================================================== */}
      <div className="no-print max-w-[210mm] mx-auto flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-600">
        <span className="font-medium text-slate-700">
          Pratinjau Kertas A4 (210 × 297 mm) · Format Resmi BPPSDMP Kementan
        </span>
        <span>Margin Cetak/PDF/DOCX: A4 Portrait Standar Tata Naskah Dinas</span>
      </div>

      <div
        ref={previewContainerRef}
        className="print-only-container report-document max-w-[210mm] mx-auto space-y-6"
      >
        {/* HALAMAN 1: SAMPUL RESMI (COVER PAGE A4) */}
        <div className="a4-sheet px-6 py-10 sm:px-[22mm] sm:py-[24mm] flex flex-col items-center justify-between text-center text-slate-900">
          <div className="space-y-1.5 font-bold text-base sm:text-[14pt] leading-snug tracking-wide uppercase">
            <div>LAPORAN PELAKSANAAN {bulanUpperLabel}</div>
            <div>TUGAS FUNGSI PENYULUH PERTANIAN</div>
          </div>

          <div className="my-10 flex flex-col items-center space-y-3">
            <input
              ref={logoFileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleLogoFileSelect(e)}
              className="hidden"
              aria-label="Pilih berkas logo laporan"
            />
            <button
              type="button"
              onClick={() => logoFileInputRef.current?.click()}
              disabled={uploadingLogo}
              title="Klik logo untuk mengganti gambar logo sampul laporan"
              className="group relative inline-flex flex-col items-center justify-center p-2 border border-transparent hover:border-slate-300 hover:bg-slate-50/70 transition-colors cursor-pointer focus:outline-none"
            >
              {profilDraft.logoDataUrl ? (
                <img
                  src={profilDraft.logoDataUrl}
                  alt="Logo Sampul Laporan Penyuluh"
                  className="w-36 h-36 sm:w-44 sm:h-44 object-contain mx-auto"
                />
              ) : (
                <KementanLogo className="w-36 h-36 sm:w-44 sm:h-44 mx-auto" />
              )}
              <span className="no-print mt-2 inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-sans font-medium bg-white/95 border border-slate-300 text-slate-700 group-hover:border-emerald-700 group-hover:text-emerald-800">
                <ImagePlus className="w-3 h-3" />
                <span>{uploadingLogo ? 'Menyimpan logo...' : 'Klik logo untuk ganti'}</span>
              </span>
            </button>

            {profilDraft.logoDataUrl && (
              <button
                type="button"
                disabled={uploadingLogo}
                onClick={() => void handleResetDefaultLogo()}
                className="no-print inline-flex items-center gap-1 text-[11px] font-sans font-medium text-slate-600 hover:text-slate-900 underline underline-offset-2"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Kembalikan Logo Standar Kementan</span>
              </button>
            )}

            {logoStatusMsg && (
              <div className="no-print text-[11px] font-sans font-medium text-emerald-800">
                {logoStatusMsg}
              </div>
            )}
          </div>

          <div className="space-y-1 font-bold text-sm sm:text-[12pt] leading-relaxed uppercase">
            <div>OLEH</div>
            <div>{profilDraft.namaPenyuluh}</div>
            <div>NIP {formatNipDisplay(profilDraft.nipPenyuluh)}</div>
            <div>{profilDraft.jabatan}</div>
          </div>

          <div className="mt-16 space-y-1 font-bold text-sm sm:text-[12pt] leading-relaxed uppercase">
            <div>{profilDraft.instansiPusat}</div>
            <div>{profilDraft.instansiKementerian}</div>
            <div>TAHUN {tahunLabel}</div>
          </div>
        </div>

        {/* PESAN BILA BELUM ADA KEGIATAN PADA PERIODE INI */}
        {activitySections.length === 0 ? (
          <div className="a4-sheet px-6 py-12 text-center font-sans space-y-2 border-dashed">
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
            <React.Fragment key={sec.kegiatan.id}>
              {/* LEMBAR A4 1: IDENTITAS KEGIATAN (TABEL 1-5) + PENGESAHAN */}
              <div className="a4-sheet a4-page-break px-6 py-8 sm:px-[22mm] sm:py-[20mm] flex flex-col justify-between text-slate-900">
                <div className="space-y-5">
                  <div className="no-print pb-2 border-b border-slate-200 flex items-center justify-between text-[11px] font-mono text-slate-500">
                    <span>
                      BERKAS KEGIATAN #{idx + 1} · {formatTanggalIndonesia(sec.kegiatan.tanggal)}
                    </span>
                    <span>{sec.poktanNama}</span>
                  </div>

                  <h3 className="text-center font-bold text-sm sm:text-[12pt] leading-snug uppercase">
                    KEGIATAN DISEMINASI MATERI, INOVASI DAN INFORMASI PERTANIAN
                  </h3>

                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse border border-slate-800 text-xs sm:text-[11pt] leading-snug">
                      <tbody>
                        <tr className="border-b border-slate-800">
                          <td className="w-8 py-1.5 px-2 text-center border-r border-slate-800">1</td>
                          <td className="w-8 py-1.5 px-2 text-center border-r border-slate-800" />
                          <td className="w-44 py-1.5 px-2.5 border-r border-slate-800 font-semibold">
                            Penyuluh Pertanian
                          </td>
                          <td className="w-5 py-1.5 px-1.5 text-center border-r border-slate-800" />
                          <td className="py-1.5 px-2.5" />
                        </tr>
                        <tr className="border-b border-slate-800">
                          <td className="py-1.5 px-2 border-r border-slate-800" />
                          <td className="py-1.5 px-2 text-center border-r border-slate-800">a</td>
                          <td className="py-1.5 px-2.5 border-r border-slate-800">Nama/NIP</td>
                          <td className="py-1.5 px-1.5 text-center border-r border-slate-800">:</td>
                          <td className="py-1.5 px-2.5">
                            {profilDraft.namaPenyuluh} / {formatNipDisplay(profilDraft.nipPenyuluh)}
                          </td>
                        </tr>
                        <tr className="border-b border-slate-800">
                          <td className="py-1.5 px-2 border-r border-slate-800" />
                          <td className="py-1.5 px-2 text-center border-r border-slate-800">b</td>
                          <td className="py-1.5 px-2.5 border-r border-slate-800">Pangkat/Gol</td>
                          <td className="py-1.5 px-1.5 text-center border-r border-slate-800">:</td>
                          <td className="py-1.5 px-2.5">{profilDraft.pangkatGol}</td>
                        </tr>
                        <tr className="border-b border-slate-800">
                          <td className="py-1.5 px-2 border-r border-slate-800" />
                          <td className="py-1.5 px-2 text-center border-r border-slate-800">c</td>
                          <td className="py-1.5 px-2.5 border-r border-slate-800">Jabatan</td>
                          <td className="py-1.5 px-1.5 text-center border-r border-slate-800">:</td>
                          <td className="py-1.5 px-2.5">{profilDraft.jabatan}</td>
                        </tr>
                        <tr className="border-b border-slate-800">
                          <td className="py-1.5 px-2 text-center border-r border-slate-800">2</td>
                          <td className="py-1.5 px-2 border-r border-slate-800" />
                          <td className="py-1.5 px-2.5 border-r border-slate-800">
                            Dasar Pelaksanaan
                          </td>
                          <td className="py-1.5 px-1.5 text-center border-r border-slate-800">:</td>
                          <td className="py-1.5 px-2.5">{profilDraft.dasarPelaksanaan}</td>
                        </tr>
                        <tr className="border-b border-slate-800">
                          <td className="py-1.5 px-2 text-center border-r border-slate-800">3</td>
                          <td className="py-1.5 px-2 border-r border-slate-800" />
                          <td className="py-1.5 px-2.5 border-r border-slate-800">
                            Materi Diseminasi
                          </td>
                          <td className="py-1.5 px-1.5 text-center border-r border-slate-800">:</td>
                          <td className="py-1.5 px-2.5 font-semibold">{sec.materiJudul}</td>
                        </tr>
                        <tr className="border-b border-slate-800">
                          <td className="py-1.5 px-2 text-center border-r border-slate-800">4</td>
                          <td className="py-1.5 px-2 border-r border-slate-800" />
                          <td className="py-1.5 px-2.5 border-r border-slate-800 font-semibold">
                            Pelaksanaan Kegiatan
                          </td>
                          <td className="py-1.5 px-1.5 text-center border-r border-slate-800" />
                          <td className="py-1.5 px-2.5" />
                        </tr>
                        <tr className="border-b border-slate-800">
                          <td className="py-1.5 px-2 border-r border-slate-800" />
                          <td className="py-1.5 px-2 text-center border-r border-slate-800">a</td>
                          <td className="py-1.5 px-2.5 border-r border-slate-800">
                            Waktu Pelaksanaan
                          </td>
                          <td className="py-1.5 px-1.5 text-center border-r border-slate-800">:</td>
                          <td className="py-1.5 px-2.5">{sec.waktuPelaksanaanLengkap}</td>
                        </tr>
                        <tr className="border-b border-slate-800">
                          <td className="py-1.5 px-2 border-r border-slate-800" />
                          <td className="py-1.5 px-2 text-center border-r border-slate-800">b</td>
                          <td className="py-1.5 px-2.5 border-r border-slate-800">Tempat/Lokasi</td>
                          <td className="py-1.5 px-1.5 text-center border-r border-slate-800">:</td>
                          <td className="py-1.5 px-2.5">{sec.tempatLokasiLengkap}</td>
                        </tr>
                        <tr className="border-b border-slate-800">
                          <td className="py-1.5 px-2 border-r border-slate-800" />
                          <td className="py-1.5 px-2 text-center border-r border-slate-800">c</td>
                          <td className="py-1.5 px-2.5 border-r border-slate-800">Metode</td>
                          <td className="py-1.5 px-1.5 text-center border-r border-slate-800">:</td>
                          <td className="py-1.5 px-2.5">{sec.kegiatan.jenisKegiatan}</td>
                        </tr>
                        <tr className="border-b border-slate-800">
                          <td className="py-1.5 px-2 border-r border-slate-800" />
                          <td className="py-1.5 px-2 text-center border-r border-slate-800">d</td>
                          <td className="py-1.5 px-2.5 border-r border-slate-800">Peserta</td>
                          <td className="py-1.5 px-1.5 text-center border-r border-slate-800">:</td>
                          <td className="py-1.5 px-2.5">{sec.kegiatan.jumlahPeserta} Orang</td>
                        </tr>
                        <tr>
                          <td className="py-1.5 px-2 text-center border-r border-slate-800">5</td>
                          <td className="py-1.5 px-2 border-r border-slate-800" />
                          <td className="py-1.5 px-2.5 border-r border-slate-800">Hasil Kegiatan</td>
                          <td className="py-1.5 px-1.5 text-center border-r border-slate-800">:</td>
                          <td className="py-1.5 px-2.5">Terlampir</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Blok Pengesahan Koordinator BPP & Penyuluh */}
                <div className="pt-10 grid grid-cols-1 sm:grid-cols-2 gap-8 text-xs sm:text-[11pt] leading-snug px-1 sm:px-2">
                  <div>
                    <div>Mengetahui</div>
                    <div>Koordinator {profilDraft.unitKerja}</div>
                    <div className="h-20" />
                    <div className="font-bold">{profilDraft.koordinatorNama}</div>
                    <div>NIP {formatNipDisplay(profilDraft.koordinatorNip)}</div>
                  </div>
                  <div className="sm:pl-10">
                    <div>{sec.bulanTahunLabel}</div>
                    <div>Penyuluh Pertanian</div>
                    <div className="h-20" />
                    <div className="font-bold">{profilDraft.namaPenyuluh}</div>
                    <div>NIP {formatNipDisplay(profilDraft.nipPenyuluh)}</div>
                  </div>
                </div>
              </div>

              {/* LEMBAR A4 2: KATA PENGANTAR & PENDAHULUAN */}
              <div className="a4-sheet a4-page-break px-6 py-8 sm:px-[22mm] sm:py-[20mm] space-y-6 text-slate-900">
                <div className="space-y-3">
                  <h4 className="text-center font-bold text-sm sm:text-[12pt] uppercase">
                    KATA PENGANTAR
                  </h4>
                  <p className="text-xs sm:text-[11pt] leading-[1.6] text-justify indent-8">
                    {sec.kataPengantar}
                  </p>
                </div>

                <div className="pt-4 space-y-4">
                  <h4 className="text-center font-bold text-sm sm:text-[12pt] uppercase">
                    PENDAHULUAN
                  </h4>
                  <div className="space-y-2">
                    <div className="font-bold text-xs sm:text-[11pt]">Latar Belakang</div>
                    {sec.latarBelakangParagraf.map((para, pIdx) => (
                      <p
                        key={pIdx}
                        className="text-xs sm:text-[11pt] leading-[1.6] text-justify indent-8"
                      >
                        {para}
                      </p>
                    ))}
                  </div>
                  <div className="space-y-2">
                    <div className="font-bold text-xs sm:text-[11pt]">Tujuan</div>
                    <ol className="list-decimal pl-8 space-y-1.5 text-xs sm:text-[11pt] leading-[1.6] text-justify">
                      {sec.tujuanList.map((t, tIdx) => (
                        <li key={tIdx}>{t}</li>
                      ))}
                    </ol>
                  </div>
                </div>
              </div>

              {/* LEMBAR A4 3: MATERI DISEMINASI, PELAKSANAAN & HASIL KEGIATAN */}
              <div className="a4-sheet a4-page-break px-6 py-8 sm:px-[22mm] sm:py-[20mm] space-y-6 text-slate-900">
                <div className="space-y-3">
                  <h4 className="text-center font-bold text-sm sm:text-[12pt] uppercase">
                    MATERI DISEMINASI INFORMASI PERTANIAN
                  </h4>
                  <div className="font-bold text-xs sm:text-[11pt]">{sec.materiJudul}</div>
                  {sec.materiParagraf.map((para, mIdx) => (
                    <p
                      key={mIdx}
                      className="text-xs sm:text-[11pt] leading-[1.6] text-justify indent-8"
                    >
                      {para}
                    </p>
                  ))}
                </div>

                <div className="pt-4 space-y-4">
                  <h4 className="text-center font-bold text-sm sm:text-[12pt] uppercase">
                    PELAKSANAAN KEGIATAN
                  </h4>
                  <div className="space-y-1.5">
                    <div className="font-bold text-xs sm:text-[11pt]">Waktu dan Tempat</div>
                    {sec.pelaksanaanWaktuTempat.map((p, i) => (
                      <p
                        key={i}
                        className="text-xs sm:text-[11pt] leading-[1.6] text-justify indent-8"
                      >
                        {p}
                      </p>
                    ))}
                  </div>
                  <div className="space-y-1.5">
                    <div className="font-bold text-xs sm:text-[11pt]">Sasaran dan Jumlah Peserta</div>
                    {sec.pelaksanaanSasaranPeserta.map((p, i) => (
                      <p
                        key={i}
                        className="text-xs sm:text-[11pt] leading-[1.6] text-justify indent-8"
                      >
                        {p}
                      </p>
                    ))}
                  </div>
                  <div className="space-y-1.5">
                    <div className="font-bold text-xs sm:text-[11pt]">Metoda dan Media</div>
                    {sec.pelaksanaanMetodaMedia.map((p, i) => (
                      <p
                        key={i}
                        className="text-xs sm:text-[11pt] leading-[1.6] text-justify indent-8"
                      >
                        {p}
                      </p>
                    ))}
                  </div>
                </div>

                <div className="pt-4 space-y-2">
                  <h4 className="text-center font-bold text-sm sm:text-[12pt] uppercase">
                    HASIL KEGIATAN
                  </h4>
                  <p className="text-xs sm:text-[11pt] leading-[1.6] text-justify indent-8">
                    {sec.hasilParagraf}
                  </p>
                </div>
              </div>

              {/* LEMBAR A4 4: LAMPIRAN 1 — SINOPSIS MEDIA PENYULUHAN */}
              <div className="a4-sheet a4-page-break px-6 py-8 sm:px-[22mm] sm:py-[20mm] space-y-5 text-slate-900">
                <div className="space-y-1 font-bold text-xs sm:text-[11pt]">
                  <div>LAMPIRAN</div>
                  <div>1. Media penyuluhan</div>
                </div>

                <h4 className="text-center font-bold text-sm sm:text-[12pt] uppercase">SINOPSIS</h4>

                <div className="font-bold text-xs sm:text-[11pt]">Judul : {sec.materiJudul}</div>

                <div className="space-y-2">
                  <div className="font-bold underline text-xs sm:text-[11pt]">Bagian Awal</div>
                  <p className="text-xs sm:text-[11pt] leading-[1.6] text-justify indent-8">
                    {sec.sinopsisBagianAwal}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="font-bold underline text-xs sm:text-[11pt]">Bagian Utama</div>
                  {sec.sinopsisBagianUtama.map((p, i) => (
                    <p
                      key={i}
                      className="text-xs sm:text-[11pt] leading-[1.6] text-justify indent-8"
                    >
                      {p}
                    </p>
                  ))}
                </div>

                <div className="space-y-2">
                  <div className="font-bold underline text-xs sm:text-[11pt]">Bagian Akhir</div>
                  <p className="text-xs sm:text-[11pt] leading-[1.6] text-justify indent-8">
                    {sec.sinopsisBagianAkhir}
                  </p>
                </div>

                <div className="pt-6 flex justify-end text-xs sm:text-[11pt] leading-snug">
                  <div className="w-64 text-left">
                    <div>
                      {profilDraft.tempatSinopsis}, {sec.tahunLabel}
                    </div>
                    <div>Penyusun Sinopsis</div>
                    <div className="h-16" />
                    <div className="font-bold underline uppercase">
                      {profilDraft.namaPenyuluh}
                    </div>
                  </div>
                </div>
              </div>

              {/* LEMBAR A4 5: LAMPIRAN 2 — DOKUMENTASI / FOTO KEGIATAN */}
              <div className="a4-sheet a4-page-break px-6 py-8 sm:px-[22mm] sm:py-[20mm] space-y-5 text-slate-900">
                <div className="font-bold text-xs sm:text-[11pt]">
                  2. Dokumentasi / FOTO KEGIATAN
                </div>

                {sec.attachedPhotos.length === 0 ? (
                  <div className="border border-dashed border-slate-300 py-8 px-4 text-center font-sans text-xs text-slate-500">
                    Belum ada foto dokumentasi untuk tanggal{' '}
                    {formatTanggalIndonesia(sec.kegiatan.tanggal)}. Unggah foto melalui formulir di
                    atas dan pilih tanggal kegiatan ini agar langsung tampil.
                  </div>
                ) : (
                  <div className="space-y-5">
                    {sec.attachedPhotos.map((dok) => (
                      <div
                        key={dok.id}
                        className="space-y-2.5 border border-slate-300 p-3 break-inside-avoid"
                      >
                        <img
                          src={dok.fotoDataUrl}
                          alt={dok.judulKegiatan}
                          referrerPolicy="no-referrer"
                          className="w-full max-h-[115mm] object-contain mx-auto bg-slate-50 border border-slate-200"
                        />
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-0.5 text-xs sm:text-[10.5pt] leading-snug">
                            <div className="font-bold text-slate-900">
                              {formatTanggalIndonesia(dok.tanggal)} — {dok.judulKegiatan}
                            </div>
                            <p className="text-slate-700">{dok.keterangan}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void onDeleteDokumentasi(dok.id)}
                            className="no-print inline-flex items-center gap-1 font-sans text-[11px] text-red-700 hover:text-red-900"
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
            </React.Fragment>
          ))
        )}

        {/* LAMPIRAN FOTO TAMBAHAN PERIODE YANG BELUM TERKAIT KEGIATAN SPESIFIK */}
        {unmatchedDocs.length > 0 && (
          <div className="a4-sheet a4-page-break px-6 py-8 sm:px-[22mm] sm:py-[20mm] space-y-5 text-slate-900">
            <h4 className="text-center font-bold text-sm sm:text-[12pt] uppercase">
              LAMPIRAN DOKUMENTASI FOTO KEGIATAN ({periodeLabel.toUpperCase()})
            </h4>
            <div className="space-y-5">
              {unmatchedDocs.map((dok) => (
                <div
                  key={dok.id}
                  className="space-y-2.5 border border-slate-300 p-3 break-inside-avoid"
                >
                  <img
                    src={dok.fotoDataUrl}
                    alt={dok.judulKegiatan}
                    referrerPolicy="no-referrer"
                    className="w-full max-h-[115mm] object-contain mx-auto bg-slate-50 border border-slate-200"
                  />
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5 text-xs sm:text-[10.5pt] leading-snug">
                      <div className="font-bold text-slate-900">
                        {formatTanggalIndonesia(dok.tanggal)} — {dok.judulKegiatan}
                      </div>
                      <p className="text-slate-700">{dok.keterangan}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onDeleteDokumentasi(dok.id)}
                      className="no-print inline-flex items-center gap-1 font-sans text-[11px] text-red-700 hover:text-red-900"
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
