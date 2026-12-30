/**
 * Halaman yang isinya tulisan, bukan katalog: pengiriman, retur, syarat,
 * privasi, kontak.
 *
 * Ditaruh di berkas sendiri supaya mengubah kalimatnya tidak berarti mengubah
 * mesin pembangun halaman. Suatu saat isinya bisa pindah ke database supaya
 * bisa disunting dari /admin, tapi selama halamannya masih lima dan jarang
 * berubah, satu berkas lebih jujur daripada tabel yang menunggu diisi.
 *
 * Angka-angka di sini bukan lagi rancangan. Pemilik menetapkannya pada
 * 2026-08-22, waktu menyiapkan pendaftaran payment gateway:
 *
 *   - Pesanan diserahkan ke kurir 1-3 hari kerja setelah pembayaran diterima.
 *   - Paket yang hilang atau rusak di tangan kurir ditanggung toko lebih dulu;
 *     urusan klaim ke ekspedisi jadi urusan toko, bukan pembeli. Sejak
 *     2026-12-30 bentuknya jaminan uang kembali 100% (permintaan pemilik);
 *     sebelumnya barangnya diganti, dan uang hanya kembali kalau stok kosong.
 *   - Klaim kerusakan wajib disertai video buka paket tanpa potongan, paling
 *     lambat 2 x 24 jam sejak paket diterima menurut catatan ekspedisi.
 *
 * Ketiganya mengikat penjual saat ada sengketa. Angkanya muncul di lebih dari
 * satu halaman, jadi kalau berubah, ubah semuanya sekaligus di berkas ini.
 *
 * Kerangka halaman Syarat & Ketentuan mengikuti template Retail dari Midtrans
 * (14 pasal), dengan empat pasal yang sengaja tidak disalin apa adanya karena
 * templatenya ditulis untuk toko pakaian: pendaftaran akun (toko ini pakai
 * checkout tamu), syarat retur berbasis label harga yang masih menempel,
 * risiko kehilangan yang dilempar ke pembeli, dan berhenti langganan lewat
 * halaman akun yang tidak ada di sini.
 *
 * YANG BELUM ADA DAN TIDAK BOLEH DIKARANG: nomor P-IRT. Nomor halal
 * (ID32110053138700426) diberikan pemilik pada 2026-12-17 dan dipakai di FAQ.
 * Alamat usaha sengaja tidak dipajang -- keputusan pemilik di hari yang sama;
 * pembeli diarahkan ke WhatsApp.
 *
 * Halaman reseller (2026-12-17) memakai fakta dari pemilik dan dari
 * "Keterangan Barang" di daftar harga offline-nya: grade, proses, dan biji
 * utuh atau pecah tiap produk. Panduan gilingannya sama dengan gambar panduan
 * di galeri produk. Syarat reseller (minimal order, potongan) belum ada dan
 * tidak ditulis -- itu dijawab di chat.
 */

// Alamat layanan pelanggan. Sengaja berbeda dari email yang dipakai masuk ke
// /admin -- yang itu ada di tabel app_users dan tidak ikut berubah kalau alamat
// layanan pelanggan diganti. build.js mengambilnya dari sini supaya kaki
// halaman, JSON-LD, dan halaman Kontak tidak bisa menyebut alamat yang berbeda.
const EMAIL = 'csdarupa@gmail.com';
const WHATSAPP = 'https://wa.me/628815865698';
const WHATSAPP_TAMPIL = '+62 881-5865-698';
const WHATSAPP_E164 = '+628815865698';
const MARKETPLACE = 'https://tk.tokopedia.com/ZSVF3GmUp/';
// Daftar lengkapnya dipegang render.js, yang juga dipakai halaman produk dan
// menu -- satu daftar, supaya tautan Shopee di Kontak dan di produk tidak
// bisa berbeda.
const MARKETPLACES = require('./public/render.js').MARKETPLACES;

