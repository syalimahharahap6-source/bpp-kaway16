import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { AnggotaKelompok, KelompokTani } from '../../types';

interface AnggotaScreenProps {
  kelompokList: KelompokTani[];
  anggotaList: AnggotaKelompok[];
  selectedKelompokId: string;
  onSelectKelompok: (kelompokId: string) => void;
  onAddAnggota: (data: Omit<AnggotaKelompok, 'id'>) => Promise<void> | void;
  onUpdateAnggota: (data: AnggotaKelompok) => Promise<void> | void;
  onDeleteAnggota: (id: string) => Promise<void> | void;
}

const JABATAN_OPTIONS: AnggotaKelompok['jabatan'][] = [
  'Ketua',
  'Sekretaris',
  'Bendahara',
  'Anggota',
];

export const AnggotaScreen: React.FC<AnggotaScreenProps> = ({
  kelompokList,
  anggotaList,
  selectedKelompokId,
  onSelectKelompok,
  onAddAnggota,
  onUpdateAnggota,
  onDeleteAnggota,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [modalMode, setModalMode] = useState<'add' | 'edit' | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AnggotaKelompok | null>(null);
  const [saving, setSaving] = useState(false);

  const [formState, setFormState] = useState({
    nik: '',
    nama: '',
    jabatan: 'Anggota' as AnggotaKelompok['jabatan'],
    noHp: '',
    luasLahanHa: 1.0,
    komoditas: '',
  });
  const [formError, setFormError] = useState('');

  const selectedKelompok = useMemo(
    () => kelompokList.find((k) => k.id === selectedKelompokId) ?? kelompokList[0],
    [kelompokList, selectedKelompokId]
  );

  const membersInGroup = useMemo(() => {
    if (!selectedKelompok) return [];
    const base = anggotaList.filter((a) => a.kelompokId === selectedKelompok.id);
    const tokens = searchQuery
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    if (tokens.length === 0) return base;
    return base.filter((a) => {
      const haystack = [a.nama, a.nik, a.jabatan, a.komoditas, a.noHp]
        .join(' ')
        .toLowerCase();
      return tokens.every((t) => haystack.includes(t));
    });
  }, [anggotaList, selectedKelompok, searchQuery]);

  const openAddModal = () => {
    setFormState({
      nik: '',
      nama: '',
      jabatan: 'Anggota',
      noHp: '',
      luasLahanHa: 1.0,
      komoditas: selectedKelompok?.komoditas ?? 'Padi Sawah',
    });
    setFormError('');
    setEditingId(null);
    setModalMode('add');
  };

  const openEditModal = (member: AnggotaKelompok) => {
    setFormState({
      nik: member.nik,
      nama: member.nama,
      jabatan: member.jabatan,
      noHp: member.noHp,
      luasLahanHa: member.luasLahanHa,
      komoditas: member.komoditas,
    });
    setFormError('');
    setEditingId(member.id);
    setModalMode('edit');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedKelompok) return;
    const nik = formState.nik.trim();
    const nama = formState.nama.trim();
    if (nik.length < 4) {
      setFormError('NIK anggota wajib diisi minimal 4 karakter.');
      return;
    }
    if (nama.length < 2) {
      setFormError('Nama lengkap anggota wajib diisi minimal 2 karakter.');
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      if (modalMode === 'add') {
        await onAddAnggota({
          kelompokId: selectedKelompok.id,
          nik,
          nama,
          jabatan: formState.jabatan,
          noHp: formState.noHp.trim() || '-',
          luasLahanHa: Number(formState.luasLahanHa) || 0,
          komoditas: formState.komoditas.trim() || selectedKelompok.komoditas,
        });
      } else if (modalMode === 'edit' && editingId) {
        await onUpdateAnggota({
          id: editingId,
          kelompokId: selectedKelompok.id,
          nik,
          nama,
          jabatan: formState.jabatan,
          noHp: formState.noHp.trim() || '-',
          luasLahanHa: Number(formState.luasLahanHa) || 0,
          komoditas: formState.komoditas.trim() || selectedKelompok.komoditas,
        });
      }
      setModalMode(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan data anggota.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 p-5 sm:p-6 space-y-5">
      {/* Selector Kelompok Tani Terpilih */}
      <div className="border border-slate-200 bg-slate-50 p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex-1 max-w-md space-y-1">
            <label htmlFor="select-poktan" className="block text-xs font-semibold text-slate-800">
              Pilih Kelompok Tani
            </label>
            <select
              id="select-poktan"
              value={selectedKelompok?.id ?? ''}
              onChange={(e) => onSelectKelompok(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-emerald-800"
            >
              {kelompokList.length === 0 ? (
                <option value="">Belum ada kelompok tani</option>
              ) : (
                kelompokList.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.nama} — {k.desa}
                  </option>
                ))
              )}
            </select>
          </div>

          {selectedKelompok && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 pt-1 md:pt-4">
              <span>
                Kode: <strong className="font-mono text-slate-900">{selectedKelompok.kode}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Ketua: <strong className="text-slate-900">{selectedKelompok.ketua}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Komoditas: <strong className="text-slate-900">{selectedKelompok.komoditas}</strong>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Pencarian Anggota & Tombol Tambah Anggota */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <form
          onSubmit={(e) => e.preventDefault()}
          className="flex items-stretch flex-1 max-w-md"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama anggota, jabatan, komoditas, atau NIK..."
              aria-label="Cari anggota kelompok tani"
              className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm rounded-l-lg border border-r-0 border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-800"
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

        <button
          type="button"
          disabled={!selectedKelompok}
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-lg bg-emerald-800 hover:bg-emerald-900 shadow-sm hover:shadow transition-all whitespace-nowrap shrink-0 disabled:opacity-50"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Tambah Anggota</span>
        </button>
      </div>

      {/* Info Bar */}
      <div className="text-xs text-slate-600">
        Anggota terdaftar pada{' '}
        <span className="font-semibold text-slate-900">{selectedKelompok?.nama ?? '-'}</span>:{' '}
        <span className="font-mono font-semibold text-slate-900 tabular-nums">
          {membersInGroup.length}
        </span>{' '}
        orang
      </div>

      {/* Tabel Data Anggota */}
      <div className="border border-slate-300 overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-100 border-b border-slate-300 text-xs font-semibold text-slate-700">
              <th className="py-2.5 px-3 w-12 text-center">No</th>
              <th className="py-2.5 px-3 whitespace-nowrap">NIK</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Nama Anggota</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Jabatan</th>
              <th className="py-2.5 px-3 whitespace-nowrap">No. HP</th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">Luas Lahan</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Komoditas</th>
              <th className="py-2.5 px-3 text-center whitespace-nowrap">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs text-slate-800">
            {membersInGroup.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center space-y-2">
                  <div className="text-slate-600">
                    {searchQuery.trim()
                      ? `Tidak ada anggota yang cocok dengan pencarian "${searchQuery}".`
                      : 'Belum ada data anggota pada kelompok tani ini.'}
                  </div>
                  {searchQuery.trim() ? (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="text-xs font-semibold text-slate-900 underline underline-offset-2"
                    >
                      Atur ulang pencarian
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={openAddModal}
                      className="text-xs font-semibold text-slate-900 underline underline-offset-2"
                    >
                      + Tambah anggota pertama
                    </button>
                  )}
                </td>
              </tr>
            ) : (
              membersInGroup.map((member, idx) => (
                <tr key={member.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 text-center font-mono tabular-nums text-slate-500">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                    {member.nik}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-slate-900">{member.nama}</td>
                  <td className="py-2.5 px-3 text-slate-700">{member.jabatan}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                    {member.noHp}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                    {member.luasLahanHa.toFixed(2)} Ha
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">{member.komoditas}</td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(member)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900 shadow-xs text-[11px] font-medium whitespace-nowrap"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Ubah</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(member)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 bg-white text-red-700 hover:bg-red-50 hover:border-red-300 shadow-xs text-[11px] font-medium whitespace-nowrap"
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

      {/* Modal Tambah / Ubah Anggota */}
      {modalMode && selectedKelompok && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-anggota-title"
          onClick={() => !saving && setModalMode(null)}
        >
          <div
            className="bg-white border border-slate-400 w-full max-w-lg p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h3
                  id="modal-anggota-title"
                  className="font-display text-base font-bold text-slate-900"
                >
                  {modalMode === 'add' ? 'Tambah Data Anggota' : 'Ubah Data Anggota'}
                </h3>
                <p className="text-xs text-slate-500">
                  Kelompok Tani: {selectedKelompok.nama}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="p-1 text-slate-500 hover:text-slate-900"
                aria-label="Tutup modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSave(e)} className="space-y-3.5">
              {formError && (
                <div className="p-2.5 border border-red-300 bg-red-50 text-xs text-red-800">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">NIK</label>
                  <input
                    type="text"
                    value={formState.nik}
                    onChange={(e) => setFormState({ ...formState, nik: e.target.value })}
                    placeholder="16 digit NIK"
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">Jabatan</label>
                  <select
                    value={formState.jabatan}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        jabatan: e.target.value as AnggotaKelompok['jabatan'],
                      })
                    }
                    className="w-full px-3 py-2 text-xs border border-slate-300 bg-white focus:outline-none focus:border-slate-900"
                  >
                    {JABATAN_OPTIONS.map((j) => (
                      <option key={j} value={j}>
                        {j}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Nama Lengkap Anggota
                </label>
                <input
                  type="text"
                  value={formState.nama}
                  onChange={(e) => setFormState({ ...formState, nama: e.target.value })}
                  placeholder="Nama sesuai KTP"
                  className="w-full px-3 py-2 text-xs border border-slate-300 focus:outline-none focus:border-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">No. HP</label>
                  <input
                    type="text"
                    value={formState.noHp}
                    onChange={(e) => setFormState({ ...formState, noHp: e.target.value })}
                    placeholder="0852-xxxx-xxxx"
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Luas Lahan (Ha)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    value={formState.luasLahanHa}
                    onChange={(e) =>
                      setFormState({ ...formState, luasLahanHa: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">Komoditas</label>
                  <input
                    type="text"
                    value={formState.komoditas}
                    onChange={(e) => setFormState({ ...formState, komoditas: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 focus:outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 shadow-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold rounded-lg text-white bg-emerald-800 hover:bg-emerald-900 shadow-sm disabled:opacity-50"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Anggota'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Anggota */}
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
              Hapus Data Anggota?
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Anda yakin ingin menghapus anggota{' '}
              <span className="font-semibold text-slate-900">{deleteTarget.nama}</span> (NIK:{' '}
              <span className="font-mono">{deleteTarget.nik}</span>) dari kelompok tani ini?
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
                  onDeleteAnggota(deleteTarget.id);
                  setDeleteTarget(null);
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
