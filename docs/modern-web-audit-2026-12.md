# Audit Modern Web Guidance — seluruh katalog

Tanggal: 2026-12-21 · Cakupan: `src/` (130 file TSX, 1 CSS), `server.mjs`, `next.config.ts` · Katalog: 216 panduan

## Ringkasan

| Status | Jumlah | Arti |
|---|---|---|
| ⚠️ Temuan | 42 | Pola ada di kode dan melanggar aturan panduan |
| ✅ Sesuai | 26 | Pola ada di kode dan sudah sesuai |
| 💡 Peluang | 15 | Fitur belum ada, atau perbaikan opsional |
| ➖ Tidak relevan | 114 | Pola atau fitur itu tidak ada di proyek ini |
| 🔒 Terkunci | 19 | Panduan untuk fitur volatil/origin trial; butuh opt-in (`set-allow-volatile-features`), tidak dibuka tanpa izin |

Ke-42 panduan yang berstatus temuan menghasilkan **29 temuan unik**: 5 tinggi, 10 sedang, 14 rendah.

**Cara audit:** setiap panduan diambil lewat `retrieve`. Aturan MANDATORY/DO/DO NOT-nya dicocokkan dengan inventaris pola di kode (grep dan pembacaan file), lalu tiap temuan diverifikasi di lokasi kodenya. Batas dukungan browser memakai kebijakan bawaan: fitur *Baseline Widely available* boleh dipakai langsung, fitur yang lebih baru wajib punya fallback.

**Sudah diperbaiki sebelum audit ini:** `ime-safe-enter-submit` (10 handler) dan aturan `js` (13 tempat). Keduanya tidak dihitung lagi di bawah.

---

## Status perbaikan (2026-12-22)

25 dari 29 temuan sudah diperbaiki. Empat sisanya keputusan produk atau desain, sehingga sengaja tidak diubah. Semua perubahan belum di-commit.

| # | Status | Catatan |
|---|---|---|
| H1 | ✅ | `server.mjs`: `Origin` wajib cocok dengan `NEXT_PUBLIC_SITE_URL` atau host request. Jika tidak cocok, dibalas 403 sebelum sesi divalidasi |
| H2 | ✅ (report-only) | Nonce per request di `src/proxy.ts`, kebijakan di `src/lib/csp.ts`, laporan ke `/api/csp-report`. Tegakkan setelah laporan bersih; berikutnya Trusted Types |
| H3, H4 | ✅ | `components/ui/ModalDialog.tsx` (`<dialog>` + `showModal()`, `closedby` + fallback klik luar). 11 modal, command palette, dan drawer mobile sudah dimigrasi |
| H5 | ✅ | 61 field: `text-[16px] sm:text-[Npx]` |
| M1 | ✅ | `aria-label` / teks sr-only; info yang hanya ada di `title` dibuat terlihat atau diberi alternatif teks |
| M2 | ✅ | `copyToClipboard` diumumkan lewat `announce()` (`ariaNotify` + live region); fallback `execCommand` dihapus |
| M3 | ✅ | `components/ui/AnchoredPopover.tsx` (Popover API + polyfill kondisional); 7 dropdown dimigrasi |
| M4 | ✅ | Validasi native; tombol hanya nonaktif saat submit berjalan; aturan "password cocok" via `setCustomValidity`; `:user-invalid` |
| M5 | ✅ | `hooks/useVisibleInterval.ts`; polling VPS berhenti saat tab tersembunyi; animasi mock `/tools` hanya jalan saat terlihat |
| M6 | ✅ | `fetchPriority` + `loading` menggantikan `priority` |
| M7 | ✅ | `outline-hidden` + indikator `focus-visible` / `focus-within` |
| M8 | ✅ | Toast: tombol tutup, jeda saat hover/fokus, hanya sukses yang hilang otomatis; `<h1>` sr-only per tool |
| M9 | ✅ | "Move up/Move down" di menu ⋯ item VPS, posisi baru diumumkan |
| M10 | ✅ | `role="switch"` + `aria-checked`; tab percakapan memakai pola tablist dengan roving tabindex |
| L1–L9, L13 | ✅ | Sesuai kolom "Perbaikan" di bawah |
| L10, L11, L12, L14 | ➖ | Keputusan sistem desain/produk; tidak diubah |

Verifikasi: `tsc --noEmit` bersih; ESLint pada file yang berubah sama dengan baseline HEAD (tidak ada masalah baru); `next build` sukses; legacy-scan ulang hanya menyisakan 10 hit yang semuanya masuk kriteria `dropWhen`; smoke test CSP (semua `<script>` eksekusi membawa nonce, nonce berganti per request, endpoint laporan 204). Belum diuji: browser nyata (Safari/Firefox), pembaca layar, IME, dan perangkat mobile.

## Prioritas tinggi

### H1 — WebSocket terminal SSH tidak memvalidasi header `Origin`
- **Lokasi:** `server.mjs:35-54`
- **Panduan:** `security` (§WebSocket)
- **Masalah:** handshake `/api/ssh/ws` hanya memeriksa cookie sesi. `Origin` tidak dicek, padahal endpoint ini memberi akses shell ke VPS pengguna. Cookie Supabase berstatus `SameSite=Lax`, jadi serangan lintas-situs biasa sudah tertahan. Yang belum tertahan adalah subdomain lain di situs yang sama (same-site), dan kalau cookie berubah, perlindungan ini hilang sama sekali.
- **Perbaikan:** sebelum `handleUpgrade`, tolak dengan `403` jika `req.headers.origin` tidak persis sama dengan origin aplikasi dari env. Origin yang kosong juga ditolak.

