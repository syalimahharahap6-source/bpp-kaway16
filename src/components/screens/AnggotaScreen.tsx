import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { AnggotaKelompok, KelompokTani } from '../../types';

interface AnggotaScreenProps {
  kelompokList: KelompokTani[];
  anggotaList: AnggotaKelompok[];
  selectedKelompokId: string;
  onSelectKelompok: (kelompokId: string) => void;
  onAddAnggota: (data: Omit<AnggotaKelompok, 'id'>) => void;
  onUpdateAnggota: (data: AnggotaKelompok) => void;
  onDeleteAnggota: (id: string) => void;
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
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (a) =>
        a.nama.toLowerCase().includes(q) ||
        a.nik.toLowerCase().includes(q) ||
        a.jabatan.toLowerCase().includes(q)
    );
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

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedKelompok) return;
    if (!formState.nama.trim() || !formState.nik.trim()) {
      setFormError('NIK dan Nama Anggota wajib diisi.');
      return;
    }

    if (modalMode === 'add') {
      onAddAnggota({
        kelompokId: selectedKelompok.id,
        nik: formState.nik.trim(),
        nama: formState.nama.trim(),
        jabatan: formState.jabatan,
        noHp: formState.noHp.trim() || '-',
        luasLahanHa: Number(formState.luasLahanHa) || 0,
        komoditas: formState.komoditas.trim() || selectedKelompok.komoditas,
      });
    } else if (modalMode === 'edit' && editingId) {
      onUpdateAnggota({
        id: editingId,
        kelompokId: selectedKelompok.id,
        nik: formState.nik.trim(),
        nama: formState.nama.trim(),
        jabatan: formState.jabatan,
        noHp: formState.noHp.trim() || '-',
        luasLahanHa: Number(formState.luasLahanHa) || 0,
        komoditas: formState.komoditas.trim(),
      });
    }
    setModalMode(null);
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
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama anggota, jabatan, atau NIK..."
            aria-label="Cari anggota kelompok tani"
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-800"
          />
        </div>

        <button
          type="button"
          disabled={!selectedKelompok}
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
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
                    Belum ada data anggota pada kelompok tani ini.
                  </div>
                  <button
                    type="button"
                    onClick={openAddModal}
                    className="text-xs font-semibold text-slate-900 underline underline-offset-2"
                  >
                    + Tambah anggota pertama
                  </button>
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
                        className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900 text-[11px] font-medium whitespace-nowrap"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Ubah</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(member)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-300 bg-white text-red-700 hover:bg-red-50 hover:border-red-300 text-[11px] font-medium whitespace-nowrap"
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
        >
          <div className="bg-white border border-slate-400 w-full max-w-lg p-5 sm:p-6 space-y-4">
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

            <form onSubmit={handleSave} className="space-y-3.5">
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
                  className="px-4 py-2 text-xs font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900"
                >
                  Simpan Anggota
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
        >
          <div className="bg-white border border-slate-400 w-full max-w-sm p-5 space-y-4">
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
                className="px-4 py-2 text-xs font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteAnggota(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="px-4 py-2 text-xs font-semibold bg-red-700 text-white hover:bg-red-800"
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
