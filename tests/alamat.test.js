// Alamat toko pindah ke gemeoscoffee.pages.dev (31 Desember 2026). Alamat lama
// tetap hidup dengan isi yang sama, jadi alamat kanonisnya harus yang baru.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

test('alamat kanonis bawaan memakai alamat baru', function () {
  const js = fs.readFileSync(path.join(__dirname, '..', 'build.js'), 'utf8');
  assert.match(js, /const BASIS = SITE_URL \|\| 'https:\/\/gemeoscoffee\.pages\.dev';/);
});