### H2 — Tidak ada Content-Security-Policy
- **Lokasi:** `next.config.ts:8-22`. Komentarnya menyebut "Tweak the CSP", tetapi header CSP-nya tidak ada.
- **Panduan:** `security`, `trusted-types`
- **Masalah:** tidak ada `frame-ancestors` (baru ada `X-Frame-Options: DENY`). Tanpa CSP, Trusted Types juga tidak bisa dipasang.
- **Perbaikan:** CSP berbasis nonce via proxy Next 16. Mulai dengan `Content-Security-Policy-Report-Only` plus `Reporting-Endpoints` selama beberapa hari, lalu tegakkan. Tambahkan `frame-ancestors 'none'`. Setelah stabil, tambahkan `require-trusted-types-for 'script'`.

### H3 — 12 modal dibuat dari `<div>`, bukan `<dialog>` native
- **Lokasi:** `ai/billing/AddFundsModal.tsx:16`, `ai/keys/CreateKeyModal.tsx:16`, `ai/keys/DeleteKeyButton.tsx:105`, `ai/keys/EditKeyModal.tsx:135`, `balance/redeem-modal.tsx:93`, `settings/danger/delete-account-card.tsx:47`, `settings/security/sign-out-everywhere-button.tsx:25`, `vps/byok/page.tsx:419`, `vps/reinstall/page.tsx:941`, `vps-view.tsx:366`, command palette `shell.tsx:1304` (semua di `app/dashboard/`)
- **Panduan:** `dialog`, `light-dismiss-a-dialog`, `platform-controls-dismiss-dialog`, `prevent-page-scroll-under-modal-dialog`, `accessibility`, `html`
- **Masalah:**
  - Konten di belakang modal tidak `inert`, jadi Tab bisa keluar dari modal.
  - Fokus tidak dikembalikan ke tombol pemicu saat modal ditutup.
  - 5 konfirmasi destruktif (hapus akun, sign out everywhere, hapus/reinstall/aksi VPS) tidak punya `role`, nama aksesibel, maupun penutup Esc. Gestur back di Android juga tidak menutupnya.
  - 3 modal mengunci scroll lewat `document.body.style.overflow` (`CreateKeyModal.tsx:87` dan dua lainnya), padahal panduan melarangnya karena menimbulkan pergeseran layout.
- **Perbaikan:** satu komponen `<dialog>` bersama yang dibuka dengan `showModal()` (Baseline widely available). Dengan itu, `inert`, Esc, back gesture, dan pengembalian fokus ditangani browser. Hapus `role="dialog"`, `aria-modal`, handler Esc manual, dan kunci overflow. `autofocus` diletakkan pada tombol aman (Batal) di konfirmasi destruktif. Light dismiss memakai `closedby="any"` plus fallback klik di luar kotak, karena Safari belum mendukung `closedby`.

### H4 — Drawer navigasi mobile bukan modal
- **Lokasi:** `app/dashboard/shell.tsx:2387` (`MobileDrawer`)
- **Panduan:** `navigation-drawer`, `platform-controls-dismiss-dialog`
- **Masalah:** overlay `fixed inset-0` tanpa Esc dan tanpa pemindahan fokus, dan halaman di belakangnya tetap bisa di-Tab. Ini navigasi utama di mobile.
- **Perbaikan:** `<dialog>` + `showModal()`, digeser masuk dari kiri, dengan tombol tutup yang terlihat.

### H5 — 61 field teks ber-font < 16px sehingga iOS Safari men-zoom saat field difokus
- **Lokasi:** komponen bersama `components/ui/input.tsx:14` (14px), `PasswordField.tsx:66` (14px), `textarea.tsx`, ditambah 58 field lain di 26 file. Terbanyak di `vps/byok` (9), `vps/reset` (5), dan `chat/custom-commands` (4).
- **Panduan:** `forms` (`font-size: max(1rem, 1em)`), `form-factor-adaptation`
- **Masalah:** form sign-in, sign-up, forgot, dan reset password semuanya ter-zoom di iPhone. Proyek sudah tahu polanya: composer chat memakai `text-[16px] sm:text-[14px]`. Pola itu belum diterapkan di tempat lain.
- **Perbaikan:** ubah dasar ketiga komponen bersama menjadi `text-[16px] sm:text-[14px]`, lalu ganti field inline yang lain dengan pola yang sama.

---

## Prioritas sedang

### M1 — Tombol ikon tanpa nama aksesibel, dan tooltip lewat `title`
- **Lokasi (tanpa nama sama sekali):** `vps-view.tsx:735`, `vps-view.tsx:1046`, `vps/reinstall/page.tsx:945` (tombol X)
- **Lokasi (dinamai hanya lewat `title`):** `views.tsx:3580` (Copy response)
- **Panduan:** `accessibility`, `html`, `tooltip`
- **Masalah:** `title` tidak bisa diakses lewat keyboard maupun sentuhan, dan bukan mekanisme penamaan yang andal. Ada 65 pemakaian `title` sebagai tooltip.
- **Perbaikan:** `aria-label` di setiap tombol ikon. Tooltip yang benar-benar perlu memakai pola tooltip yang bisa dipicu fokus.

### M2 — Tombol salin: hasilnya tidak diumumkan, dan masih ada fallback `execCommand`
- **Lokasi:** `lib/utils.ts:103-129`, semua pemakai `copyToClipboard`
- **Panduan:** `copy-button`
- **Masalah:** `navigator.clipboard.writeText` sudah widely available sejak 2020 dan situs berjalan di HTTPS, jadi fallback `document.execCommand('copy')` tidak lagi diperlukan. Umpan balik "Copied" hanya berupa ganti ikon/`title`, sehingga pembaca layar tidak mendengar apa-apa.
- **Perbaikan:** hapus fallback `execCommand`. Umumkan hasil salin (berhasil atau gagal) lewat elemen `role="status"` di samping tombol, dengan `opacity` dan bukan `display: none`.