const halaman = [
  {
    slug: 'pengiriman',
    judul: 'Pengiriman',
    ringkas: 'Cara pesanan Gemeos Coffee dikemas, dikirim, dan berapa lama sampai.',
    blok: [
      { h: 'Waktu proses' },
      { p: 'Kopi disangrai dan dikemas setelah pembayaran diterima. Pesanan diserahkan ke kurir ' +
           'dalam 1 sampai 3 hari kerja terhitung sejak pembayaran masuk.' },
      { p: 'Rentang itu bukan penundaan. Kopi yang baru disangrai butuh waktu istirahat sebelum ' +
           'dikemas, dan itu yang membedakan kopi yang dikirim dari roastery dengan kopi yang ' +
           'sudah berbulan-bulan menunggu di gudang.' },
      { p: 'Pada Sabtu, Minggu, dan hari libur nasional tidak ada penyerahan ke kurir.' },

      { h: 'Ekspedisi dan jangkauan' },
      { p: 'Kami mengirim ke seluruh Indonesia. Ongkir dihitung dari daerah tujuan dan berat paket, ' +
           'dan langsung terlihat begitu kamu mengisi alamat pengiriman. Kalau kamu memesan lewat ' +
           'chat, kami sebutkan di WhatsApp sebelum kamu membayar.', gratisOngkir: true },
      { p: 'Nomor resi kami kirim lewat WhatsApp, di chat yang sama dengan waktu memesan, begitu ' +
           'paket diserahkan ke kurir.' },

      { h: 'Kemasan' },
      { p: 'Kopi dikemas dalam aluminium foil dengan katup satu arah, lalu dibungkus lagi untuk ' +
           'pengiriman. Katup itu membuang gas sisa sangrai tanpa memasukkan udara luar, jadi ' +
           'kopinya tidak perlu diangin-anginkan lebih dulu.' },

      { h: 'Kalau paket tidak sampai' },
      { p: 'Kalau paketnya hilang atau rusak di tangan kurir, uangmu kami kembalikan 100%, atau kami ' +
           'kirim gantinya kalau kamu lebih suka itu. Urusan klaim ke ekspedisi jadi urusan kami, ' +
           'bukan urusan kamu. Syaratnya ada di halaman Retur & ' +
           'Penukaran, dan satu di antaranya harus dipenuhi sejak paket dibuka.' }
    ]
  },

  {
    slug: 'retur',
    judul: 'Retur & Penukaran',
    ringkas: 'Jaminan uang kembali 100%: kapan berlaku, batas waktunya, dan cara mengajukannya.',
    blok: [
      { h: 'Jaminan uang kembali 100%' },
      { p: 'Berlaku kalau ada masalah dengan barangnya, baik hilang di ekspedisi maupun harus diretur:' },
      { ul: [
        'Kemasan bocor, sobek, atau rusak saat diterima',
        'Produk yang dikirim tidak sesuai pesanan - salah jenis, salah ukuran, atau salah gilingan',
        'Jumlah yang diterima kurang dari yang dipesan',
        'Isi kopinya bermasalah walau kemasannya utuh',
        'Paket yang hilang di tangan kurir'
      ] },
      { p: 'Untuk klaim yang kami terima, kamu yang memilih: uang kembali 100%, atau produk yang sama ' +
           'kami kirim ulang dan ongkos kirimnya kami tanggung.' },

      { h: 'Yang tidak bisa dikembalikan' },
      { ul: [
        'Kemasan yang sudah dibuka, kecuali isinya memang bermasalah - kopi adalah produk pangan',
        'Kopi yang tidak cocok dengan selera; rasa kopi bergantung pada alat dan cara seduh, dan itu di luar kendali kami',
        'Pesanan yang keliru dipilih sendiri saat memesan, misalnya salah memilih gilingan'
      ] },

      { h: 'Batas waktu' },
      { p: 'Klaim diajukan paling lambat 2 x 24 jam sejak paket diterima menurut catatan ekspedisi.' },

      { h: 'Cara mengajukan' },
      { p: 'Sertakan video saat membuka paket, tanpa potongan, mulai dari kemasan luar yang masih ' +
           'tertutup dan nomor resinya terbaca. Tanpa video itu ekspedisi hampir selalu menolak ' +
           'klaim kami, dan klaimmu jadi tidak bisa kami proses.' },
      { p: 'Kirim videonya beserta nomor resi lewat WhatsApp atau email di halaman Kontak. ' +
           'Kami balas pada hari kerja.' }
    ]
  },

  {
    slug: 'syarat',
    judul: 'Syarat & Ketentuan',
    ringkas: 'Aturan yang berlaku saat kamu memakai situs dan memesan dari Gemeos Coffee.',
    blok: [
      { p: 'Berlaku sejak 22 Agustus 2026, diperbarui 30 Desember 2026. Dengan memakai situs ini ' +
           'dan memesan dari kami, kamu terikat pada ketentuan di bawah.' },

      { h: '1. Penggunaan situs' },
      { p: 'Situs Gemeos Coffee ditawarkan kepadamu dengan syarat kamu menerima seluruh ketentuan ' +
           'dan pemberitahuan yang tercantum di dalamnya. Kalau kamu tidak setuju, jangan ' +
           'meneruskan pemakaian situs ini.' },

      { h: '2. Perubahan situs dan ketentuan' },
      { p: 'Kami dapat mengubah harga, isi, dan ketentuan situs sewaktu-waktu tanpa pemberitahuan ' +
           'lebih dulu. Kalau ada harga yang keliru tampil, kami berhak menolak pesanan yang ' +
           'terlanjur masuk dengan harga itu, dan uang yang sudah dibayar dikembalikan penuh.' },

      { h: '3. Memesan tanpa akun' },
      { p: 'Kamu tidak perlu mendaftar untuk memesan. Pesanan dikirim ke kami lewat WhatsApp, dan data yang ' +
           'kamu kirim di sana - nama, nomor telepon, dan alamat - hanya dipakai untuk memproses dan ' +
           'mengirim pesanan itu.' },
      { p: 'Pastikan alamat dan nomor telepon terisi benar. Pesanan yang gagal terkirim karena ' +
           'alamat keliru dan harus dikirim ulang menanggung ongkos kirim baru.' },

      { h: '4. Harga dan pembayaran' },
      { p: 'Harga yang tertera adalah harga akhir per kemasan, belum termasuk ongkos kirim. Ongkos ' +
           'kirim terlihat waktu kamu mengisi alamat pengiriman. Total yang harus dibayar dan cara ' +
           'pembayarannya kami pastikan di WhatsApp sebelum kamu membayar.', gratisOngkir: true },
      { p: 'Pesanan diproses setelah pembayaran diterima. Pesanan yang belum dibayar sampai batas ' +
           'waktu yang kami sebutkan di WhatsApp kami anggap batal, dan stoknya kembali tersedia untuk ' +
           'pembeli lain.' },

      { h: '5. Pengiriman' },
      { p: 'Pesanan diserahkan ke kurir dalam 1 sampai 3 hari kerja setelah pembayaran diterima. ' +
           'Lama perjalanan setelah itu mengikuti layanan kurir yang kamu pilih dan berada di luar ' +
           'kendali kami. Keterangan lengkapnya ada di halaman Pengiriman.' },

      { h: '6. Risiko kehilangan dan kerusakan' },
      { p: 'Kalau paket hilang atau rusak selama pengiriman, uangmu kami kembalikan 100% atau kami ' +
           'kirim gantinya, sesuai pilihanmu, lalu kami yang mengurus klaim ke ekspedisi. ' +
           'Ketentuan dan batas waktunya ada di halaman Retur & ' +
           'Penukaran.' },

      { h: '7. Retur dan penukaran' },
      { p: 'Kemasan yang sudah dibuka tidak dapat dikembalikan karena kopi adalah produk pangan, ' +
           'kecuali isinya memang bermasalah. Klaim atas kerusakan, kekurangan, atau kesalahan ' +
           'kirim diajukan paling lambat 2 x 24 jam sejak paket diterima, disertai video buka ' +
           'paket tanpa potongan.' },

      { h: '8. Keterangan produk' },
      { p: 'Kami berusaha menampilkan warna dan keterangan produk seakurat mungkin, tapi tampilan ' +
           'di layarmu bisa berbeda dari aslinya. Catatan rasa adalah gambaran, bukan janji: hasil ' +
           'seduhan dipengaruhi alat, air, dan cara seduh yang kamu pakai.' },
      { p: 'Berat bersih yang tertera adalah berat kopi setelah disangrai.' },

      { h: '9. Hak cipta' },
      { p: 'Seluruh foto, tulisan, logo, dan desain kemasan di situs ini milik Gemeos Coffee dan ' +
           'dilindungi hukum yang berlaku di Indonesia. Menyalin, mengunggah ulang, atau memakainya ' +
           'untuk keperluan komersial tanpa izin tertulis kami tidak diperbolehkan.' },

      { h: '10. Komunikasi elektronik' },
      { p: 'Kabar tentang pesananmu - konfirmasi pembayaran, nomor resi, dan pemberitahuan bila ada ' +
           'masalah - kami kirim lewat WhatsApp, di chat yang sama dengan waktu memesan. Kabar itu ' +
           'bagian dari layanan selama pesanan berjalan.' },
      { p: 'Kami tidak mengirim pesan promosi kecuali kamu memintanya, dan kamu bisa memintanya ' +
           'berhenti kapan saja cukup dengan membalas pesan itu.' },

      { h: '11. Batas tanggung jawab' },
      { p: 'Tanggung jawab kami atas satu pesanan terbatas pada nilai pesanan itu. Kami tidak ' +
           'menanggung kerugian tidak langsung yang timbul dari keterlambatan kurir, kesalahan ' +
           'alamat yang kamu isi, atau pemakaian produk di luar peruntukannya.' },

      { h: '12. Data pribadi' },
      { p: 'Cara kami mengumpulkan dan memakai datamu diatur di halaman Kebijakan Privasi, yang ' +
           'merupakan bagian tak terpisahkan dari ketentuan ini.' },

      { h: '13. Hukum yang berlaku' },
      { p: 'Ketentuan ini tunduk pada hukum Republik Indonesia. Setiap perselisihan diselesaikan ' +
           'secara musyawarah lebih dulu.' },

      { h: '14. Pertanyaan' },
      { p: 'Pertanyaan, masukan, atau keluhan mengenai ketentuan ini dapat dikirim lewat jalur di ' +
           'halaman Kontak.' }
    ]
  },

  {
    slug: 'privasi',
    judul: 'Kebijakan Privasi',
    ringkas: 'Data apa yang Gemeos Coffee kumpulkan, untuk apa dipakai, dan hakmu atas data itu.',
    blok: [
      { p: 'Berlaku sejak 22 Agustus 2026, diperbarui 31 Desember 2026.' },

      { h: 'Data yang kami kumpulkan' },
      { ul: [
        'Nama, nomor telepon, dan alamat pengiriman yang kamu kirim saat memesan lewat WhatsApp',
        'Alamat email, kalau kamu mengisinya waktu memesan atau menghubungi kami lewat email',
        'Rincian pesanan: produk, ukuran, jumlah, dan nilainya',
        'Statistik kunjungan situs yang tidak mengandung identitas'
      ] },
      { p: 'Kami tidak pernah meminta nomor kartu, PIN, kode OTP, atau kata sandi apa pun. Cara ' +
           'pembayarannya kami sebutkan di WhatsApp waktu membalas pesananmu.' },

      { h: 'Untuk apa dipakai' },
      { ul: [
        'Memproses, mengemas, dan mengirim pesanan',
        'Mengabari status pesanan dan mengirim nomor resi',
        'Menjawab pertanyaan dan menangani klaim',
        'Memenuhi kewajiban pembukuan dan perpajakan'
      ] },
      { p: 'Kami tidak menjual, menyewakan, atau menukarkan datamu kepada siapa pun.' },

      { h: 'Siapa saja yang menerima datamu' },
      { p: 'Hanya pihak yang memang dibutuhkan agar pesananmu sampai: perusahaan ekspedisi menerima ' +
           'nama, alamat, dan nomor teleponmu. Tidak lebih dari itu.' },
      { p: 'Untuk menghitung ongkir, layanan Biteship menerima kecamatan tujuan dan berat paket, ' +
           'tanpa nama, nomor telepon, atau alamat lengkapmu.' },
      { p: 'Percakapan pemesanan berlangsung di WhatsApp, jadi pesan yang kamu kirim di sana juga ' +
           'tunduk pada kebijakan privasi WhatsApp.' },

      { h: 'Berapa lama disimpan' },
      { p: 'Data pesanan disimpan selama masih dibutuhkan untuk pembukuan dan kewajiban pajak. ' +
           'Setelah itu data dihapus atau dijadikan anonim.' },

      { h: 'Hakmu' },
      { p: 'Kamu berhak meminta salinan data yang kami simpan tentangmu, meminta perbaikannya bila ' +
           'keliru, atau meminta penghapusannya sepanjang tidak bertentangan dengan kewajiban ' +
           'pembukuan kami. Kirim permintaannya lewat jalur di halaman Kontak.' },

      { h: 'Cookie dan statistik kunjungan' },
      { p: 'Situs ini memakai Cloudflare Web Analytics, yang menghitung kunjungan tanpa cookie dan ' +
           'tanpa membentuk profil pengunjung. Keranjang belanja dan alamat yang kamu isi ' +
           'disimpan di peramban sendiri, bukan di server kami, dan hilang saat kamu membersihkan ' +
           'data peramban.' }
    ]
  },

  {
    slug: 'reseller',
    judul: 'Jadi Reseller',
    ringkas: 'Harga khusus untuk reseller, kedai kopi, dan toko yang menjual ulang kopi Gemeos Coffee.',
    blok: [
      { p: 'Jual kopi Arabika dan Robusta dari lereng Gunung Puntang dengan harga khusus reseller. ' +
           'Kopinya sama dengan yang kami jual di toko ini dan di marketplace, disangrai per pesanan ' +
           'di roastery kami.' },

      { h: 'Untuk siapa' },
      { ul: [
        'Reseller online, di marketplace maupun media sosial',
        'Kedai kopi dan kafe',
        'Toko oleh-oleh dan toko kopi',
        'Kantor dan komunitas yang membeli rutin'
      ] },

      { h: 'Yang kamu dapat' },
      { ul: [
        'Harga reseller, lebih rendah dari harga eceran',
        'Pilihan Arabika Puntang, Robusta Puntang, House Blend, dan Commodity Blend',
        'Bentuk biji atau bubuk dengan tiga tingkat gilingan'
      ] },

      { h: 'Cara bergabung' },
      { p: 'Kirim pesan WhatsApp berisi nama usahamu, kota, dan kopi yang ingin kamu jual. Kami balas ' +
           'dengan daftar harga reseller dan cara pemesanannya.' },
      { tombol: { teks: 'Daftar reseller lewat WhatsApp',
        ke: WHATSAPP + '?text=' + encodeURIComponent('Halo Gemeos Coffee, saya tertarik jadi reseller.\n' +
          'Nama usaha:\nKota:\nKopi yang ingin dijual:') } }
    ]
  },

  {
    slug: 'kontak',
    judul: 'Kontak',
    ringkas: 'Cara menghubungi Gemeos Coffee untuk pesanan, grosir, dan keluhan.',
    blok: [
      { h: 'WhatsApp' },
      { p: WHATSAPP_TAMPIL + ' - jalur paling cepat, dibalas pada hari kerja.' },
      { tombol: { teks: 'Chat lewat WhatsApp', ke: WHATSAPP } },

      { h: 'Email' },
      { p: EMAIL + ' - untuk hal yang perlu lampiran atau catatan tertulis.' },

      { h: 'Marketplace' },
      { p: 'Produk yang sama juga tersedia di toko resmi kami di ' +
           MARKETPLACES.map(function (m) { return m.nama; }).join(', ').replace(/, ([^,]*)$/, ', dan $1') + '.' },
      ...MARKETPLACES.map(function (m) {
        return { tombol: { teks: 'Buka toko ' + m.nama, ke: m.url } };
      }),

      { h: 'Grosir, kafe, dan kantor' },
      { p: 'Untuk pemesanan rutin dalam jumlah besar, kirim jenis kopi, ukuran, perkiraan jumlah ' +
           'per bulan, dan kota tujuan. Kami balas dengan penawaran harga dan jadwal kirim.' },

      { h: 'Keluhan pesanan' },
      { p: 'Sertakan nomor pesanan supaya kami bisa langsung memeriksanya. Untuk kerusakan kemasan, ' +
           'baca dulu halaman Retur & Penukaran - ada satu syarat yang harus dipenuhi sejak paket ' +
           'dibuka, dan tanpa itu klaim sulit kami proses.' }
    ]
  }
];

