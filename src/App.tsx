/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { onAuthStateChanged, sendEmailVerification, signOut, User } from 'firebase/auth';
import { auth } from './firebase';
import {
  createAnggota,
  createDokumentasi,
  createKegiatan,
  createKelompokTani,
  deleteAnggota,
  deleteDokumentasi,
  deleteKegiatan,
  deleteKelompokTani,
  ensureUserProfile,
  saveUserReportProfile,
  seedSampleBppData,
  subscribeAnggota,
  subscribeDokumentasi,
  subscribeKegiatan,
  subscribeKelompokTani,
  subscribeUserProfile,
  updateAnggota,
  updateKegiatan,
  updateKelompokTani,
} from './services/bppFirestoreService';
import { DEFAULT_LAPORAN_PROFIL } from './data/mockWireframeData';
import {
  AnggotaKelompok,
  DokumentasiFoto,
  KegiatanPenyuluhan,
  KelompokTani,
  LaporanProfilPenyuluh,
  ScreenId,
} from './types';
import { SystemSidebarLayout } from './components/SystemSidebarLayout';
import { LoginScreen } from './components/screens/LoginScreen';
import { DashboardScreen } from './components/screens/DashboardScreen';
import { KelompokTaniScreen } from './components/screens/KelompokTaniScreen';
import { AnggotaScreen } from './components/screens/AnggotaScreen';
import { KegiatanScreen } from './components/screens/KegiatanScreen';
import { LaporanScreen } from './components/screens/LaporanScreen';

const PAGE_TITLES: Record<ScreenId, string> = {
  login: 'Masuk Portal',
  dashboard: 'Dashboard Penyuluhan',
  'kelompok-tani': 'Data Kelompok Tani',
  anggota: 'Data Anggota Kelompok',
  kegiatan: 'Pencatatan Kegiatan Diseminasi',
  laporan: 'Laporan Bulanan & Dokumentasi',
};