### M3 — Dropdown dan menu dibuat manual
- **Lokasi:**
  - Backdrop `<button class="fixed inset-0">` tak terlihat: `views.tsx:2046`, `:2126`, `:4186`, `:4323`
  - `role="menu"` tanpa navigasi panah, ditambah listener `mousedown`/`keydown` manual: `shell.tsx:1745`
  - Posisi menu portal dihitung ulang tiap scroll/resize: `shell.tsx:2176`
- **Panduan:** `menu`, `viewport-aware-dropdowns`, `html`
- **Perbaikan:**
  - `popover="auto"` memberi light dismiss, Esc, dan top layer tanpa z-index maupun backdrop palsu. Popover baru *newly available* (Jan 2025), jadi wajib polyfill bersyarat `@oddbird/popover-polyfill` dengan deteksi `HTMLElement.prototype.popover`.
  - Hapus `role="menu"`/`menuitem` kecuali kontrak keyboard panahnya diimplementasikan.

### M4 — Form auth mematikan validasi native dan memblokir tombol submit
- **Lokasi:** `sign-in/SignInForm.tsx:44` (`noValidate`) dan `:88` (`disabled={!canSubmit}`). Pola yang sama ada di SignUpForm, ForgotPasswordForm, ResetPasswordForm, dan `change-password-form.tsx`.
- **Panduan:** `forms`, `autofill-sign-in-form`, `required-field-feedback`, `validate-input-after-interaction`, `accessible-error-announcement`
- **Masalah:**
  - Panduan: jangan menonaktifkan submit untuk memblokir validasi. Biarkan submit, lalu tandai field yang salah.
  - Email di sign-in/sign-up sebaiknya `autocomplete="username"` agar password manager mengenalinya sebagai identitas login. Field identitas juga perlu `spellCheck={false}` dan `autoCapitalize="none"`.
- **Perbaikan:** hapus `noValidate` (atau validasi di submit dan fokuskan field pertama yang salah). Tombol hanya dinonaktifkan saat `pending`. Styling error memakai `:user-invalid`.

### M5 — Polling di latar belakang dan animasi di luar layar
- **Lokasi (polling):** gambar tiap 3 detik di `shell.tsx:854`, SMS di `sms/workspace.tsx:424`, status VPS di `vps-view.tsx:139`
- **Lokasi (animasi):** mock di `/tools` (`chat-mock.tsx:48`, `image-mock.tsx:61`, `sms-mock.tsx:58`, `vps-mock.tsx:49`) memakai interval 22 ms yang terus berjalan meski di luar layar
- **Panduan:** `deprioritize-background-fetches`, `efficient-background-processing`, `performance`
- **Masalah:** polling tetap berjalan saat tab tersembunyi, dengan prioritas fetch normal.
- **Perbaikan:**
  - Lewati tick polling saat `document.hidden`, lalu lanjutkan di `visibilitychange`. `HeroBackdrop` sudah melakukan ini.
  - Fetch polling memakai `priority: "low"`. Ini aman, karena diabaikan di browser yang belum mendukung.
  - Mock dijeda dengan `IntersectionObserver`.

### M6 — Gambar hero memakai prop `priority` yang sudah deprecated di Next 16
- **Lokasi:** `components/ui/HeroBackdrop.tsx:66`
- **Panduan:** `optimize-image-priority`, `performance`; dokumen Next 16 untuk `next/image`
- **Masalah:**
  - `priority` deprecated sejak Next 16.
  - Frame 2–4 berada di atas fold tetapi tersembunyi (`opacity-0`), sehingga ikut bersaing bandwidth dengan gambar LCP.
- **Perbaikan:**
  - Frame 0: `fetchPriority="high"` dan `loading="eager"`.
  - Frame 1–3: `fetchPriority="low"`.

### M7 — Indikator fokus lemah
- **Lokasi:** 29 file memakai `focus:outline-none`. Banyak input hanya mengganti warna border, misalnya `focus:border-[#3ecf8e]/40`. Tombol memakai `focus:` dan bukan `focus-visible:`.
- **Panduan:** `forms`, `accessibility`, `checkbox`, `color`
- **Masalah:** di mode forced-colors, indikator fokus hilang.
- **Perbaikan:** `focus-visible:outline-2 focus-visible:outline-offset-2`, atau `outline: 2px solid transparent` sebagai cadangan untuk forced colors.

### M8 — Toast hilang otomatis, dan dashboard tanpa `<h1>`
- **Lokasi:** `shell.tsx:389-392` (toast hilang setelah 4,5 detik tanpa tombol tutup); `<main>` dashboard (`shell.tsx`) tidak punya `<h1>`
- **Panduan:** `persistent-toast-notifications`, `html`, `accessibility`
- **Perbaikan:**
  - Toast diberi tombol tutup dan tidak hilang saat di-hover atau difokus. Informasinya juga harus tetap tersedia di UI.
  - Setiap view dashboard diberi satu `<h1>`.

### M9 — Urutan VPS hanya bisa diubah dengan drag mouse
- **Lokasi:** `shell.tsx:109-116` dan `:2078` (HTML5 DnD `onReorderVps`)
- **Panduan:** `drag-and-drop`
- **Masalah:** HTML5 drag-and-drop tidak berfungsi di layar sentuh, dan tidak ada alternatif keyboard.
- **Perbaikan:** tambah aksi "Pindah ke atas/bawah" (tombol atau menu). Drag tetap dipertahankan sebagai tambahan.