// ---------------------------------------------------------------------------
// Kenapa Gemeos (halaman depan)
// ---------------------------------------------------------------------------
//
// Semuanya mengulang janji yang sudah tertulis di halaman Pengiriman, Retur,
// dan FAQ -- tidak ada yang baru di sini. Kalau salah satu janji itu berubah,
// kalimat di bawah ikut diubah. `foto` menunjuk foto di web_seksi; tanpa itu
// yang tampil foto produk. `posisi` titik potong mendatarnya, dalam persen.
const kenapa = [
  {
    ikon: 'truk', judul: 'Kirim ke Seluruh Indonesia', sub: 'Ke kurir 1–3 hari kerja',
    lencana: 'Kirim seluruh Indonesia',
    teks: 'Pesanan diserahkan ke kurir dalam 1 sampai 3 hari kerja sejak pembayaran masuk. Ongkirnya terlihat sebelum kamu membayar.',
    kartu: {
      judul: 'Ke kurir 1–3 hari kerja', kanan: 'Ke seluruh Indonesia',
      langkah: [['dompet', 'Dibayar'], ['api', 'Disangrai'], ['kotak', 'Dikemas'], ['truk', 'Dikirim']]
    },
    tombol: { teks: 'Pesan Sekarang', ke: '/shop/' }, tautan: { teks: 'Info Pengiriman', ke: '/pengiriman/' }
  },
  {
    ikon: 'seduh', judul: 'Sangrai per Pesanan', sub: 'Bukan stok lama di gudang',
    foto: ['home', 'hero', 0], posisi: 60,
    teks: 'Kopimu baru disangrai setelah kamu memesan, lalu diistirahatkan sebentar sebelum dikemas dalam aluminium foil berkatup satu arah.',
    kartu: { judul: 'Disangrai setelah kamu pesan', teks: 'Lalu digiling sesuai alat seduhmu.', cap: 'Sangrai per pesanan' },
    tombol: { teks: 'Belanja Kopi', ke: '/shop/' }, tautan: { teks: 'Panduan Gilingan', ke: '/artikel/panduan-gilingan-kopi/' }
  },
  {
    ikon: 'perisai', judul: 'Jaminan Uang Kembali 100%', sub: 'Barang bermasalah, hilang, atau diretur',
    lencana: 'Uang kembali 100%',
    teks: 'Kalau barangnya bermasalah, hilang di ekspedisi, atau harus diretur, uangmu kami kembalikan 100%. Lebih suka barangnya? Kami kirim gantinya. Rekam video saat membuka paket, ya.',
    kartu: { judul: 'Uang kembali 100%', teks: 'Lapor paling lambat 2 x 24 jam sejak paket diterima.' },
    tombol: { teks: 'Belanja Sekarang', ke: '/shop/' }, tautan: { teks: 'Syarat Retur', ke: '/retur/' }
  },
  {
    ikon: 'lencana', judul: 'Halal & Murni', sub: 'Bubuk kopi 100%',
    foto: ['home', 'spanduk', 1], posisi: 100,
    lencana: 'Bersertifikat halal',
    teks: 'Bersertifikat halal nomor ID32110053138700426. Isinya kopi saja, tanpa campuran jagung, beras, atau perisa.',
    kartu: { judul: 'Bersertifikat halal', teks: 'ID32110053138700426', cap: '100% kopi' },
    tombol: { teks: 'Lihat Kopinya', ke: '/shop/' }, tautan: { teks: 'Tanya Jawab', ke: '/faq/' }
  }
];

