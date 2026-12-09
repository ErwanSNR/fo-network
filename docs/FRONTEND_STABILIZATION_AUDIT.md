# Audit Stabilisasi Frontend DATACORE

> Historical snapshot written before the Phase 1 and Phase 2 stabilization reports. Findings and recommendations below describe that earlier state, not the current QA baseline; see those reports and the current source before acting on them.

**Cakupan:** workspace Next.js `C:\Users\LEGION\DATACORE`, diperiksa read-only. Tidak ada perubahan pada aplikasi, konfigurasi, Prisma, database, migration, backend, atau Git history. Satu-satunya file yang dibuat oleh audit ini adalah laporan ini.

## Kondisi frontend saat ini

Frontend sudah memiliki UI demo pada App Router: dashboard, kabel, closure, connections, clients, topology, tracing, dan settings. Stack yang terpasang adalah Next.js 16.4.6, React 19.3, TypeScript strict, dan Tailwind CSS 4. Data UI berasal dari mock lokal; belum ada API, autentikasi, atau persistensi layanan.

Sebelum laporan ini dibuat, branch aktif `master` memiliki **9 file tracked yang berubah dan 18 path untracked** (27 baris status). Perubahan mencakup konfigurasi, halaman, dokumentasi, mock, schema, API helpers, dan scaffold Prisma. Semuanya merupakan pekerjaan lokal yang belum di-commit dan harus dipertahankan. Status tersebut diperiksa kembali tanpa melakukan reset, checkout, pemindahan, atau penghapusan.

Laporan implementasi sebelumnya mencatat lint, typecheck, 8 tes helper, build Next.js langsung, dan smoke check browser berhasil. Tes yang ada hanya menguji fondasi API; tidak ada tes UI otomatis. Build dijalankan dengan `npx next build`, bukan `npm run build`.

## File/bagian yang siap digunakan

- Halaman dan shell demo: `src/app/`, [app-shell.tsx](../src/components/app-shell.tsx), dan [ui.tsx](../src/components/ui.tsx). Navigasi, pencarian/filter/sort, drawer/form kabel, dan tampilan detail tersedia.
- Domain demo: [network.ts](../src/mocks/network.ts) dan [frontend.ts](../src/types/frontend.ts) memisahkan objek serta relasi core-to-core dan client-to-core secara eksplisit.
- Feature screens: `src/features/dashboard/`, `src/features/inventory/`, `src/features/network/`, dan `src/features/settings/`.
- Fondasi validasi dan helper HTTP di `src/features/*/schemas.ts`, `src/schemas/`, `src/lib/api/`, serta tes di `tests/api/shared-foundation.test.ts` dapat dipakai sebagai bahan awal, bukan kontrak integrasi yang sudah disepakati.
- Dokumen keputusan domain seperti [OPEN_QUESTIONS.md](./OPEN_QUESTIONS.md), checklist persetujuan, serta laporan Stage 2B/2D1 berguna sebagai catatan historis dan keputusan yang masih terbuka.

Bagian di atas siap untuk demonstrasi, bukan untuk operasi atau input data produksi.

## File/bagian yang perlu diperbaiki

1. **Interaksi pan topology:** pada [topology-page.tsx](../src/features/network/topology-page.tsx), handler mengabaikan pointer bila target bukan elemen viewport. Canvas stage mengisi area viewport, sehingga drag pada latar stage tidak memulai pan. Fungsi pan perlu diperbaiki dan diberi tes/interaksi browser.
2. **Status verifikasi trace:** [tracing-page.tsx](../src/features/network/tracing-page.tsx) menampilkan `Unverified` di panel detail saat suatu langkah tidak memiliki status verifikasi. Status yang tidak tersedia perlu dibedakan dari nilai `Unverified` yang memang tercatat.
3. **Kontrak domain sebelum integrasi:** UI memakai ID mock seperti `CBL-001`, sedangkan schema Zod dan model Prisma memakai UUID; nama field/status dan cakupan data juga berbeda. UI belum memakai schema Zod tersebut. Jangan menghubungkannya ke backend sebelum pemetaan ID, field, status, dan envelope API disepakati.
4. **Cakupan mock:** layar core memuat 7 contoh, sementara ringkasan dashboard memakai agregat terpisah 132/76/48/8. Nilai ini sudah diberi label demo, tetapi bukan hasil perhitungan dari daftar core yang terlihat; pertahankan penjelasan ini atau satukan sumber data mock pada tahap perbaikan.
5. **Konfigurasi Prisma/build:** package masih memuat Prisma 7/PostgreSQL dan `npm run build` menjalankan `prisma generate`; `src/lib/db/prisma.ts` melempar error bila diimpor tanpa `DATABASE_URL`. UI saat ini tidak memanggilnya, tetapi scaffold ini perlu keputusan eksplisit sebelum build/deployment operasional. Tidak ada database URL nyata yang digunakan dalam audit.
6. **Dokumentasi current-state:** [PROJECT_OVERVIEW.md](./PROJECT_OVERVIEW.md) dan [SYSTEM_ARCHITECTURE.md](./SYSTEM_ARCHITECTURE.md) masih menyatakan tracing/topology UI belum ada atau ditunda. README juga belum merangkum route demo. Selaraskan dokumen status saat ini dengan implementasi; laporan Stage bertanggal dapat tetap menjadi arsip historis.
7. **Tes dan pemeliharaan UI:** tambahkan tes terarah untuk pan, trace known/unknown dan pemetaan status sebelum stabilisasi berikutnya. Styling utama terkonsentrasi di `src/app/globals.css` (533 baris); pertahankan pola yang ada atau pecah hanya bila ada kebutuhan konkret.

`tsconfig.json` saat ini memiliki alias `paths` tanpa `baseUrl`. Tidak ditemukan alasan untuk menambah `baseUrl` hanya berdasarkan pilihan editor; laporan sebelumnya mencatat typecheck berhasil.

## Urutan perbaikan yang disarankan

1. Lindungi seluruh perubahan lokal yang ada; jangan reset, checkout, hapus, atau memindahkan file.
2. Perbaiki pan topology dan representasi status verifikasi yang belum tersedia; tambahkan tes UI untuk interaksi tersebut.
3. Rapikan satu sumber kebenaran mock untuk core dan ringkasan dashboard, lalu verifikasi semua jalur trace eksplisit dan empty/unknown state.
4. Perbarui dokumentasi current-state dan jelaskan batas demo, API, serta scaffold Prisma. Pertahankan dokumen Stage sebagai riwayat.
5. Sebelum integrasi atau deployment, minta keputusan terpisah tentang backend/API, kontrak ID/status, dan penggunaan/isolasi Prisma. Setelah disetujui, validasi lint, typecheck, tes UI/API, dan build yang sesuai tanpa menghubungkan database yang belum disetujui.

Audit berhenti di sini; tidak ada implementasi stabilisasi yang dimulai.
