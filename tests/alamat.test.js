// Alamat toko pindah ke gemeoscoffee.pages.dev (31 Desember 2026). Alamat lama
// meneruskan pengunjungnya ke sana sejak 1 Januari 2027, supaya tidak ada dua
// toko yang harganya bisa berbeda.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

test('alamat kanonis bawaan memakai alamat baru', function () {
  const js = fs.readFileSync(path.join(__dirname, '..', 'build.js'), 'utf8');
  assert.match(js, /const BASIS = SITE_URL \|\| 'https:\/\/gemeoscoffee\.pages\.dev';/);
});

const { aturanTerusan } = require('../alamat.js');
const BARU = 'https://gemeoscoffee.pages.dev';

test('proyek Pages yang lama meneruskan semua halaman ke alamat baru', function () {
  assert.strictEqual(aturanTerusan('https://616d01e8.gemeos-coffee-toko.pages.dev', BARU),
    '/* https://gemeoscoffee.pages.dev/:splat 302\n');
});

test('proyek baru, komputer sendiri, dan domain lain tidak meneruskan ke mana-mana', function () {
  for (const a of ['https://616d01e8.gemeoscoffee.pages.dev', '', undefined, 'bukan alamat',
    'https://gemeos-coffee-toko.pages.dev.contoh.com', 'https://x.bukan-gemeos-coffee-toko.pages.dev']) {
    assert.strictEqual(aturanTerusan(a, BARU), null, String(a));
  }
});