// ---------------------------------------------------------------------------
// Artikel
// ---------------------------------------------------------------------------
//
// Faktanya diambil dari FAQ dan gambar panduan gilingan milik toko. `foto`
// menunjuk foto yang sudah terpasang: ['halaman', 'blok', ke] di web_seksi,
// atau slug produk dan nomor fotonya. `pintasan` membuatnya ikut di deretan
// ikon halaman depan.
const artikel = [
  {
    slug: 'panduan-gilingan-kopi', pintasan: 'Panduan Giling',
    judul: 'Gilingan Mana untuk Alat Seduhmu?',
    ringkas: 'Halus, sedang, atau kasar: pilihannya ditentukan alatnya, bukan selera.',
    foto: { produk: 'arabika-puntang-original-premium', ke: 1 },
    blok: [
      { p: 'Kopi yang sama bisa terasa pahit di satu alat dan hambar di alat lain. Sering kali penyebabnya bukan kopinya, melainkan ukuran gilingannya.' },
      { p: 'Aturannya sederhana. Makin lama kopi bertemu air, makin kasar gilingannya. Gilingan halus melepas rasa dengan cepat, jadi cocok untuk seduhan singkat. Gilingan kasar melepas rasa pelan-pelan, jadi aman direndam lama.' },
      { h: 'Gilingan halus' },
      { ul: ['AeroPress', 'Espresso', 'Kopi tubruk'] },
      { h: 'Gilingan sedang' },
      { ul: ['V60', 'Vietnam drip', 'Kalita Wave'] },
      { h: 'Gilingan kasar' },
      { ul: ['French press', 'Chemex', 'Cold drip'] },
      { h: 'Kalau rasanya belum pas' },
      { p: 'Terlalu pahit dan kering di lidah biasanya berarti gilingannya terlalu halus atau seduhannya terlalu lama. Terlalu asam dan encer berarti sebaliknya. Ubah satu hal saja setiap kali mencoba, supaya kamu tahu mana yang berpengaruh.' },
      { p: 'Punya penggiling sendiri? Pilih biji. Aromanya bertahan lebih lama, dan kamu bebas mengganti ukuran gilingannya kapan saja.' },
      { tombol: { teks: 'Pilih kopinya', ke: '/shop/' } }
    ]
  },
  {
    slug: 'beda-original-dan-premium',
    judul: 'Original atau Premium, Apa Bedanya?',
    ringkas: 'Biji pecah hasil sortir dan biji utuh: sama kebunnya, beda karakternya.',
    foto: { seksi: ['home', 'spanduk-geser', 0], posisi: 92 },
    blok: [
      { p: 'Sebelum disangrai, biji kopi disortir. Yang utuh dipisahkan dari yang pecah. Dari situlah dua pilihan kami berasal: Premium memakai biji utuh, Original memakai biji pecah hasil sortir.' },
      { h: 'Arabika Puntang' },
      { p: 'Premium adalah Grade 1 dengan proses natural anaerobic dan keasaman yang tinggi. Original adalah Grade 3 proses natural, keasamannya lebih seimbang.' },
      { h: 'Robusta Puntang' },
      { p: 'Keduanya Grade 3. Premium dari biji utuh dengan rasa yang kuat dan tebal, Original dari biji pecah dengan body sedang.' },
      { h: 'Jadi pilih yang mana?' },
      { ul: [
        'Suka rasa buah dan keasaman yang jelas: Arabika Premium',
        'Untuk kopi harian yang seimbang: Original',
        'Diminum dengan susu atau gula: Robusta'
      ] },
      { h: 'Kenapa Original dalam bentuk biji harganya ikut Premium?' },
      { p: 'Karena biji utuh memang Premium. Original berupa biji pecah, jadi pesanan Original dalam bentuk biji sebenarnya meminta biji utuh. Kalau digiling, harganya tetap harga Original.' },
      { tombol: { teks: 'Lihat semua kopi', ke: '/shop/' } }
    ]
  },
  {
    slug: 'menyimpan-kopi-supaya-tetap-wangi',
    judul: 'Menyimpan Kopi Supaya Tetap Wangi',
    ringkas: 'Udara, panas, lembap, dan cahaya. Jauhkan keempatnya dan aromanya bertahan.',
    foto: { seksi: ['home', 'hero', 0] },
    blok: [
      { p: 'Kopi tidak basi seperti susu. Yang hilang lebih dulu adalah aromanya, dan begitu hilang tidak bisa dikembalikan.' },
      { h: 'Berapa lama?' },
      { ul: ['Bentuk biji: paling lama 3 bulan', 'Bentuk bubuk: sebaiknya habis dalam 1 bulan'] },
      { p: 'Bubuk lebih cepat berubah karena permukaannya jauh lebih luas. Begitu digiling, aromanya mulai lepas ke udara.' },
      { h: 'Cara menyimpannya' },
      { ul: [
        'Biarkan di kemasan aslinya. Katup di depannya membuang gas sisa sangrai tanpa memasukkan udara luar',
        'Tutup rapat setiap kali selesai mengambil',
        'Simpan di lemari yang sejuk dan kering, jauh dari kompor dan sinar matahari',
        'Hindari kulkas. Setiap dibuka, udara lembap ikut masuk dan bau makanan lain menempel di kopi'
      ] },
      { h: 'Beli secukupnya' },
      { p: 'Satu cangkir memakai sekitar 10 sampai 15 gram kopi. Kemasan 200 gram cukup untuk dua sampai tiga minggu kalau kamu minum satu cangkir sehari. Kemasan kiloan lebih hemat, asal memang habis tepat waktu.' },
      { tombol: { teks: 'Pilih ukuran kemasannya', ke: '/shop/' } }
    ]
  },
  {
    slug: 'house-blend-dan-commodity-blend',
    judul: 'Mengenal House Blend dan Commodity Blend',
    ringkas: 'Yang satu racikan dua jenis kopi, yang satu Arabika murni. Namanya mirip, isinya beda.',
    foto: { seksi: ['home', 'spanduk', 2], posisi: 84 },
    blok: [
      { p: 'Dua nama ini sering tertukar. Padahal isinya berbeda, begitu juga kegunaannya.' },
      { h: 'House Blend' },
      { p: 'Campuran 50% Robusta dan 50% Arabika proses semiwash. Robusta memberi rasa tebal, Arabika memberi aroma. Hasilnya cocok untuk espresso dan kopi susu, karena rasanya tidak tenggelam oleh susu.' },
      { p: 'House Blend Premium memakai keduanya dari Grade 1. House Blend Original dari Grade 3.' },
      { h: 'Commodity Blend' },
      { p: 'Arabika 100% proses semiwash, Grade 2. Tidak ada Robusta di dalamnya. Body-nya tebal dengan keasaman yang seimbang, dan ada rasa gula merah serta cokelat di ujungnya. Enak untuk kopi harian dan untuk disajikan ke tamu. Tersedia dari kemasan 100 gram sampai 1 kilogram.' },
      { h: 'Baru mulai?' },
      { p: 'Ambil kemasan paling kecil dari keduanya dan seduh dengan cara yang sama. Membandingkan dua cangkir berdampingan jauh lebih jelas daripada membaca deskripsi rasa.' },
      { tombol: { teks: 'Lihat House Blend', ke: '/kategori/house-blend/' } }
    ]
  }
];

module.exports = {
  halaman: halaman,
  kenapa: kenapa,
  artikel: artikel,
  kontak: {
    email: EMAIL,
    whatsapp: WHATSAPP,
    whatsappTampil: WHATSAPP_TAMPIL,
    whatsappE164: WHATSAPP_E164,
    marketplace: MARKETPLACE,
    instagram: 'https://www.instagram.com/gemeoscoffee_/'
  }
};