export default function App() {
  const [activeScreen, setActiveScreen] = useState<ScreenId>('login');

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [verificationBusy, setVerificationBusy] = useState<boolean>(false);
  const [verificationNotice, setVerificationNotice] = useState<string>('');
  const [seeding, setSeeding] = useState<boolean>(false);
  const [firestoreError, setFirestoreError] = useState<string>('');

  const [reportProfil, setReportProfil] = useState<LaporanProfilPenyuluh>(DEFAULT_LAPORAN_PROFIL);
  const [kelompokList, setKelompokList] = useState<KelompokTani[]>([]);
  const [anggotaList, setAnggotaList] = useState<AnggotaKelompok[]>([]);
  const [kegiatanList, setKegiatanList] = useState<KegiatanPenyuluhan[]>([]);
  const [dokumentasiList, setDokumentasiList] = useState<DokumentasiFoto[]>([]);
  const [selectedKelompokId, setSelectedKelompokId] = useState<string>('');
  const [pendingReportSearch, setPendingReportSearch] = useState<string>('');
  const [pendingReportSelection, setPendingReportSelection] = useState<{
    bulan: string;
    tahun: string;
    kegiatanId: string;
  } | null>(null);

  // Track Firebase Auth session
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthLoading(false);
      if (user) {
        if (user.emailVerified) {
          void ensureUserProfile(user);
        }
        setActiveScreen((prev) => (prev === 'login' ? 'dashboard' : prev));
      } else {
        setReportProfil(DEFAULT_LAPORAN_PROFIL);
        setKelompokList([]);
        setAnggotaList([]);
        setKegiatanList([]);
        setDokumentasiList([]);
        setSelectedKelompokId('');
        setActiveScreen('login');
      }
    });

    return () => unsubscribe();
  }, []);

  // Attach Firestore real-time listeners only when user is authenticated & verified
  useEffect(() => {
    if (!authUser || !authUser.emailVerified) return;

    setFirestoreError('');
    const fallbackName = authUser.displayName || authUser.email || 'Penyuluh Pertanian';

    const unsubProfil = subscribeUserProfile(
      authUser.uid,
      fallbackName,
      (profil) => setReportProfil(profil),
      (msg) => setFirestoreError(msg)
    );

    const unsubKelompok = subscribeKelompokTani(
      authUser.uid,
      (items) => {
        setKelompokList(items);
        setSelectedKelompokId((prev) => {
          if (prev && items.some((k) => k.id === prev)) return prev;
          return items[0]?.id ?? '';
        });
      },
      (msg) => setFirestoreError(msg)
    );

    const unsubAnggota = subscribeAnggota(
      authUser.uid,
      (items) => setAnggotaList(items),
      (msg) => setFirestoreError(msg)
    );

    const unsubKegiatan = subscribeKegiatan(
      authUser.uid,
      (items) => setKegiatanList(items),
      (msg) => setFirestoreError(msg)
    );

    const unsubDokumentasi = subscribeDokumentasi(
      authUser.uid,
      (items) => setDokumentasiList(items),
      (msg) => setFirestoreError(msg)
    );

    return () => {
      unsubProfil();
      unsubKelompok();
      unsubAnggota();
      unsubKegiatan();
      unsubDokumentasi();
    };
  }, [authUser]);

  const loggedInUserName =
    reportProfil.namaPenyuluh || authUser?.displayName || authUser?.email || 'Penyuluh Pertanian';

  const handleLogout = async () => {
    await signOut(auth);
    setActiveScreen('login');
  };

  const handleResendVerification = async () => {
    if (!authUser) return;
    setVerificationBusy(true);
    setVerificationNotice('');
    try {
      await sendEmailVerification(authUser);
      setVerificationNotice('Email verifikasi telah dikirim ulang. Periksa kotak masuk atau spam Anda.');
    } catch (err) {
      setVerificationNotice(
        err instanceof Error ? err.message : 'Gagal mengirim ulang email verifikasi.'
      );
    } finally {
      setVerificationBusy(false);
    }
  };

  const handleReloadVerification = async () => {
    if (!auth.currentUser) return;
    setVerificationBusy(true);
    setVerificationNotice('');
    try {
      await auth.currentUser.reload();
      const refreshed = auth.currentUser;
      setAuthUser({ ...refreshed } as User);
      if (refreshed.emailVerified) {
        void ensureUserProfile(refreshed);
        setVerificationNotice('');
      } else {
        setVerificationNotice(
          'Email belum terverifikasi. Silakan klik tautan verifikasi di email Anda lalu muat ulang.'
        );
      }
    } finally {
      setVerificationBusy(false);
    }
  };

  // Firestore CRUD handlers
  const handleSaveReportProfil = async (profil: LaporanProfilPenyuluh) => {
    if (!authUser) return;
    await saveUserReportProfile(authUser, profil);
  };

  const handleAddKelompok = async (data: Omit<KelompokTani, 'id'>) => {
    if (!authUser) return;
    await createKelompokTani(authUser.uid, data);
  };

  const handleUpdateKelompok = async (updated: KelompokTani) => {
    await updateKelompokTani(updated);
  };

  const handleDeleteKelompok = async (id: string) => {
    const childAnggotaIds = anggotaList
      .filter((a) => a.kelompokId === id)
      .map((a) => a.id);
    const childKegiatanIds = kegiatanList
      .filter((k) => k.kelompokId === id)
      .map((k) => k.id);
    await deleteKelompokTani(id, childAnggotaIds, childKegiatanIds);
  };

  const handleAddAnggota = async (data: Omit<AnggotaKelompok, 'id'>) => {
    if (!authUser) return;
    await createAnggota(authUser.uid, data);
  };

  const handleUpdateAnggota = async (updated: AnggotaKelompok) => {
    await updateAnggota(updated);
  };

  const handleDeleteAnggota = async (id: string) => {
    await deleteAnggota(id);
  };

  const handleAddKegiatan = async (data: Omit<KegiatanPenyuluhan, 'id'>): Promise<string> => {
    if (!authUser) return '';
    return await createKegiatan(authUser.uid, data);
  };

  const handleUpdateKegiatan = async (updated: KegiatanPenyuluhan) => {
    await updateKegiatan(updated);
  };

  const handleDeleteKegiatan = async (id: string) => {
    await deleteKegiatan(id);
  };

  const handleAddDokumentasi = async (data: Omit<DokumentasiFoto, 'id'>) => {
    if (!authUser) return;
    await createDokumentasi(authUser.uid, data);
  };

  const handleDeleteDokumentasi = async (id: string) => {
    await deleteDokumentasi(id);
  };

  const handleSeedSampleData = async () => {
    if (!authUser) return;
    setSeeding(true);
    try {
      await seedSampleBppData(authUser.uid, loggedInUserName);
    } finally {
      setSeeding(false);
    }
  };

  const handleOpenAnggotaForKelompok = (kelompokId: string) => {
    setSelectedKelompokId(kelompokId);
    setActiveScreen('anggota');
  };

  if (!authUser || activeScreen === 'login') {
    return (
      <LoginScreen
        authUser={authUser}
        authLoading={authLoading}
        onContinueToDashboard={() => setActiveScreen('dashboard')}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <SystemSidebarLayout
      activeScreen={activeScreen}
      onNavigate={setActiveScreen}
      onLogout={handleLogout}
      pageTitle={PAGE_TITLES[activeScreen]}
      loggedInUser={loggedInUserName}
      userEmail={authUser.email ?? undefined}
    >
      {!authUser.emailVerified && (
        <div className="mb-5 border border-amber-300 bg-amber-50 p-4 space-y-2.5 text-xs text-amber-950">
          <div className="font-semibold">
            Verifikasi Alamat Email Diperlukan untuk Mengakses Database Firestore
          </div>
          <p className="leading-relaxed">
            Akun <strong>{authUser.email}</strong> belum terverifikasi. Klik tautan verifikasi yang
            dikirim ke kotak masuk Anda agar dapat membaca dan menyimpan data ke database, atau
            masuk menggunakan <strong>Akun Google</strong>.
          </p>
          {verificationNotice && (
            <div className="text-xs font-medium text-slate-900">{verificationNotice}</div>
          )}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              disabled={verificationBusy}
              onClick={() => void handleReloadVerification()}
              className="px-3.5 py-1.5 font-semibold rounded-lg bg-[#14532D] text-white hover:bg-[#0F3F22] shadow-xs disabled:opacity-50"
            >
              Saya Sudah Verifikasi (Muat Ulang)
            </button>
            <button
              type="button"
              disabled={verificationBusy}
              onClick={() => void handleResendVerification()}
              className="px-3.5 py-1.5 font-medium rounded-lg border border-amber-400 bg-white text-amber-950 hover:bg-amber-100 shadow-xs disabled:opacity-50"
            >
              Kirim Ulang Email Verifikasi
            </button>
          </div>
        </div>
      )}

      {firestoreError && (
        <div className="mb-5 p-3 border border-red-300 bg-red-50 text-xs text-red-800">
          Terjadi kendala sinkronisasi database: {firestoreError}
        </div>
      )}

      {activeScreen === 'dashboard' && (
        <DashboardScreen
          kelompokList={kelompokList}
          anggotaList={anggotaList}
          kegiatanList={kegiatanList}
          dokumentasiList={dokumentasiList}
          onNavigate={setActiveScreen}
          onQuickSearchLaporan={(keyword) => {
            setPendingReportSearch(keyword);
            setActiveScreen('laporan');
          }}
          onSeedSampleData={authUser.emailVerified ? handleSeedSampleData : undefined}
          seeding={seeding}
        />
      )}

      {activeScreen === 'kelompok-tani' && (
        <KelompokTaniScreen
          kelompokList={kelompokList}
          anggotaList={anggotaList}
          onAddKelompok={handleAddKelompok}
          onUpdateKelompok={handleUpdateKelompok}
          onDeleteKelompok={handleDeleteKelompok}
          onOpenAnggotaForKelompok={handleOpenAnggotaForKelompok}
        />
      )}

      {activeScreen === 'anggota' && (
        <AnggotaScreen
          kelompokList={kelompokList}
          anggotaList={anggotaList}
          selectedKelompokId={selectedKelompokId}
          onSelectKelompok={setSelectedKelompokId}
          onAddAnggota={handleAddAnggota}
          onUpdateAnggota={handleUpdateAnggota}
          onDeleteAnggota={handleDeleteAnggota}
        />
      )}

      {activeScreen === 'kegiatan' && (
        <KegiatanScreen
          kelompokList={kelompokList}
          kegiatanList={kegiatanList}
          dokumentasiList={dokumentasiList}
          loggedInUser={loggedInUserName}
          onAddKegiatan={handleAddKegiatan}
          onUpdateKegiatan={handleUpdateKegiatan}
          onDeleteKegiatan={handleDeleteKegiatan}
          onAddDokumentasi={handleAddDokumentasi}
          onDeleteDokumentasi={handleDeleteDokumentasi}
          onOpenInLaporan={(kegiatan) => {
            setPendingReportSelection({
              bulan: kegiatan.tanggal.slice(5, 7),
              tahun: kegiatan.tanggal.slice(0, 4),
              kegiatanId: kegiatan.id,
            });
            setActiveScreen('laporan');
          }}
        />
      )}

      {activeScreen === 'laporan' && (
        <LaporanScreen
          kelompokList={kelompokList}
          kegiatanList={kegiatanList}
          dokumentasiList={dokumentasiList}
          reportProfil={reportProfil}
          onSaveReportProfil={handleSaveReportProfil}
          onNavigateToKegiatan={() => setActiveScreen('kegiatan')}
          onAddDokumentasi={handleAddDokumentasi}
          onDeleteDokumentasi={handleDeleteDokumentasi}
          initialSearchKeyword={pendingReportSearch}
          onConsumeInitialSearch={() => setPendingReportSearch('')}
          initialSelection={pendingReportSelection}
          onConsumeInitialSelection={() => setPendingReportSelection(null)}
        />
      )}
    </SystemSidebarLayout>
  );
}
