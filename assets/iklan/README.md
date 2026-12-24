# Space Iklan Cendrawasih FM

Upload foto iklan ke folder ini, lalu daftarkan nama filenya di `iklan.json`.

Contoh:
```json
[
  {
    "title": "Nama usaha / judul iklan",
    "image": "nama-file.webp",
    "link": "https://contoh.com"
  }
]
```

Panduan:
- Gunakan format WebP, JPG, atau PNG.
- Nama pada properti `image` harus sama persis dengan nama file yang diunggah.
- Letakkan file gambar langsung di folder `assets/iklan/`.
- Properti `link` boleh dikosongkan (`""`) jika gambar tidak perlu membuka tautan.
- Setelah commit ke branch `main`, Cloudflare Pages akan menerbitkan perubahan secara otomatis.
