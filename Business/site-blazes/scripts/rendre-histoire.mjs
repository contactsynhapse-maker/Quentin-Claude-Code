/**
 * rendre-histoire.mjs — l'image de la bouteille personnalisée (de face)
 * pour la fin de l'animation "histoire", et la position exacte de la
 * photo sur cette image.
 * ------------------------------------------------------------------
 * 1. On "photographie" la bouteille personnalisée de face (avec la photo
 *    du couple) → public/histoire/bouteille-perso.webp
 * 2. On refait la même image avec une photo MAGENTA unie à la place, et
 *    on cherche les pixels magenta : ça donne le rectangle exact de la
 *    photo sur l'image → public/histoire/cadre.json (en fractions).
 * Le site s'en sert pour faire "atterrir" la vidéo pile sur l'étiquette.
 *
 * Lancer :  npm run histoire   (après npm run video)
 * ------------------------------------------------------------------
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { chromium } from 'playwright';

const PORT = 5198;
const L = 900, H = 1650;
const OUT = new URL('../public/histoire/', import.meta.url).pathname;

// (detached + kill du groupe : on arrête bien le serveur à la fin ;
// --bypass-lock : autorise un 2e serveur même si "npm run dev" tourne)
const serveur = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--bypass-lock'], { stdio: 'ignore', detached: true });
// on attend que le serveur réponde (jusqu'à 20 s)
for (let i = 0; i < 40; i++) {
  try { await fetch(`http://localhost:${PORT}/`); break; } catch { await new Promise((ok) => setTimeout(ok, 500)); }
}
const navigateur = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await navigateur.newPage({ viewport: { width: L, height: H } });
async function rendre(extra) {
  await page.goto(`http://localhost:${PORT}/outils/rendus.html?perso=1&angle=0&l=${L}&h=${H}${extra}`);
  await page.waitForFunction(() => window.__image, null, { timeout: 90000 });
  return Buffer.from((await page.evaluate(() => window.__image)).split(',')[1], 'base64');
}
try {
  const vraie = await rendre('');
  await sharp(vraie).webp({ quality: 90, alphaQuality: 95 }).toFile(OUT + 'bouteille-perso.webp');
  const test = await rendre('&test=1');
  const { data, info } = await sharp(test).raw().toBuffer({ resolveWithObject: true });
  let x0 = L, y0 = H, x1 = 0, y1 = 0;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * info.channels;
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
      if (r > 140 && b > 140 && g < 110) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    }
  }
  const cadre = { x: x0 / L, y: y0 / H, l: (x1 - x0 + 1) / L, h: (y1 - y0 + 1) / H, ratioImage: L / H };
  writeFileSync(OUT + 'cadre.json', JSON.stringify(cadre, null, 2));
  console.log('✔ bouteille-perso.webp + cadre.json', cadre);
} finally {
  await navigateur.close();
  process.kill(-serveur.pid);
}
