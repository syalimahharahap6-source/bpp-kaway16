import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  Building2,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
  Sprout,
  User as UserIcon,
} from 'lucide-react';
import { auth, googleProvider } from '../../firebase';
import { ensureUserProfile } from '../../services/bppFirestoreService';
import { KementanLogo } from '../KementanLogo';

const KANTOR_BPP_PHOTO = '/assets/aistudio/WhatsApp_Image_2026-12-09_at_20.40.07_bb2c0528.jpeg';

interface LoginScreenProps {
  authUser: User | null;
  authLoading: boolean;
  onContinueToDashboard: () => void;
  onLogout: () => Promise<void>;
}

interface GalleryItem {
  id: string;
  src: string;
  alt: string;
  title: string;
  description: string;
}

const PENYULUHAN_GALLERY: GalleryItem[] = [
  {
    id: 'pendampingan-jagung',
    src: '/assets/aistudio/WhatsApp_Image_2026-12-09_at_20.35.57_bfec204c.jpeg',
    alt: 'Penyuluh BPP Kaway XVI bersama petani di lahan pertanaman jagung',
    title: 'Pendampingan Lahan Tanaman Jagung',
    description:
      'Kegiatan pendampingan penyuluh lapangan bersama kelompok tani pada hamparan budidaya jagung.',
  },
  {
    id: 'sosialisasi-tabela',
    src: '/assets/aistudio/WhatsApp_Image_2026-12-09_at_20.31.07_eacc707b.jpeg',
    alt: 'Penyuluh BPP Kaway XVI memperkenalkan alat tanam benih langsung tabela bersama petani',
    title: 'Sosialisasi Alat Tanam Benih Langsung (Tabela)',
    description:
      'Pengenalan serta persiapan penggunaan alat tanam benih langsung (drum seeder) di lahan sawah.',
  },
  {
    id: 'praktik-tanam-padi',
    src: '/assets/aistudio/WhatsApp_Image_2026-12-09_at_20.32.29_7ae2d331.jpeg',
    alt: 'Praktik lapangan penanaman padi sawah di Tumpok Ladang Kecamatan Kaway XVI',
    title: 'Praktik Tanam Padi Sawah Bersama Petani',
    description:
      'Pengawalan langsung pengisian benih dan praktik tanam padi sawah di wilayah Kecamatan Kaway XVI.',
  },
];

const INTERNAL_USERNAME_DOMAIN = '@bppkaway16.id';

function resolveLoginEmail(rawInput: string): { email: string | null; error?: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { email: null, error: 'Harap isi username atau email terlebih dahulu.' };
  }
  if (trimmed.includes('@')) {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(trimmed)) {
      return { email: null, error: 'Format email tidak valid. Contoh: nama@email.com' };
    }
    return { email: trimmed.toLowerCase() };
  }
  const normalized = trimmed.toLowerCase().replace(/[^a-z0-9._-]/g, '');
  if (normalized.length < 3) {
    return {
      email: null,
      error: 'Username minimal 3 karakter (huruf, angka, titik, garis bawah, atau tanda hubung).',
    };
  }
  if (normalized !== trimmed.toLowerCase()) {
    return {
      email: null,
      error: 'Username hanya boleh berisi huruf, angka, titik (.), garis bawah (_), atau strip (-).',
    };
  }
  return { email: `${normalized}${INTERNAL_USERNAME_DOMAIN}` };
}

function formatAccountLabel(email: string | null): string {
  if (!email) return '';
  if (email.endsWith(INTERNAL_USERNAME_DOMAIN)) {
    return `Username: ${email.replace(INTERNAL_USERNAME_DOMAIN, '')}`;
  }
  return email;
}