### M10 — State toggle dan tab tidak terekspos ke teknologi asistif
- **Lokasi:** `ConversationTab` di `views.tsx:2004` (Answer/Links/Images tanpa `aria-selected`/`aria-pressed`); toggle Active di `ai/keys/EditKeyModal.tsx:204` (hanya mengganti label)
- **Panduan:** `tabs`, `switch`
- **Perbaikan:** pola tab dengan `role="tab"`, `aria-selected`, dan penanda terpilih yang bukan sekadar warna. Toggle memakai `role="switch"` dengan `aria-checked`, seperti yang sudah dilakukan `chat/memory.tsx:335`.

---

## Prioritas rendah

| # | Temuan | Lokasi | Perbaikan |
|---|---|---|---|
| L1 | Scrollbar `thin` global di selector `*`, thumb sangat redup (`rgba(255,255,255,.12)`) | `app/globals.css:457-460` | Terapkan ke scroller tertentu. Tambah `@media (prefers-contrast: more)` dan `forced-colors` |
| L2 | `color-scheme` hanya via meta viewport | `app/layout.tsx:54`, `globals.css` | Tambah `:root { color-scheme: dark; }` (MANDATORY di `dark-mode`) |
| L3 | Blok kode yang bisa di-scroll tidak bisa dijangkau keyboard | `views.tsx:4892`, `chat/share/[token]/Transcript.tsx:166` | `<pre tabIndex={0} role="region" aria-label="…">` |
| L4 | Auto-grow textarea dihitung manual dengan JS | `views.tsx` (composer), `image/workspace.tsx` | `field-sizing: content` + `max-block-size`. JS hanya di `@supports not (field-sizing: content)` (newly available Jun 2026) |
| L5 | Thread chat panjang dirender penuh | daftar pesan di `views.tsx` | `content-visibility: auto; contain-intrinsic-size: auto 10rem` pada pesan di luar layar. Uji scroll ke atas dan navigasi keyboard |
| L6 | Sign-out tidak mengirim `Clear-Site-Data` | `app/auth/sign-out/route.ts` | Header `Clear-Site-Data: "cache", "cookies", "storage"` |
| L7 | Validasi redirect `next` berbasis `startsWith` | `app/auth/actions.ts:196`, `SignInForm.tsx:16` | `new URL(input, base).origin === base.origin`. Saat ini sudah aman, ini pengerasan |
| L8 | Tabel tanpa `<caption>` | `ai/vouchers`, `ai/models`, tabel markdown di `views.tsx` | `<caption>` (boleh disembunyikan secara visual) |
| L9 | `transition-all` | 7 file | Transisikan properti spesifik saja |
| L10 | 1.042 ukuran font dalam `px` (`text-[13px]` dll.) | seluruh UI | Keputusan sistem desain. Konversi bertahap ke `rem` agar preferensi ukuran font pengguna dihormati |
| L11 | Reveal saat scroll memakai IntersectionObserver | `components/ui/Reveal.tsx` | Opsional: `animation-timeline: view()` di dalam `@supports` (dekoratif, tanpa fallback) |
| L12 | Field konfirmasi password di sign-up | `sign-up/SignUpForm.tsx:92` | Opsional: cukup satu field plus toggle tampil (sudah ada) |
| L13 | `FormError` memakai `role="alert"` sekaligus `aria-live="polite"`; skeleton tanpa `aria-busy` | `components/ui/FormError.tsx:16`, `sign-in/page.tsx:18` | Pilih salah satu. Live region dipasang kosong lebih dulu, baru diisi teks |
| L14 | Privasi: GA dan PostHog dimuat di halaman terautentikasi (saldo, billing); cookie Supabase tidak `HttpOnly` (batasan `@supabase/ssr`) | `app/layout.tsx:75`, `PostHogProvider.tsx` | Informasi. Pertimbangkan menonaktifkan GA di `/dashboard` |

---

## Yang sudah sesuai

