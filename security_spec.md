# Spesifikasi Keamanan Firestore — BPP Kaway XVI

## 1. Invarian Data
1. Pengguna wajib terautentikasi (`request.auth != null`) untuk membaca atau menulis data miliknya sendiri, sedangkan hak akses admin (`syalimahharahap6@gmail.com`) tetap wajib terverifikasi email (`request.auth.token.email_verified == true`).
2. Data profil `users/{userId}` hanya boleh dibaca dan ditulis oleh pemilik UID yang sama (`request.auth.uid == userId`), atau admin terverifikasi (`syalimahharahap6@gmail.com`).
3. Setiap dokumen `kelompokTani`, `anggota`, dan `kegiatan` wajib mencantumkan `ownerId == request.auth.uid` saat pembuatan, dan `ownerId` bersifat tetap (*immutable*) pada operasi pembaruan.
4. Dokumen `anggota` dan `kegiatan` tidak boleh dibuat tanpa `kelompokId` induk yang benar-benar ada (`exists()`) dan dimiliki oleh penyuluh yang sama (`get(...).data.ownerId == request.auth.uid`).
5. Semua `createdAt` dan `updatedAt` harus menggunakan stempel waktu server (`request.time`), bukan nilai klien.
6. Operasi `list` wajib memeriksa `resource.data.ownerId == request.auth.uid || isAdmin()` tanpa melakukan pemanggilan `get()`/`exists()`.

## 2. Daftar Uji Penetrasi ("Dirty Dozen" Payloads)
1. **Unauthenticated Read/Write**: Permintaan baca/tulis tanpa `request.auth` -> `PERMISSION_DENIED`.
2. **Unverified Email Spoof**: Pengguna memiliki email admin namun `email_verified: false` -> `PERMISSION_DENIED`.
3. **Cross-User Profile PII Read**: Pengguna B mencoba `get /users/{userA}` -> `PERMISSION_DENIED`.
4. **Identity Spoofing on Create**: Pengguna A membuat `kelompokTani` dengan `ownerId: "userB"` -> `PERMISSION_DENIED`.
5. **Shadow Field Injection**: Payload `create` menyisipkan field liar `isApproved: true` -> ditolak oleh `keys().hasOnly(...)` -> `PERMISSION_DENIED`.
6. **Immutable Field Tampering**: Payload `update` mencoba mengubah `ownerId` atau `createdAt` -> `PERMISSION_DENIED`.
7. **Orphan Anggota Creation**: Membuat `anggota` dengan `kelompokId: "tidak-ada"` -> ditolak oleh `exists()` -> `PERMISSION_DENIED`.
8. **Cross-Tenant Anggota Injection**: Pengguna B membuat `anggota` mengarah ke `kelompokId` milik Pengguna A -> ditolak oleh `get().data.ownerId == request.auth.uid` -> `PERMISSION_DENIED`.
9. **Resource Poisoning (1MB String)**: Mengisi `nama` dengan string > 120 karakter atau ID dokumen > 128 karakter -> `PERMISSION_DENIED`.
10. **Invalid ID Characters**: Membuat dokumen dengan ID mengandung spasi/karakter spesial (`../etc`) -> ditolak oleh `isValidId()` -> `PERMISSION_DENIED`.
11. **Client-Forged Timestamp**: Mengirim `createdAt` atau `updatedAt` tidak sama dengan `request.time` -> `PERMISSION_DENIED`.
12. **Blanket List Scraping**: Query `list` pada `anggota` atau `kegiatan` tanpa filter `where('ownerId', '==', uid)` -> `PERMISSION_DENIED`.