function translateAuthError(error: unknown): string {
  const msg = error instanceof Error ? error.message : String(error);
  if (msg.includes('popup-closed-by-user')) {
    return 'Jendela login Google ditutup sebelum selesai. Silakan coba lagi.';
  }
  if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password')) {
    return 'Username/email atau kata sandi tidak sesuai. Periksa kembali data masuk Anda.';
  }
  if (msg.includes('auth/user-not-found')) {
    return 'Akun tidak ditemukan. Silakan daftar akun baru atau masuk menggunakan Google.';
  }
  if (msg.includes('auth/email-already-in-use')) {
    return 'Email atau username tersebut sudah terdaftar. Silakan masuk menggunakan tab Masuk Akun.';
  }
  if (msg.includes('auth/weak-password')) {
    return 'Kata sandi terlalu singkat. Gunakan minimal 6 karakter.';
  }
  if (msg.includes('auth/operation-not-allowed')) {
    return 'Metode login Email/Kata Sandi belum diaktifkan di Firebase Console. Aktifkan provider Email/Password di Firebase Console atau gunakan tombol Masuk dengan Akun Google di bawah.';
  }
  if (msg.includes('auth/invalid-email')) {
    return 'Format email/username tidak valid.';
  }
  if (msg.includes('auth/unauthorized-domain')) {
    return 'Domain website ini belum didaftarkan di Firebase Authentication. Tambahkan domain ini (misalnya bpp-kaway16.vercel.app) pada menu Authentication → Settings → Authorized domains di Firebase Console.';
  }
  return `Gagal masuk: ${msg}`;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  authUser,
  authLoading,
  onContinueToDashboard,
  onLogout,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [usernameOrEmail, setUsernameOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const markImageBroken = (key: string) => {
    setBrokenImages((prev) => ({ ...prev, [key]: true }));
  };

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const resolved = resolveLoginEmail(usernameOrEmail);
    if (!resolved.email) {
      setErrorMsg(resolved.error ?? 'Username atau email tidak valid.');
      return;
    }

    if (!password.trim()) {
      setErrorMsg('Harap isi kata sandi terlebih dahulu.');
      return;
    }

    if (mode === 'register' && password.length < 6) {
      setErrorMsg('Kata sandi minimal 6 karakter.');
      return;
    }

    setBusy(true);
    try {
      const emailToUse = resolved.email;
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, emailToUse, password);
        onContinueToDashboard();
      } else {
        const cleanName = fullName.trim();
        const cred = await createUserWithEmailAndPassword(auth, emailToUse, password);
        if (cleanName) {
          await updateProfile(cred.user, { displayName: cleanName });
        }
        await ensureUserProfile(cred.user, cleanName || undefined);
        onContinueToDashboard();
      }
    } catch (error) {
      setErrorMsg(translateAuthError(error));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onContinueToDashboard();
    } catch (error) {
      setErrorMsg(translateAuthError(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 py-6 px-4 sm:px-6 lg:py-8">
      <div className="w-full max-w-6xl mx-auto space-y-5">
        <div className="bg-white border border-slate-300 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          <div className="lg:col-span-6 bg-gradient-to-b from-[#14532D] to-[#0E3A20] text-emerald-50 p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-5">
              <div className="flex items-center gap-3.5">
                <KementanLogo className="w-14 h-14 shrink-0" />
                <div>
                  <div className="text-[11px] font-mono text-amber-300 tracking-wide">
                    PEMERINTAH KABUPATEN ACEH BARAT
                  </div>
                  <div className="font-display text-sm sm:text-base font-bold text-white leading-snug">
                    Dinas Pertanian Tanaman Pangan &amp; Hortikultura
                  </div>
                  <div className="text-xs text-emerald-200">
                    Balai Penyuluhan Pertanian (BPP) Kecamatan Kaway XVI
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <h1 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug text-balance">
                  Sistem Informasi Pengelolaan Data dan Laporan Penyuluhan Pertanian Balai Penyuluh Pertanian
                </h1>
                <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
                  Portal kerja resmi Balai Penyuluhan Pertanian (BPP) Kecamatan Kaway XVI untuk
                  pendataan kelompok tani, anggota petani, pencatatan kegiatan lapangan, serta
                  penyusunan laporan bulanan berstandar pemerintah lengkap dengan dokumentasi foto.
                </p>
              </div>

              <div className="w-full overflow-hidden border border-emerald-700/80 bg-[#0B321B]">
                {brokenImages.kantor ? (
                  <div className="aspect-[16/9] w-full flex flex-col items-center justify-center gap-2 text-emerald-200 p-4 text-center">
                    <Building2 className="w-8 h-8 text-amber-300" />
                    <div className="text-xs font-semibold text-white">
                      Kantor Balai Penyuluhan Pertanian (BPP)
                    </div>
                    <div className="text-[11px] text-emerald-200">
                      Kecamatan Kaway XVI · Kabupaten Aceh Barat
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="aspect-[16/9] w-full overflow-hidden">
                      <img
                        src={KANTOR_BPP_PHOTO}
                        alt="Gedung Kantor Balai Penyuluhan Pertanian (BPP) Kecamatan Kaway XVI Aceh Barat"
                        referrerPolicy="no-referrer"
                        onError={() => markImageBroken('kantor')}
                        className="w-full h-full object-cover object-center"
                      />
                    </div>
                    <div className="border-t border-emerald-800/80 bg-[#0B321B] px-3.5 py-2">
                      <div className="text-[11px] font-mono text-amber-300">
                        Gedung Instansi BPP · Kecamatan Kaway XVI, Aceh Barat
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="border-t border-emerald-800/80 pt-4 space-y-2 text-xs text-emerald-100">
              <div className="font-semibold text-amber-300">Modul Layanan Terintegrasi</div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-emerald-100/95">
                <li>01. Basis Data Kelompok Tani &amp; Anggota</li>
                <li>02. Pencatatan Kegiatan Lapangan</li>
                <li>03. Dokumentasi Foto Kegiatan Penyuluhan</li>
                <li>04. Cetak Laporan Resmi A4 (PDF / DOCX)</li>
              </ul>
            </div>
          </div>

          <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-center bg-white">
            <div className="max-w-md w-full mx-auto space-y-6">
              <div className="space-y-1">
                <div className="text-xs font-mono text-[#14532D] font-semibold">
                  BPP KECAMATAN KAWAY XVI
                </div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Masuk ke Portal Penyuluh
                </h2>
                <p className="text-xs text-slate-500">
                  Gunakan username/email dan kata sandi, atau masuk langsung menggunakan akun Google.
                </p>
              </div>

              {authLoading ? (
                <div className="py-10 text-center text-xs text-slate-500 border border-slate-200 bg-slate-50">
                  Memeriksa sesi login...
                </div>
              ) : authUser ? (
                <div className="space-y-4">
                  <div className="p-4 border border-slate-300 bg-slate-50 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#14532D]">
                      <ShieldCheck className="w-4 h-4" />
                      <span>Sesi Aktif Penyuluh</span>
                    </div>
                    <div className="text-sm font-semibold text-slate-900">
                      {authUser.displayName || 'Penyuluh Pertanian'}
                    </div>
                    <div className="text-xs font-mono text-slate-600">
                      {formatAccountLabel(authUser.email)}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onContinueToDashboard}
                    className="w-full py-2.5 px-4 text-sm font-semibold text-white rounded-lg bg-[#15803D] hover:bg-[#166534] border border-[#14532D] shadow-sm hover:shadow active:shadow-inner cursor-pointer transition-all"
                  >
                    Lanjut ke Dashboard
                  </button>

                  <button
                    type="button"
                    onClick={() => void onLogout()}
                    className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 hover:border-slate-400 shadow-xs active:shadow-inner cursor-pointer transition-all"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Keluar dari Akun Ini</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 rounded-lg border border-slate-300 bg-slate-100 p-1 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setErrorMsg('');
                        setInfoMsg('');
                      }}
                      className={`py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                        mode === 'login'
                          ? 'bg-white text-slate-900 border border-slate-300 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                      }`}
                    >
                      Masuk Akun
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('register');
                        setErrorMsg('');
                        setInfoMsg('');
                      }}
                      className={`py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                        mode === 'register'
                          ? 'bg-white text-slate-900 border border-slate-300 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                      }`}
                    >
                      Daftar Penyuluh Baru
                    </button>
                  </div>

                  {errorMsg && (
                    <div className="p-3 border border-red-300 bg-red-50 text-xs text-red-800 leading-relaxed">
                      {errorMsg}
                    </div>
                  )}

                  {infoMsg && (
                    <div className="p-3 border border-emerald-300 bg-emerald-50 text-xs text-emerald-900 leading-relaxed">
                      {infoMsg}
                    </div>
                  )}

                  <form onSubmit={(e) => void handleCredentialsSubmit(e)} className="space-y-3.5">
                    {mode === 'register' && (
                      <div className="space-y-1">
                        <label
                          htmlFor="reg-fullname"
                          className="block text-xs font-semibold text-slate-800"
                        >
                          Nama Lengkap &amp; Gelar Penyuluh
                        </label>
                        <div className="relative">
                          <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="reg-fullname"
                            type="text"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Contoh: Rahmat Hidayat, SP"
                            className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#14532D]"
                          />
                        </div>
                      </div>
                    )}

                    <div className="space-y-1">
                      <label
                        htmlFor="login-username"
                        className="block text-xs font-semibold text-slate-800"
                      >
                        Username atau Email
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          id="login-username"
                          type="text"
                          value={usernameOrEmail}
                          onChange={(e) => setUsernameOrEmail(e.target.value)}
                          placeholder={
                            mode === 'login'
                              ? 'Contoh: rahmat_bpp atau nama@email.com'
                              : 'Buat username (mis. rahmat_bpp) atau email'
                          }
                          className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#14532D]"
                        />
                      </div>
                      {mode === 'register' && (
                        <p className="text-[11px] text-slate-500">
                          Gunakan huruf, angka, titik (.), garis bawah (_), atau strip (-) tanpa spasi.
                        </p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-semibold text-slate-800"
                      >
                        Kata Sandi
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          id="login-password"
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Minimal 6 karakter"
                          className="w-full pl-9 pr-10 py-2.5 text-sm border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#14532D]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-900"
                          aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full py-2.5 px-4 text-sm font-semibold text-white rounded-lg bg-[#15803D] hover:bg-[#166534] border border-[#14532D] shadow-sm hover:shadow active:shadow-inner cursor-pointer transition-all disabled:opacity-60"
                    >
                      {busy
                        ? 'Memproses...'
                        : mode === 'login'
                          ? 'Masuk'
                          : 'Daftar Akun Penyuluh'}
                    </button>
                  </form>

                  <div className="relative flex items-center py-1">
                    <div className="flex-grow border-t border-slate-200" />
                    <span className="shrink mx-3 text-xs text-slate-500">atau masuk cepat dengan</span>
                    <div className="flex-grow border-t border-slate-200" />
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleGoogleLogin()}
                    className="w-full inline-flex items-center justify-center gap-2.5 py-2.5 px-4 text-sm font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 hover:border-slate-400 shadow-xs hover:shadow-sm active:shadow-inner cursor-pointer transition-all disabled:opacity-60"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                      />
                    </svg>
                    <span>Masuk dengan Akun Google</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <section
          aria-label="Ucapan Selamat Datang dan Dokumentasi Kegiatan BPP"
          className="bg-white border border-slate-300 overflow-hidden"
        >
          <div className="bg-[#0F3F22] border-b border-emerald-900 py-3 px-4 overflow-hidden">
            <div className="bpp-marquee-wrapper">
              <div className="bpp-marquee-track items-center text-white font-display font-bold text-base sm:text-lg tracking-wide whitespace-nowrap">
                <span className="pr-12 text-amber-300">
                  Selamat Datang di BPP (Balai Penyuluh Pertanian) Kecamatan Kaway XVI · Kabupaten Aceh Barat
                </span>
                <span className="pr-12 text-white">
                  Portal Resmi Pengelolaan Data &amp; Laporan Penyuluhan Pertanian
                </span>
                <span className="pr-12 text-amber-300" aria-hidden="true">
                  Selamat Datang di BPP (Balai Penyuluh Pertanian) Kecamatan Kaway XVI · Kabupaten Aceh Barat
                </span>
                <span className="pr-12 text-white" aria-hidden="true">
                  Portal Resmi Pengelolaan Data &amp; Laporan Penyuluhan Pertanian
                </span>
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-5 bg-slate-50">
            {PENYULUHAN_GALLERY.map((item) => {
              const isBroken = Boolean(brokenImages[item.id]);
              return (
                <article
                  key={item.id}
                  className="bg-white border border-slate-300 flex flex-col overflow-hidden"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-emerald-950 border-b border-slate-200">
                    {isBroken ? (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 text-center text-emerald-100">
                        <Sprout className="w-7 h-7 text-amber-300" />
                        <div className="text-xs font-semibold">{item.title}</div>
                      </div>
                    ) : (
                      <img
                        src={item.src}
                        alt={item.alt}
                        referrerPolicy="no-referrer"
                        onError={() => markImageBroken(item.id)}
                        className="w-full h-full object-cover object-center"
                      />
                    )}
                  </div>
                  <div className="p-3.5 space-y-1 flex-1">
                    <h3 className="font-display text-sm font-bold text-slate-900 leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
