import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Users, X } from 'lucide-react';
import { AnggotaKelompok, KelompokTani } from '../../types';

interface KelompokTaniScreenProps {
  kelompokList: KelompokTani[];
  anggotaList: AnggotaKelompok[];
  onAddKelompok: (data: Omit<KelompokTani, 'id'>) => Promise<void> | void;
  onUpdateKelompok: (data: KelompokTani) => Promise<void> | void;
  onDeleteKelompok: (id: string) => Promise<void> | void;
  onOpenAnggotaForKelompok: (kelompokId: string) => void;
}

export const KelompokTaniScreen: React.FC<KelompokTaniScreenProps> = ({
  kelompokList,
  anggotaList,
  onAddKelompok,
  onUpdateKelompok,
  onDeleteKelompok,
  onOpenAnggotaForKelompok,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [modalMode, setModalMode] = useState<'add' | 'edit' | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<KelompokTani | null>(null);
  const [saving, setSaving] = useState(false);

  const [formState, setFormState] = useState({
    kode: '',
    nama: '',
    desa: '',
    komoditas: '',
    ketua: '',
    tahunBerdiri: new Date().getFullYear(),
  });
  const [formError, setFormError] = useState('');

  const filteredList = useMemo(() => {
    const tokens = searchQuery
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    if (tokens.length === 0) return kelompokList;
    return kelompokList.filter((k) => {
      const haystack = [
        k.nama,
        k.desa,
        k.ketua,
        k.kode,
        k.komoditas,
        String(k.tahunBerdiri),
      ]
        .join(' ')
        .toLowerCase();
      return tokens.every((t) => haystack.includes(t));
    });
  }, [kelompokList, searchQuery]);

  const countAnggota = (kelompokId: string) =>
    anggotaList.filter((a) => a.kelompokId === kelompokId).length;

  const openAddModal = () => {
    const nextNum = String(kelompokList.length + 1).padStart(3, '0');
    setFormState({
      kode: `KT-KW16-${nextNum}`,
      nama: '',
      desa: '',
      komoditas: 'Padi Sawah',
      ketua: '',
      tahunBerdiri: 2026,
    });
    setFormError('');
    setEditingId(null);
    setModalMode('add');
  };

  const openEditModal = (item: KelompokTani) => {
    setFormState({
      kode: item.kode,
      nama: item.nama,
      desa: item.desa,
      komoditas: item.komoditas,
      ketua: item.ketua,
      tahunBerdiri: item.tahunBerdiri,
    });
    setFormError('');
    setEditingId(item.id);
    setModalMode('edit');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const nama = formState.nama.trim();
    const desa = formState.desa.trim();
    const ketua = formState.ketua.trim();
    const komoditas = formState.komoditas.trim() || 'Padi Sawah';
    const kode = formState.kode.trim() || `KT-KW16-${Date.now().toString().slice(-3)}`;

    if (nama.length < 2 || desa.length < 2 || ketua.length < 2) {
      setFormError('Nama kelompok tani, desa/gampong, dan nama ketua minimal 2 karakter.');
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      if (modalMode === 'add') {
        await onAddKelompok({
          kode,
          nama,
          desa,
          komoditas,
          ketua,
          tahunBerdiri: Number(formState.tahunBerdiri) || 2026,
        });
      } else if (modalMode === 'edit' && editingId) {
        await onUpdateKelompok({
          id: editingId,
          kode,
          nama,
          desa,
          komoditas,
          ketua,
          tahunBerdiri: Number(formState.tahunBerdiri) || 2026,
        });
      }
      setModalMode(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan data kelompok tani.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 p-5 sm:p-6 space-y-5">
      {/* Toolbar Pencarian & Tambah Kelompok Tani */}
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
              placeholder="Cari kelompok tani, gampong, komoditas, atau ketua..."
              aria-label="Kolom pencarian kelompok tani"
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
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-lg bg-emerald-800 hover:bg-emerald-900 shadow-sm hover:shadow transition-all whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Tambah Kelompok Tani</span>
        </button>
      </div>

      {/* Ringkasan Baris */}
      <div className="text-xs text-slate-600">
        Menampilkan{' '}
        <span className="font-mono font-semibold text-slate-900 tabular-nums">
          {filteredList.length}
        </span>{' '}
        dari{' '}
        <span className="font-mono font-semibold text-slate-900 tabular-nums">
          {kelompokList.length}
        </span>{' '}
        kelompok tani terdaftar
      </div>

      {/* Tabel Data Kelompok Tani */}
      <div className="border border-slate-300 overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-100 border-b border-slate-300 text-xs font-semibold text-slate-700">
              <th className="py-2.5 px-3 w-12 text-center">No</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Kode</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Nama Kelompok Tani</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Desa / Gampong</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Komoditas Utama</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Ketua</th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">Anggota</th>
              <th className="py-2.5 px-3 text-center whitespace-nowrap">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs text-slate-800">
            {filteredList.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center space-y-2">
                  <div className="text-slate-600">
                    Tidak ada data kelompok tani yang cocok dengan pencarian &ldquo;{searchQuery}&rdquo;.
                  </div>
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="text-xs font-medium text-slate-900 underline underline-offset-2"
                    >
                      Atur ulang pencarian
                    </button>
                  )}
                </td>
              </tr>
            ) : (
              filteredList.map((item, idx) => {
                const totalAnggota = countAnggota(item.id);
                return (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 text-center font-mono tabular-nums text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">
                      {item.kode}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">{item.nama}</td>
                    <td className="py-2.5 px-3 text-slate-700">{item.desa}</td>
                    <td className="py-2.5 px-3 text-slate-600">{item.komoditas}</td>
                    <td className="py-2.5 px-3 text-slate-700">{item.ketua}</td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenAnggotaForKelompok(item.id)}
                        className="inline-flex items-center gap-1 font-mono tabular-nums text-slate-800 hover:text-slate-950 underline underline-offset-2"
                        title="Lihat daftar anggota kelompok ini"
                      >
                        <Users className="w-3 h-3" />
                        <span>{totalAnggota}</span>
                      </button>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900 shadow-xs text-[11px] font-medium whitespace-nowrap"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Ubah</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 bg-white text-red-700 hover:bg-red-50 hover:border-red-300 shadow-xs text-[11px] font-medium whitespace-nowrap"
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

      {/* Modal Tambah / Ubah Kelompok Tani */}
      {modalMode && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-poktan-title"
          onClick={() => !saving && setModalMode(null)}
        >
          <div
            className="bg-white border border-slate-400 w-full max-w-lg p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 id="modal-poktan-title" className="font-display text-base font-bold text-slate-900">
                {modalMode === 'add' ? 'Tambah Data Kelompok Tani' : 'Ubah Data Kelompok Tani'}
              </h3>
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
                  <label className="block text-xs font-semibold text-slate-700">
                    Kode Kelompok
                  </label>
                  <input
                    type="text"
                    value={formState.kode}
                    onChange={(e) => setFormState({ ...formState, kode: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Tahun Berdiri
                  </label>
                  <input
                    type="number"
                    value={formState.tahunBerdiri}
                    onChange={(e) =>
                      setFormState({ ...formState, tahunBerdiri: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 focus:outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Nama Kelompok Tani
                </label>
                <input
                  type="text"
                  value={formState.nama}
                  onChange={(e) => setFormState({ ...formState, nama: e.target.value })}
                  placeholder="Contoh: Poktan Sinar Tani"
                  className="w-full px-3 py-2 text-xs border border-slate-300 focus:outline-none focus:border-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Desa / Gampong
                </label>
                <input
                  type="text"
                  value={formState.desa}
                  onChange={(e) => setFormState({ ...formState, desa: e.target.value })}
                  placeholder="Contoh: Gampong Beureugang"
                  className="w-full px-3 py-2 text-xs border border-slate-300 focus:outline-none focus:border-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Ketua Kelompok
                  </label>
                  <input
                    type="text"
                    value={formState.ketua}
                    onChange={(e) => setFormState({ ...formState, ketua: e.target.value })}
                    placeholder="Nama Ketua"
                    className="w-full px-3 py-2 text-xs border border-slate-300 focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Komoditas Utama
                  </label>
                  <input
                    type="text"
                    value={formState.komoditas}
                    onChange={(e) => setFormState({ ...formState, komoditas: e.target.value })}
                    placeholder="Padi Sawah / Cabai / Jagung"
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
                  {saving ? 'Menyimpan...' : 'Simpan Data'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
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
              Hapus Data Kelompok Tani?
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Anda yakin ingin menghapus data{' '}
              <span className="font-semibold text-slate-900">{deleteTarget.nama}</span> (
              {deleteTarget.desa})? Data yang dihapus tidak akan tampil lagi pada daftar.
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
                  onDeleteKelompok(deleteTarget.id);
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
