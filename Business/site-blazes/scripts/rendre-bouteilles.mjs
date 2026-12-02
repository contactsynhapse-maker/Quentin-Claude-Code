/**
 * rendre-bouteilles.mjs — fabrique une image de chaque bouteille 3D
 * ------------------------------------------------------------------
 * Pourquoi ? La grille "toute la gamme" et le coffret affichent 12
 * bouteilles : 12 scènes 3D en même temps seraient trop lourdes pour un
 * téléphone. On "photographie" donc chaque bouteille UNE fois avec notre
 * moteur 3D, et le site affiche de simples images WebP (légères, nettes,
 * lisibles par Google grâce au texte alternatif).
 *
 * Lancer :  npm run rendus   (à refaire si on change une étiquette)
 * Résultat : public/bouteilles/<id>.webp
 * ------------------------------------------------------------------
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';
import { chromium } from 'playwright';
import { sauces } from '../src/config/sauces.js';

const PORT = 5199;
const SORTIE = new URL('../public/bouteilles/', import.meta.url).pathname;
mkdirSync(SORTIE, { recursive: true });

// 1. On lance le serveur de développement (il sert la page outil)
const serveur = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
await new Promise((ok) => setTimeout(ok, 2500));

// 2. Un navigateur sans fenêtre ouvre la page pour chaque sauce
// CHROMIUM : chemin d'un Chromium déjà installé (facultatif). Sur ton Mac,
// lance une fois "npx playwright install chromium" à la place.
const navigateur = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await navigateur.newPage({ viewport: { width: 600, height: 1100 } });
try {
  for (const s of sauces) {
    await page.goto(`http://localhost:${PORT}/outils/rendus.html?id=${s.id}`);
    await page.waitForFunction(() => window.__image, null, { timeout: 60000 });
    const dataUrl = await page.evaluate(() => window.__image);
    const png = Buffer.from(dataUrl.split(',')[1], 'base64');
    await sharp(png).webp({ quality: 88, alphaQuality: 95 }).toFile(SORTIE + `${s.id}.webp`);
    console.log('✔', s.id);
  }
} finally {
  await navigateur.close();
  serveur.kill();
}