- `autocomplete` password: `current-password` di sign-in, `new-password` di sign-up/reset/ubah password.
- Toggle tampilkan password memakai `aria-pressed`.
- ModelTable sudah memenuhi `sortable-table` dan `dynamic-sort`: tombol di `<th>`, `aria-sort`, dan live region.
- Reduced motion ditangani per komponen, tanpa aturan global `0.01ms`.
- `.reveal` memakai `@media (scripting: enabled)`, jadi konten tidak hilang tanpa JS.
- `HeroBackdrop` berhenti saat tab tersembunyi.
- HSTS, `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP, dan CORP sudah terpasang.
- SVG disanitasi dengan DOMPurify, output highlight.js di-escape, dan JSON-LD di-escape.
- `lang="en"`, viewport, dan `themeColor` sudah ada. Halaman publik masing-masing punya satu `<h1>` dan satu `<main>`.
- next/font mengatur metrik font fallback.
- Composer chat memakai font 16px di mobile.

## Urutan pengerjaan yang disarankan

1. **H1** dan **H5**: kecil, berdampak langsung, dan berisiko rendah.
2. **H3**, **H4**, lalu **M3**: komponen `<dialog>` dan popover bersama. Ini menyelesaikan 9 panduan sekaligus.
3. **H2**: CSP dalam mode report-only dulu.
4. **M1–M10**, lalu temuan rendah.

---

## Cakupan per panduan (216)

| Kategori | Panduan | Status | Catatan |
|---|---|---|---|
| ui-behaviors | `2d-panning` | 🔒 Terkunci | Fitur volatil (relevan untuk pan/zoom DiagramViewer) |
| ui-behaviors | `anchor-positioning-tab-underline` | ➖ Tidak relevan | Pola tidak ada |
| ui-behaviors | `animate-element-entry-exit` | 💡 Peluang | Modal/dropdown muncul-hilang tanpa animasi keluar |
| ui-behaviors | `animate-to-from-top-layer` | 💡 Peluang | Setelah H3/M3 memakai top layer |
| ui-behaviors | `carousel-snap-highlights` | ➖ Tidak relevan | Tidak ada carousel |
| ui-behaviors | `consistent-cross-document-transitions` | ➖ Tidak relevan | SPA |
| ui-behaviors | `cross-document-transitions` | ➖ Tidak relevan | SPA |
| ui-behaviors | `custom-button-actions` | ➖ Tidak relevan | Pola tidak ada |
| ui-behaviors | `declarative-dialog-popover-control` | 💡 Peluang | Setelah H3; invoker commands butuh polyfill |
| ui-behaviors | `directional-navigation-transitions` | ➖ Tidak relevan | Pola tidak ada |
| ui-behaviors | `drag` | ➖ Tidak relevan | Tidak ada elemen melayang yang digeser |
| ui-behaviors | `drag-and-drop` | ⚠️ Temuan | M9 — reorder VPS hanya dengan mouse |
| ui-behaviors | `dynamic-sibling-animations` | ➖ Tidak relevan | Pola tidak ada |
| ui-behaviors | `dynamic-sort` | ✅ Sesuai | ModelTable: React memindahkan node berkey |
| ui-behaviors | `group-element-transitions` | ➖ Tidak relevan | Pola tidak ada |
| ui-behaviors | `highlight-text-ranges` | ➖ Tidak relevan | Pencarian terminal ditangani xterm |
| ui-behaviors | `interactive-content-reveal` | ➖ Tidak relevan | Pola tidak ada |
| ui-behaviors | `interest-triggered-action-previews` | ➖ Tidak relevan | Pola tidak ada |
| ui-behaviors | `light-dismiss-a-dialog` | ⚠️ Temuan | H3 |
| ui-behaviors | `motion` | ⚠️ Temuan | L9 — `transition-all`; reduced motion sudah ditangani per komponen |
| ui-behaviors | `move-dom-element-without-losing-state` | ➖ Tidak relevan | Pola tidak ada |
| ui-behaviors | `parallax-scroll-effects` | ➖ Tidak relevan | Pola tidak ada |
| ui-behaviors | `persistent-top-layer-ui` | ➖ Tidak relevan | Pola tidak ada |
| ui-behaviors | `physics-based-easing` | ➖ Tidak relevan | Pola tidak ada |
| ui-behaviors | `platform-controls-dismiss-dialog` | ⚠️ Temuan | H3, H4 — Esc/back gesture tidak menutup beberapa dialog |
| ui-behaviors | `prevent-page-scroll-under-modal-dialog` | ⚠️ Temuan | H3 — kunci `overflow` di body |
| ui-behaviors | `same-document-transitions` | ➖ Tidak relevan | Pola tidak ada |
| ui-behaviors | `scoped-component-transitions` | ➖ Tidak relevan | Pola tidak ada |
| ui-behaviors | `scroll-completion-effects` | ➖ Tidak relevan | Pola tidak ada |
| ui-behaviors | `scroll-entry-exit-effects` | 💡 Peluang | L11 — komponen Reveal |
| ui-behaviors | `scroll-snap-realtime-feedback` | ➖ Tidak relevan | Tidak ada scroll-snap |
| ui-behaviors | `scroll-snap-state-sync` | ➖ Tidak relevan | Tidak ada scroll-snap |
| ui-behaviors | `scroll-target-on-load` | ➖ Tidak relevan | `scroll-initial-target` belum Baseline; JS tetap |
| ui-behaviors | `scrollytelling` | ➖ Tidak relevan | Pola tidak ada |
| ui-behaviors | `search-hidden-content` | ➖ Tidak relevan | Tidak ada konten tersembunyi seperti accordion |
| ui-behaviors | `sortable-table` | ✅ Sesuai | ModelTable: tombol di `<th>`, `aria-sort`, live region |
| ui-behaviors | `spatial-navigation` | ➖ Tidak relevan | Pola tidak ada |
| ui-behaviors | `swipe-to-remove` | ➖ Tidak relevan | Pola tidak ada |
| ui-behaviors | `swipe-to-reveal` | ➖ Tidak relevan | Pola tidak ada |
| performance | `batch-analytics-events` | ➖ Tidak relevan | Batching ditangani SDK PostHog/GA |
| performance | `break-up-long-tasks` | ➖ Tidak relevan | Tidak ditemukan loop sinkron berat |
| performance | `calculate-total-foreground-time` | ➖ Tidak relevan | Tidak ada analitik kustom |
| performance | `conditional-async-dependencies` | ➖ Tidak relevan | Tidak ada polyfill |
| performance | `custom-ml-model-inference` | ➖ Tidak relevan | Pola tidak ada |
| performance | `data-parallel-computation` | ➖ Tidak relevan | Pola tidak ada |
| performance | `defer-rendering-heavy-content` | 💡 Peluang | L5 — thread chat panjang |
| performance | `defer-work-until-scroll-ends` | ✅ Sesuai | Listener scroll sudah pasif dan ringan |
| performance | `deliver-optimized-decorative-images` | ✅ Sesuai | next/image mengonversi ke AVIF/WebP |
| performance | `deprioritize-background-fetches` | ⚠️ Temuan | M5 |
| performance | `detect-initial-visibility-state` | ➖ Tidak relevan | Tidak ada analitik kustom |
| performance | `efficient-background-processing` | ⚠️ Temuan | M5 — animasi mock /tools tetap jalan di luar layar |
| performance | `faster-spa-view-transitions` | ➖ Tidak relevan | Ditangani router Next |
| performance | `flicker-free-client-side-ab-testing` | ➖ Tidak relevan | Tidak ada A/B test |
| performance | `full-session-analytics` | ➖ Tidak relevan | Ditangani SDK |
| performance | `identify-heavy-scripts` | ➖ Tidak relevan | Tidak ada kode RUM |
| performance | `identify-inp-causes` | ➖ Tidak relevan | Tidak ada kode RUM |
| performance | `improve-next-page-load-performance` | ➖ Tidak relevan | SPA; panduan melarang speculation rules untuk SPA |
| performance | `interaction-paint-timing` | ➖ Tidak relevan | Tidak ada kode RUM |
| performance | `interactions-in-complex-layouts` | ➖ Tidak relevan | Pola tidak ada |
| performance | `large-scene-rendering` | ➖ Tidak relevan | Pola tidak ada |
| performance | `lazy-load-video-and-audio` | ➖ Tidak relevan | Tidak ada video/audio |
| performance | `optimize-image-priority` | ⚠️ Temuan | M6 |
| performance | `optimize-preload-priority` | ✅ Sesuai | Preload font ditangani next/font |
| performance | `optimize-script-priority` | ✅ Sesuai | GA dimuat setelah hidrasi via @next/third-parties |
| performance | `out-of-order-html-streaming` | 🔒 Terkunci | Fitur volatil, perlu opt-in |
| performance | `performance` | ⚠️ Temuan | M5, M6 |
| performance | `resolution-optimized-pseudo-elements` | ➖ Tidak relevan | Pola tidak ada |
| performance | `schedule-tasks-by-priority` | ➖ Tidak relevan | Pola tidak ada |
| ui-components | `accordion` | ➖ Tidak relevan | Pola tidak ada |
| ui-components | `app-menus` | ➖ Tidak relevan | Pola tidak ada |
| ui-components | `breadcrumbs` | ✅ Sesuai | Separator `aria-hidden`; JSON-LD BreadcrumbList |
| ui-components | `card` | ➖ Tidak relevan | Pola tidak ada |
| ui-components | `carousel` | ➖ Tidak relevan | Tidak ada carousel |
| ui-components | `checkbox` | ✅ Sesuai | Checkbox native + `accent-color` |
| ui-components | `context-menu` | ➖ Tidak relevan | Tidak ada klik kanan |
| ui-components | `copy-button` | ⚠️ Temuan | M2 |
| ui-components | `dark-mode-toggle` | ➖ Tidak relevan | Hanya tema gelap (keputusan desain) |
| ui-components | `dialog` | ⚠️ Temuan | H3 |
| ui-components | `hovercard` | ➖ Tidak relevan | Pola tidak ada |
| ui-components | `menu` | ⚠️ Temuan | M3 |
| ui-components | `navbar` | ✅ Sesuai | NavbarClient dengan `aria-expanded` |
| ui-components | `navigation-drawer` | ⚠️ Temuan | H4 |
| ui-components | `persistent-app-tours` | ➖ Tidak relevan | Pola tidak ada |
| ui-components | `persistent-toast-notifications` | ⚠️ Temuan | M8 |
| ui-components | `progress` | ➖ Tidak relevan | Tidak ada progress bar |
| ui-components | `progress-ring` | ➖ Tidak relevan | Pola tidak ada |
| ui-components | `scrollspy` | ➖ Tidak relevan | Pola tidak ada |
| ui-components | `skeleton` | ⚠️ Temuan | L13 — skeleton tanpa `aria-busy` |
| ui-components | `spinner` | ✅ Sesuai | Loader `aria-hidden` di dalam tombol berteks |
| ui-components | `stack-drill-down` | ➖ Tidak relevan | Pola tidak ada |
| ui-components | `tabs` | ⚠️ Temuan | M10 — tab Answer/Links/Images tanpa state terpilih |
| ui-components | `toolbar` | ➖ Tidak relevan | Pola tidak ada |
| ui-components | `tooltip` | ⚠️ Temuan | M1 — tooltip via `title` |
| visual-design | `adapt-scrollbar-to-contrast-preferences` | ⚠️ Temuan | L1 |
| visual-design | `apply-webgl-shaders` | 🔒 Terkunci | Fitur volatil, perlu opt-in |
| visual-design | `browser-ui-theming` | ⚠️ Temuan | L1 — `scrollbar-width: thin` global |
| visual-design | `color` | ⚠️ Temuan | L1, M7 — forced colors |
| visual-design | `complex-shapes` | ➖ Tidak relevan | Pola tidak ada |
| visual-design | `contrast-color` | ➖ Tidak relevan | Pola tidak ada |
| visual-design | `custom-text-decorations` | 🔒 Terkunci | Fitur volatil, perlu opt-in |
| visual-design | `customize-scrollbar-color-and-thickness` | ⚠️ Temuan | L1 — diterapkan ke `*`, bukan ke scroller |
| visual-design | `dark-mode` | ⚠️ Temuan | L2 |
| visual-design | `element-shape` | ➖ Tidak relevan | Pola tidak ada |
| visual-design | `equal-width-text-lines` | ➖ Tidak relevan | Pola tidak ada |
| visual-design | `export-html-media-from-canvas` | 🔒 Terkunci | Fitur volatil, perlu opt-in |
| visual-design | `expose-canvas-content-to-browser-features` | 🔒 Terkunci | Fitur volatil, perlu opt-in |
| visual-design | `improve-text-layout-and-legibility` | ✅ Sesuai | `text-balance`/`text-pretty` di heading |
| visual-design | `interactive-content-in-3d-scenes` | 🔒 Terkunci | Fitur volatil, perlu opt-in |
| visual-design | `precise-text-alignment` | ➖ Tidak relevan | Pola tidak ada |
| visual-design | `shaped-cutouts` | ➖ Tidak relevan | Pola tidak ada |
| visual-design | `teaser` | ➖ Tidak relevan | Pola tidak ada |
| visual-design | `typography` | ⚠️ Temuan | L10 |
| visual-design | `visual-effects` | ➖ Tidak relevan | Pola tidak ada |
| visual-design | `visually-stable-font-fallbacks` | ✅ Sesuai | next/font mengatur metrik fallback |
| visual-design | `visually-stable-mixed-fonts` | ➖ Tidak relevan | Pola tidak ada |
| visual-design | `visually-texture-content` | ➖ Tidak relevan | Pola tidak ada |
| forms | `animated-select-picker` | ➖ Tidak relevan | `<select>` native tidak dianimasikan |
| forms | `autofill-address-form` | ➖ Tidak relevan | Tidak ada form alamat |
| forms | `autofill-highlight-inputs` | ✅ Sesuai | `color-scheme: dark` membuat warna autofill gelap |
| forms | `autofill-payment-form` | ➖ Tidak relevan | Tidak ada field kartu |
| forms | `autofill-sign-in-form` | ⚠️ Temuan | M4 — email sebaiknya `autocomplete="username"` |
| forms | `autofill-sign-up-form` | ⚠️ Temuan | M4, L12 |
| forms | `brand-consistent-forms` | ✅ Sesuai | `accent-color` dipakai di checkbox |
| forms | `branded-select-styling` | 💡 Peluang | `appearance: base-select` belum Baseline |
| forms | `custom-select-picker-layouts` | ➖ Tidak relevan | Pola tidak ada |
| forms | `form-fields-automatically-fit-contents` | ⚠️ Temuan | L4 — auto-grow textarea via JS |
| forms | `forms` | ⚠️ Temuan | H5, M4, M7 |
| forms | `ime-safe-enter-submit` | ✅ Sesuai | Sudah diperbaiki (10 handler) |
| forms | `rating` | ➖ Tidak relevan | Pola tidak ada |
| forms | `required-field-feedback` | ⚠️ Temuan | M4 |
| forms | `rich-media-picker` | 💡 Peluang | Pemilih model kustom; `base-select` belum Baseline |
| forms | `select-menu-interaction` | ➖ Tidak relevan | Pola tidak ada |
| forms | `slider` | ➖ Tidak relevan | Tidak ada range input |
| forms | `sms-otp-form` | ➖ Tidak relevan | Pengguna tidak memasukkan OTP |
| forms | `switch` | ⚠️ Temuan | M10 — toggle Active di EditKeyModal tanpa state ARIA |
| forms | `validate-input-after-interaction` | ⚠️ Temuan | M4 |
| css | `animate-to-intrinsic-sizes` | 💡 Peluang | Bagian sidebar yang bisa dilipat bisa memakai `interpolate-size` |
| css | `atrule-support-conditionals` | ➖ Tidak relevan | Pola tidak ada |
| css | `calculate-with-intrinsic-sizes` | ➖ Tidak relevan | Pola tidak ada |
| css | `child-state-based-styling` | ➖ Tidak relevan | Tidak ada class JS untuk state anak |
| css | `content-based-styling` | ➖ Tidak relevan | Pola tidak ada |
| css | `css` | ⚠️ Temuan | L1 — selector global `*` untuk scrollbar |
| css | `css-layout` | ✅ Sesuai | Flex/grid modern |
| css | `design-token-reactivity` | ➖ Tidak relevan | Hanya satu tema gelap |
| css | `dynamic-sibling-styling` | ➖ Tidak relevan | Pola tidak ada |
| css | `fluid-scaling` | ➖ Tidak relevan | Pola tidak ada |
| css | `individual-transform-properties` | ✅ Sesuai | Tailwind v4 sudah memakai `translate`/`scale` terpisah |
| css | `overflow-clipping-control` | ➖ Tidak relevan | Pola tidak ada |
| css | `reduce-style-repetition` | ➖ Tidak relevan | Pola tidak ada |
| css | `responsive-design` | ✅ Sesuai | Mobile-first, unit `dvh` |
| css | `selector-atrule-combinations` | ➖ Tidak relevan | Pola tidak ada |
| css | `size-aware-styling` | ➖ Tidak relevan | Pola tidak ada |
| css | `style-parent-with-has` | ➖ Tidak relevan | Tidak ada styling parent dari field invalid |
| css | `usage-aware-component-variations` | ➖ Tidak relevan | Pola tidak ada |
| security | `client-side-encryption` | 🔒 Terkunci | Fitur volatil, perlu opt-in |
| security | `digital-signatures` | 🔒 Terkunci | Fitur volatil, perlu opt-in |
| security | `local-network-access` | ➖ Tidak relevan | SSH dijalankan dari server |
| security | `passkey-authentication` | 💡 Peluang | Belum ada passkey (hanya password) |
| security | `passkey-conditional-create` | 💡 Peluang | Belum ada passkey |
| security | `passkey-management` | 💡 Peluang | Belum ada passkey |
| security | `passkey-reauthentication` | 💡 Peluang | Belum ada passkey |
| security | `passkey-registration` | 💡 Peluang | Belum ada passkey |
| security | `passkeys` | 💡 Peluang | Belum ada passkey |
| security | `quick-sign-ins` | 💡 Peluang | Belum ada passkey |
| security | `restrict-outbound-connections` | 🔒 Terkunci | Fitur volatil, perlu opt-in |
| security | `sanitize-untrusted-html` | ✅ Sesuai | DOMPurify untuk SVG; highlight.js meng-escape; JSON-LD di-escape |
| security | `secure-external-subresources` | ✅ Sesuai | Skrip GA dinamis; panduan melarang SRI untuk aset tak berversi |
| security | `security` | ⚠️ Temuan | H1, H2, L6 |
| security | `trusted-types` | ⚠️ Temuan | H2 — butuh CSP |
| security | `validate-origins` | ⚠️ Temuan | L7 |
| security | `verify-email-ownership` | 🔒 Terkunci | Fitur volatil, perlu opt-in |
| ui-atoms | `carousel-slide-effects` | ➖ Tidak relevan | Tidak ada carousel |
| ui-atoms | `component-specific-light-dark-theme` | ➖ Tidak relevan | Hanya tema gelap |
| ui-atoms | `icons` | ✅ Sesuai | Ikon lucide dengan `aria-hidden` (kecuali M1) |
| ui-atoms | `position-aware-tooltips` | ➖ Tidak relevan | Tidak ada tooltip kustom |
| ui-atoms | `pull-to-reveal` | ➖ Tidak relevan | Pola tidak ada |
| ui-atoms | `responsive-table` | ⚠️ Temuan | L8 — tabel sudah overflow-x, tanpa `<caption>` |
| ui-atoms | `scroll-position-aware-elements` | ➖ Tidak relevan | Pola tidak ada |
| ui-atoms | `scroll-progress-indicator` | ➖ Tidak relevan | Pola tidak ada |
| ui-atoms | `scrollability-affordance-hints` | ➖ Tidak relevan | Pola tidak ada |
| ui-atoms | `shrinking-header-on-scroll` | ➖ Tidak relevan | Pola tidak ada |
| ui-atoms | `single-line-overflow` | ✅ Sesuai | `truncate` dipakai konsisten |
| ui-atoms | `state-aware-sticky-headers` | ➖ Tidak relevan | Header sticky tidak berubah state |
| ui-atoms | `viewport-aware-dropdowns` | ⚠️ Temuan | M3 |
| html | `accessible-web-components` | ➖ Tidak relevan | React, tanpa custom element |
| html | `custom-elements` | ➖ Tidak relevan | React, tanpa custom element |
| html | `form-associated-custom-elements` | ➖ Tidak relevan | React, tanpa custom element |
| html | `html` | ⚠️ Temuan | M1, M8, L3 |
| html | `prerendering-custom-elements` | ➖ Tidak relevan | React, tanpa custom element |
| html | `shadow-dom` | ➖ Tidak relevan | Tidak memakai Shadow DOM |
| html | `styling-web-components` | ➖ Tidak relevan | Tidak memakai Web Components |
| html | `web-components` | ➖ Tidak relevan | Tidak memakai Web Components |
| js | `calculate-event-differentials` | ➖ Tidak relevan | Temporal belum Baseline; hitungan detik dengan Date sudah tepat |
| js | `capture-location-agnostic-data` | ➖ Tidak relevan | Pola tidak ada |
| js | `coordinate-global-events` | ➖ Tidak relevan | Pola tidak ada |
| js | `js` | ✅ Sesuai | Sudah diperbaiki (13 tempat) |
| js | `sort-high-precision-timestamps` | ➖ Tidak relevan | Pola tidak ada |
| js | `support-global-calendar-systems` | ➖ Tidak relevan | Pola tidak ada |
| accessibility | `accessibility` | ⚠️ Temuan | M1, M7, M8, L3, L13 |
| accessibility | `accessible-error-announcement` | ⚠️ Temuan | M4 — `noValidate` mematikan `:user-invalid`; `aria-invalid` hanya dari error server |
| accessibility | `accessible-generated-content` | ✅ Sesuai | Tidak ada teks bermakna di `content:` |
| accessibility | `respect-os-text-scale` | ⚠️ Temuan | L10 — ukuran font dalam px |
| built-in-ai | `language-detection` | 🔒 Terkunci | Fitur volatil, perlu opt-in |
| built-in-ai | `language-model` | 🔒 Terkunci | Fitur volatil, perlu opt-in |
| built-in-ai | `summarizer` | 🔒 Terkunci | Fitur volatil, perlu opt-in |
| built-in-ai | `translator` | 🔒 Terkunci | Fitur volatil, perlu opt-in |
| user-experience | `content-first-noise-reduction` | ✅ Sesuai | Tanpa popup pemblokir |
| user-experience | `form-factor-adaptation` | ⚠️ Temuan | H5 |
| user-experience | `natural-interactions` | ✅ Sesuai | Feedback hover/press ada |
| webmcp | `agentic-forms` | 🔒 Terkunci | Origin trial, perlu opt-in |
| webmcp | `agentic-javascript-tools` | 🔒 Terkunci | Origin trial, perlu opt-in |
| webmcp | `webmcp` | 🔒 Terkunci | Origin trial, perlu opt-in |
| pwa | `install-web-app` | 🔒 Terkunci | Fitur volatil, perlu opt-in |
| pwa | `migrate-web-app-origin` | ➖ Tidak relevan | Pola tidak ada |
| privacy | `privacy` | ⚠️ Temuan | L6, L14 |
| wasm | `cpp-on-the-web` | ➖ Tidak relevan | Tidak ada WebAssembly |
