// Convierte fotos a WebP optimizado en public/img.
// Uso: node scripts/optimize-images.mjs <carpeta-origen>
// Cada archivo "nombre.jpg|png" genera nombre-800.webp y nombre-1600.webp.
import sharp from 'sharp'
import fs from 'node:fs'
import path from 'node:path'

const src = process.argv[2]
if (!src) throw new Error('Indica la carpeta de origen')
const out = path.resolve('public/img')
fs.mkdirSync(out, { recursive: true })

for (const file of fs.readdirSync(src)) {
  if (!/\.(jpe?g|png|webp)$/i.test(file)) continue
  const name = path.parse(file).name
  for (const w of [800, 1600]) {
    const dest = path.join(out, `${name}-${w}.webp`)
    await sharp(path.join(src, file)).resize({ width: w, withoutEnlargement: true }).webp({ quality: 72 }).toFile(dest)
    console.log(dest, (fs.statSync(dest).size / 1024).toFixed(0) + ' KB')
  }
}
