import { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_LAPORAN_PROFIL,
  INITIAL_ANGGOTA,
  INITIAL_KEGIATAN,
  INITIAL_KELOMPOK_TANI,
} from '../data/mockWireframeData';
import {
  AnggotaKelompok,
  DokumentasiFoto,
  JenisKegiatanPenyuluhan,
  KegiatanPenyuluhan,
  KelompokTani,
  LaporanProfilPenyuluh,
} from '../types';

function clampString(value: string, maxLen: number, fallback = '-'): string {
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

function clampOptionalString(value: string | undefined, maxLen: number): string {
  return (value ?? '').trim().slice(0, maxLen);
}

function sanitizeCode(value: string, fallback: string): string {
  const cleaned = value.trim().replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 32);
  return cleaned.length >= 2 ? cleaned : fallback;
}

function sanitizeLogoDataUrl(value: string | undefined): string {
  const trimmed = (value ?? '').trim();
  if (!trimmed) return '';
  if (
    trimmed.length <= 250000 &&
    /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)
  ) {
    return trimmed;
  }
  return '';
}

export async function ensureUserProfile(
  user: User,
  overrideDisplayName?: string
): Promise<void> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(userRef);
    const resolvedName =
      overrideDisplayName?.trim() || user.displayName || user.email || 'Penyuluh Pertanian';
    const displayName = clampString(resolvedName, 120);
    const email = clampString(user.email || 'penyuluh@bpp.local', 160);

    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName,
        email,
        jabatan: DEFAULT_LAPORAN_PROFIL.jabatan,
        unitKerja: DEFAULT_LAPORAN_PROFIL.unitKerja,
        nipPenyuluh: DEFAULT_LAPORAN_PROFIL.nipPenyuluh,
        pangkatGol: DEFAULT_LAPORAN_PROFIL.pangkatGol,
        dasarPelaksanaan: DEFAULT_LAPORAN_PROFIL.dasarPelaksanaan,
        mediaPenyuluhan: DEFAULT_LAPORAN_PROFIL.mediaPenyuluhan,
        tempatSinopsis: DEFAULT_LAPORAN_PROFIL.tempatSinopsis,
        koordinatorNama: DEFAULT_LAPORAN_PROFIL.koordinatorNama,
        koordinatorNip: DEFAULT_LAPORAN_PROFIL.koordinatorNip,
        instansiPusat: DEFAULT_LAPORAN_PROFIL.instansiPusat,
        instansiKementerian: DEFAULT_LAPORAN_PROFIL.instansiKementerian,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        ...(overrideDisplayName?.trim() ? { displayName } : {}),
        email,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeUserProfile(
  uid: string,
  fallbackName: string,
  onData: (profile: LaporanProfilPenyuluh) => void,
  onError: (message: string) => void
): () => void {
  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  return onSnapshot(
    userRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData({
          ...DEFAULT_LAPORAN_PROFIL,
          namaPenyuluh: fallbackName || DEFAULT_LAPORAN_PROFIL.namaPenyuluh,
        });
        return;
      }
      const data = snapshot.data();
      onData({
        namaPenyuluh: String(data.displayName || fallbackName || DEFAULT_LAPORAN_PROFIL.namaPenyuluh),
        nipPenyuluh: String(data.nipPenyuluh ?? DEFAULT_LAPORAN_PROFIL.nipPenyuluh),
        pangkatGol: String(data.pangkatGol ?? DEFAULT_LAPORAN_PROFIL.pangkatGol),
        jabatan: String(data.jabatan ?? DEFAULT_LAPORAN_PROFIL.jabatan),
        unitKerja: String(data.unitKerja ?? DEFAULT_LAPORAN_PROFIL.unitKerja),
        dasarPelaksanaan: String(data.dasarPelaksanaan ?? DEFAULT_LAPORAN_PROFIL.dasarPelaksanaan),
        mediaPenyuluhan: String(data.mediaPenyuluhan ?? DEFAULT_LAPORAN_PROFIL.mediaPenyuluhan),
        tempatSinopsis: String(data.tempatSinopsis ?? DEFAULT_LAPORAN_PROFIL.tempatSinopsis),
        koordinatorNama: String(data.koordinatorNama ?? DEFAULT_LAPORAN_PROFIL.koordinatorNama),
        koordinatorNip: String(data.koordinatorNip ?? DEFAULT_LAPORAN_PROFIL.koordinatorNip),
        instansiPusat: String(data.instansiPusat ?? DEFAULT_LAPORAN_PROFIL.instansiPusat),
        instansiKementerian: String(
          data.instansiKementerian ?? DEFAULT_LAPORAN_PROFIL.instansiKementerian
        ),
        logoDataUrl: String(data.logoDataUrl ?? ''),
      });
    },
    (error) => {
      onError(error.message);
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function saveUserReportProfile(
  user: User,
  profil: LaporanProfilPenyuluh
): Promise<void> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(userRef);
    const payload = {
      displayName: clampString(profil.namaPenyuluh, 120, DEFAULT_LAPORAN_PROFIL.namaPenyuluh),
      email: clampString(user.email || 'penyuluh@bpp.local', 160),
      jabatan: clampString(profil.jabatan, 100, DEFAULT_LAPORAN_PROFIL.jabatan),
      unitKerja: clampString(profil.unitKerja, 120, DEFAULT_LAPORAN_PROFIL.unitKerja),
      nipPenyuluh: clampOptionalString(profil.nipPenyuluh, 60),
      pangkatGol: clampOptionalString(profil.pangkatGol, 80),
      dasarPelaksanaan: clampOptionalString(profil.dasarPelaksanaan, 160),
      mediaPenyuluhan: clampOptionalString(profil.mediaPenyuluhan, 160),
      tempatSinopsis: clampOptionalString(profil.tempatSinopsis, 80),
      koordinatorNama: clampOptionalString(profil.koordinatorNama, 120),
      koordinatorNip: clampOptionalString(profil.koordinatorNip, 60),
      instansiPusat: clampOptionalString(profil.instansiPusat, 120),
      instansiKementerian: clampOptionalString(profil.instansiKementerian, 120),
      logoDataUrl: sanitizeLogoDataUrl(profil.logoDataUrl),
      updatedAt: serverTimestamp(),
    };

    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeKelompokTani(
  uid: string,
  onData: (items: KelompokTani[]) => void,
  onError: (message: string) => void
): () => void {
  const path = 'kelompokTani';
  const q = query(collection(db, path), where('ownerId', '==', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: KelompokTani[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          kode: String(data.kode ?? ''),
          nama: String(data.nama ?? ''),
          desa: String(data.desa ?? ''),
          komoditas: String(data.komoditas ?? ''),
          ketua: String(data.ketua ?? ''),
          tahunBerdiri: Number(data.tahunBerdiri ?? 2020),
        };
      });
      items.sort((a, b) => a.kode.localeCompare(b.kode));
      onData(items);
    },
    (error) => {
      onError(error.message);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAnggota(
  uid: string,
  onData: (items: AnggotaKelompok[]) => void,
  onError: (message: string) => void
): () => void {
  const path = 'anggota';
  const q = query(collection(db, path), where('ownerId', '==', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: AnggotaKelompok[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          kelompokId: String(data.kelompokId ?? ''),
          nik: String(data.nik ?? ''),
          nama: String(data.nama ?? ''),
          jabatan: (data.jabatan as AnggotaKelompok['jabatan']) ?? 'Anggota',
          noHp: String(data.noHp ?? '-'),
          luasLahanHa: Number(data.luasLahanHa ?? 0),
          komoditas: String(data.komoditas ?? ''),
        };
      });
      items.sort((a, b) => a.nama.localeCompare(b.nama));
      onData(items);
    },
    (error) => {
      onError(error.message);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeKegiatan(
  uid: string,
  onData: (items: KegiatanPenyuluhan[]) => void,
  onError: (message: string) => void
): () => void {
  const path = 'kegiatan';
  const q = query(collection(db, path), where('ownerId', '==', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: KegiatanPenyuluhan[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          tanggal: String(data.tanggal ?? ''),
          kelompokId: String(data.kelompokId ?? ''),
          jenisKegiatan:
            (data.jenisKegiatan as JenisKegiatanPenyuluhan) ?? 'Penyuluhan Lapangan',
          materiDiseminasi: data.materiDiseminasi ? String(data.materiDiseminasi) : undefined,
          mediaPenyuluhan: data.mediaPenyuluhan ? String(data.mediaPenyuluhan) : undefined,
          lokasi: String(data.lokasi ?? ''),
          jumlahPeserta: Number(data.jumlahPeserta ?? 1),
          uraian: String(data.uraian ?? ''),
          hasilKegiatan: data.hasilKegiatan ? String(data.hasilKegiatan) : undefined,
          penyuluh: String(data.penyuluh ?? ''),
        };
      });
      items.sort((a, b) => b.tanggal.localeCompare(a.tanggal));
      onData(items);
    },
    (error) => {
      onError(error.message);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeDokumentasi(
  uid: string,
  onData: (items: DokumentasiFoto[]) => void,
  onError: (message: string) => void
): () => void {
  const path = 'dokumentasi';
  const q = query(collection(db, path), where('ownerId', '==', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: DokumentasiFoto[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          kegiatanId: data.kegiatanId ? String(data.kegiatanId) : undefined,
          periode: String(data.periode ?? ''),
          tanggal: String(data.tanggal ?? ''),
          judulKegiatan: String(data.judulKegiatan ?? ''),
          keterangan: String(data.keterangan ?? ''),
          fotoDataUrl: String(data.fotoDataUrl ?? ''),
        };
      });
      items.sort((a, b) => b.tanggal.localeCompare(a.tanggal));
      onData(items);
    },
    (error) => {
      onError(error.message);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createKelompokTani(
  uid: string,
  input: Omit<KelompokTani, 'id'>
): Promise<string> {
  const path = 'kelompokTani';
  try {
    const docRef = await addDoc(collection(db, path), {
      ownerId: uid,
      kode: sanitizeCode(input.kode, `KT-${Date.now().toString().slice(-4)}`),
      nama: clampString(input.nama, 120, 'Kelompok Tani'),
      desa: clampString(input.desa, 120, 'Kaway XVI'),
      komoditas: clampString(input.komoditas, 120, 'Padi Sawah'),
      ketua: clampString(input.ketua, 120, 'Ketua Kelompok'),
      tahunBerdiri: Math.min(2100, Math.max(1950, Math.round(input.tahunBerdiri) || 2026)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateKelompokTani(item: KelompokTani): Promise<void> {
  const path = `kelompokTani/${item.id}`;
  try {
    await updateDoc(doc(db, 'kelompokTani', item.id), {
      kode: sanitizeCode(item.kode, 'KT-001'),
      nama: clampString(item.nama, 120, 'Kelompok Tani'),
      desa: clampString(item.desa, 120, 'Kaway XVI'),
      komoditas: clampString(item.komoditas, 120, 'Padi Sawah'),
      ketua: clampString(item.ketua, 120, 'Ketua Kelompok'),
      tahunBerdiri: Math.min(2100, Math.max(1950, Math.round(item.tahunBerdiri) || 2026)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteKelompokTani(
  kelompokId: string,
  relatedAnggotaIds: string[],
  relatedKegiatanIds: string[]
): Promise<void> {
  const path = `kelompokTani/${kelompokId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'kelompokTani', kelompokId));
    relatedAnggotaIds.forEach((id) => batch.delete(doc(db, 'anggota', id)));
    relatedKegiatanIds.forEach((id) => batch.delete(doc(db, 'kegiatan', id)));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createAnggota(
  uid: string,
  input: Omit<AnggotaKelompok, 'id'>
): Promise<string> {
  const path = 'anggota';
  try {
    const docRef = await addDoc(collection(db, path), {
      ownerId: uid,
      kelompokId: input.kelompokId,
      nik: clampString(input.nik, 24, '0000'),
      nama: clampString(input.nama, 120, 'Anggota'),
      jabatan: input.jabatan,
      noHp: clampString(input.noHp, 24, '-'),
      luasLahanHa: Math.min(1000, Math.max(0, Number(input.luasLahanHa) || 0)),
      komoditas: clampString(input.komoditas, 120, 'Padi Sawah'),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAnggota(item: AnggotaKelompok): Promise<void> {
  const path = `anggota/${item.id}`;
  try {
    await updateDoc(doc(db, 'anggota', item.id), {
      nik: clampString(item.nik, 24, '0000'),
      nama: clampString(item.nama, 120, 'Anggota'),
      jabatan: item.jabatan,
      noHp: clampString(item.noHp, 24, '-'),
      luasLahanHa: Math.min(1000, Math.max(0, Number(item.luasLahanHa) || 0)),
      komoditas: clampString(item.komoditas, 120, 'Padi Sawah'),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAnggota(id: string): Promise<void> {
  const path = `anggota/${id}`;
  try {
    await deleteDoc(doc(db, 'anggota', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createKegiatan(
  uid: string,
  input: Omit<KegiatanPenyuluhan, 'id'>
): Promise<string> {
  const path = 'kegiatan';
  try {
    const docRef = await addDoc(collection(db, path), {
      ownerId: uid,
      tanggal: input.tanggal,
      kelompokId: input.kelompokId,
      jenisKegiatan: input.jenisKegiatan,
      materiDiseminasi: clampOptionalString(input.materiDiseminasi, 240),
      mediaPenyuluhan: clampOptionalString(input.mediaPenyuluhan, 200),
      lokasi: clampString(input.lokasi, 200, 'Kaway XVI'),
      jumlahPeserta: Math.min(5000, Math.max(1, Math.round(input.jumlahPeserta) || 1)),
      uraian: clampString(input.uraian, 4000, 'Penyuluhan lapangan'),
      hasilKegiatan: clampOptionalString(input.hasilKegiatan, 1000),
      penyuluh: clampString(input.penyuluh, 120, 'Penyuluh Pertanian'),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateKegiatan(item: KegiatanPenyuluhan): Promise<void> {
  const path = `kegiatan/${item.id}`;
  try {
    await updateDoc(doc(db, 'kegiatan', item.id), {
      tanggal: item.tanggal,
      kelompokId: item.kelompokId,
      jenisKegiatan: item.jenisKegiatan,
      materiDiseminasi: clampOptionalString(item.materiDiseminasi, 240),
      mediaPenyuluhan: clampOptionalString(item.mediaPenyuluhan, 200),
      lokasi: clampString(item.lokasi, 200, 'Kaway XVI'),
      jumlahPeserta: Math.min(5000, Math.max(1, Math.round(item.jumlahPeserta) || 1)),
      uraian: clampString(item.uraian, 4000, 'Penyuluhan lapangan'),
      hasilKegiatan: clampOptionalString(item.hasilKegiatan, 1000),
      penyuluh: clampString(item.penyuluh, 120, 'Penyuluh Pertanian'),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteKegiatan(id: string): Promise<void> {
  const path = `kegiatan/${id}`;
  try {
    await deleteDoc(doc(db, 'kegiatan', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createDokumentasi(
  uid: string,
  input: Omit<DokumentasiFoto, 'id'>
): Promise<string> {
  const path = 'dokumentasi';
  try {
    const cleanKegiatanId = (input.kegiatanId ?? '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
    const docRef = await addDoc(collection(db, path), {
      ownerId: uid,
      kegiatanId: cleanKegiatanId,
      periode: input.periode.slice(0, 7),
      tanggal: input.tanggal.slice(0, 10),
      judulKegiatan: clampString(input.judulKegiatan, 160, 'Dokumentasi Kegiatan'),
      keterangan: clampString(input.keterangan, 500, 'Dokumentasi lapangan penyuluhan'),
      fotoDataUrl: input.fotoDataUrl.slice(0, 500000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateDokumentasi(item: DokumentasiFoto): Promise<void> {
  const path = `dokumentasi/${item.id}`;
  try {
    const cleanKegiatanId = (item.kegiatanId ?? '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
    await updateDoc(doc(db, 'dokumentasi', item.id), {
      kegiatanId: cleanKegiatanId,
      periode: item.periode.slice(0, 7),
      tanggal: item.tanggal.slice(0, 10),
      judulKegiatan: clampString(item.judulKegiatan, 160, 'Dokumentasi Kegiatan'),
      keterangan: clampString(item.keterangan, 500, 'Dokumentasi lapangan penyuluhan'),
      fotoDataUrl: item.fotoDataUrl.slice(0, 500000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteDokumentasi(id: string): Promise<void> {
  const path = `dokumentasi/${id}`;
  try {
    await deleteDoc(doc(db, 'dokumentasi', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedSampleBppData(uid: string, penyuluhName: string): Promise<void> {
  const uidPrefix = uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 10) || 'user';
  const idMap = new Map<string, string>();

  try {
    // Batch 1: Create parent Kelompok Tani documents first so security rules' exists()/get() pass
    const batch1 = writeBatch(db);
    for (const poktan of INITIAL_KELOMPOK_TANI) {
      const docId = `${uidPrefix}_${poktan.id}`;
      idMap.set(poktan.id, docId);
      batch1.set(doc(db, 'kelompokTani', docId), {
        ownerId: uid,
        kode: poktan.kode,
        nama: poktan.nama,
        desa: poktan.desa,
        komoditas: poktan.komoditas,
        ketua: poktan.ketua,
        tahunBerdiri: poktan.tahunBerdiri,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch1.commit();

    // Batch 2: Create Anggota & Kegiatan referencing committed Kelompok Tani IDs
    const batch2 = writeBatch(db);
    for (const member of INITIAL_ANGGOTA) {
      const parentId = idMap.get(member.kelompokId);
      if (!parentId) continue;
      const docId = `${uidPrefix}_${member.id}`;
      batch2.set(doc(db, 'anggota', docId), {
        ownerId: uid,
        kelompokId: parentId,
        nik: member.nik,
        nama: member.nama,
        jabatan: member.jabatan,
        noHp: member.noHp,
        luasLahanHa: member.luasLahanHa,
        komoditas: member.komoditas,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const keg of INITIAL_KEGIATAN) {
      const parentId = idMap.get(keg.kelompokId);
      if (!parentId) continue;
      const docId = `${uidPrefix}_${keg.id}`;
      batch2.set(doc(db, 'kegiatan', docId), {
        ownerId: uid,
        tanggal: keg.tanggal,
        kelompokId: parentId,
        jenisKegiatan: keg.jenisKegiatan,
        materiDiseminasi: clampOptionalString(keg.materiDiseminasi, 240),
        mediaPenyuluhan: clampOptionalString(keg.mediaPenyuluhan, 200),
        lokasi: keg.lokasi,
        jumlahPeserta: keg.jumlahPeserta,
        uraian: keg.uraian,
        hasilKegiatan: clampOptionalString(keg.hasilKegiatan, 1000),
        penyuluh: clampString(penyuluhName || keg.penyuluh, 120),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch2.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'kelompokTani/seed');
  }
}
