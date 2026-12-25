# Jakarta 24 Jam

Game 3D dunia terbuka di browser (laptop dan HP) dengan peta asli seluruh Jakarta: jalan, gang, sungai, rel, dan bentuk bangunan. Berdiri sendiri, terpisah dari game lain di repositori ini.

## Menjalankan
Buka lewat server web, misalnya `python3 -m http.server` dari folder repositori, lalu kunjungi `/jakarta/`.

## Kendali
Laptop: WASD jalan, Shift lari, Spasi lompat/rem, F naik/turun, E aksi (beli, ngobrol, foto), J pukul, H klakson, R radio, C kamera, M peta, G garasi. HP: tuas kiri dan tombol di layar.

## Isi folder
- `src/gen.js`, `worker.js`: membangun kota per petak 512 m dari data peta
- `src/dunia.js`: pemuatan petak, langit, cahaya, cuaca, tumbukan
- `src/lalu.js`: lalu lintas dan pejalan kaki; `src/hidup.js`: hujan, pedagang keliling, kereta, hewan, dan lainnya
- `src/main.js`: pemain, kendaraan, misi, petugas, tampilan
- `tools/build_map.py`: mengolah data peta mentah menjadi `data/`

## Sumber dan lisensi
- Data peta: Overture Maps Foundation 2026-12-16; © OpenStreetMap contributors (ODbL); Google Open Buildings; Microsoft ML Buildings Data OpenStreetMap berlisensi ODbL.
- three.js (MIT), earcut (ISC). Model, tekstur, suara, dan musik dibuat dengan kode.
- Nama toko, tokoh, dan cerita adalah rekaan. Bangunan mengikuti denah dan perkiraan tinggi dari peta, sedangkan tampak depannya dibuat otomatis.
