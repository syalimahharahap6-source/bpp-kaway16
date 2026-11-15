import React, { useMemo } from 'react';
import { ArrowRight, Camera, Database, Plus, Search } from 'lucide-react';
import {
  AnggotaKelompok,
  DokumentasiFoto,
  KegiatanPenyuluhan,
  KelompokTani,
  ScreenId,
} from '../../types';
import { formatTanggalIndonesia, JENIS_KEGIATAN_OPTIONS } from '../../data/mockWireframeData';

interface DashboardScreenProps {
  kelompokList: KelompokTani[];
  anggotaList: AnggotaKelompok[];
  kegiatanList: KegiatanPenyuluhan[];
  dokumentasiList: DokumentasiFoto[];
  onNavigate: (screen: ScreenId) => void;
  onSeedSampleData?: () => Promise<void>;
  seeding?: boolean;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  kelompokList,
  anggotaList,
  kegiatanList,
  dokumentasiList,
  onNavigate,
  onSeedSampleData,
  seeding = false,
}) => {
  const now = new Date();
  const activePeriodPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const kegiatanBulanBerjalan = useMemo(
    () => kegiatanList.filter((k) => k.tanggal.startsWith(activePeriodPrefix)),
    [kegiatanList, activePeriodPrefix]
  );

  const recentActivities = useMemo(
    () => [...kegiatanList].sort((a, b) => b.tanggal.localeCompare(a.tanggal)).slice(0, 6),
    [kegiatanList]
  );

  const distributionByJenis = useMemo(() => {
    const counts = JENIS_KEGIATAN_OPTIONS.map((jenis) => ({
      jenis,
      count: kegiatanList.filter((k) => k.jenisKegiatan === jenis).length,
    }));
    const maxCount = Math.max(1, ...counts.map((c) => c.count));
    return { counts, maxCount };
  }, [kegiatanList]);

  const totalLuasLahan = useMemo(
    () => anggotaList.reduce((sum, a) => sum + (Number(a.luasLahanHa) || 0), 0),
    [anggotaList]
  );

  const getKelompokNama = (id: string) =>
    kelompokList.find((k) => k.id === id)?.nama ?? 'Kelompok Tidak Diketahui';

  return (
    <div className="space-y-6">
      {/* Header Aksi Cepat */}
      <div className="bg-white border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Ikhtisar Operasional BPP Kaway XVI
          </h2>
          <p className="text-xs text-slate-600">
            Pantau perkembangan kelompok tani, cakupan lahan binaan (
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {totalLuasLahan.toFixed(2)} Ha
            </span>
            ), kegiatan penyuluhan, dan kelengkapan foto dokumentasi laporan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('laporan')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Cari & Buat Laporan</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('kegiatan')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Catat Kegiatan</span>
          </button>
        </div>
      </div>

      {/* Empty Database Seed Prompt */}
      {kelompokList.length === 0 && onSeedSampleData && (
        <div className="border border-slate-300 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
              <Database className="w-4 h-4 text-emerald-800" />
              <span>Database Akun Anda Masih Kosong</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Klik tombol di samping untuk mengisi data contoh wilayah Kaway XVI (6 kelompok tani,
              12 anggota, dan 6 kegiatan penyuluhan) agar Anda dapat langsung menguji pencarian dan
              cetak laporan resmi.
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={() => void onSeedSampleData()}
            className="px-4 py-2 text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {seeding ? 'Menyimpan Data Awal...' : 'Muat Data Contoh BPP Kaway XVI'}
          </button>
        </div>
      )}

      {/* 4 KPI Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-4 flex flex-col justify-between space-y-3">
          <div className="text-xs font-medium text-slate-500">Jumlah Kelompok Tani</div>
          <div className="flex items-baseline justify-between">
            <span className="font-mono text-3xl font-bold text-slate-900 tabular-nums">
              {kelompokList.length}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('kelompok-tani')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:text-emerald-950"
            >
              <span>Kelola</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="text-[11px] text-slate-500 border-t border-slate-100 pt-2">
            Kelompok tani binaan aktif
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-4 flex flex-col justify-between space-y-3">
          <div className="text-xs font-medium text-slate-500">Jumlah Anggota Petani</div>
          <div className="flex items-baseline justify-between">
            <span className="font-mono text-3xl font-bold text-slate-900 tabular-nums">
              {anggotaList.length}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('anggota')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:text-emerald-950"
            >
              <span>Lihat Anggota</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="text-[11px] text-slate-500 border-t border-slate-100 pt-2">
            Total luas lahan terdata {totalLuasLahan.toFixed(1)} Ha
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-4 flex flex-col justify-between space-y-3">
          <div className="text-xs font-medium text-slate-500">Kegiatan Bulan Berjalan</div>
          <div className="flex items-baseline justify-between">
            <span className="font-mono text-3xl font-bold text-slate-900 tabular-nums">
              {kegiatanBulanBerjalan.length}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('kegiatan')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:text-emerald-950"
            >
              <span>Catat Baru</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="text-[11px] text-slate-500 border-t border-slate-100 pt-2">
            Dari total {kegiatanList.length} kegiatan tersimpan
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-4 flex flex-col justify-between space-y-3">
          <div className="text-xs font-medium text-slate-500">Dokumentasi Foto Laporan</div>
          <div className="flex items-baseline justify-between">
            <span className="font-mono text-3xl font-bold text-slate-900 tabular-nums">
              {dokumentasiList.length}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('laporan')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:text-emerald-950"
            >
              <Camera className="w-3 h-3" />
              <span>Unggah Foto</span>
            </button>
          </div>
          <div className="text-[11px] text-slate-500 border-t border-slate-100 pt-2">
            Siap dilampirkan ke PDF & DOCX
          </div>
        </div>
      </div>

      {/* Distribusi Metode Penyuluhan + Daftar Kegiatan Terbaru */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Visual Bar Chart Distribusi Jenis Kegiatan */}
        <div className="lg:col-span-4 bg-white border border-slate-200 p-5 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="font-display text-sm font-bold text-slate-900">
              Distribusi Jenis Kegiatan
            </h3>
            <p className="text-xs text-slate-500">Rekap seluruh metode penyuluhan tercatat</p>
          </div>

          <div className="space-y-3">
            {distributionByJenis.counts.map((row) => {
              const pct = Math.round((row.count / distributionByJenis.maxCount) * 100);
              return (
                <div key={row.jenis} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-700 truncate pr-2">{row.jenis}</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums shrink-0">
                      {row.count}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-emerald-700 transition-all duration-300"
                      style={{ width: `${row.count === 0 ? 0 : Math.max(6, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Daftar Kegiatan Terbaru */}
        <div className="lg:col-span-8 bg-white border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                Daftar Kegiatan Terbaru
              </h3>
              <p className="text-xs text-slate-500">
                Catatan kegiatan penyuluhan terkini di Kecamatan Kaway XVI
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('kegiatan')}
              className="text-xs font-semibold text-emerald-800 hover:text-emerald-950 whitespace-nowrap"
            >
              Lihat Semua →
            </button>
          </div>

          <div className="border border-slate-200 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                  <th className="py-2.5 px-3 whitespace-nowrap">Tanggal</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Kelompok Tani</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Jenis Kegiatan</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Lokasi</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Peserta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs text-slate-800">
                {recentActivities.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      Belum ada kegiatan penyuluhan yang dicatat.
                    </td>
                  </tr>
                ) : (
                  recentActivities.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap tabular-nums">
                        {formatTanggalIndonesia(item.tanggal)}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        {getKelompokNama(item.kelompokId)}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">{item.jenisKegiatan}</td>
                      <td className="py-2.5 px-3 text-slate-600">{item.lokasi}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                        {item.jumlahPeserta} org
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
