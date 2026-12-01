/**
 * optimiser-glb.mjs — compresse les modèles 3D des fruits pour le web
 * ------------------------------------------------------------------
 * Dépose les fichiers .glb bruts dans  assets-sources/glb/
 * puis lance :                         npm run optimiser:glb
 * Résultat dans :                      public/modeles/
 *
 * Pour chaque modèle, gltf-transform :
 *   - compresse la géométrie avec DRACO (souvent 5 à 10× plus léger) ;
 *   - convertit les textures en WebP et les limite à 1024 px ;
 *   - supprime ce qui ne sert pas (nœuds vides, doublons…).
 * Objectif : moins de 300 Ko par fruit.
 * ------------------------------------------------------------------
 */
import { readdirSync, mkdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const ENTREE = new URL('../assets-sources/glb/', import.meta.url).pathname;
const SORTIE = new URL('../public/modeles/', import.meta.url).pathname;
mkdirSync(SORTIE, { recursive: true });

const fichiers = readdirSync(ENTREE).filter((f) => f.toLowerCase().endsWith('.glb'));
if (!fichiers.length) console.log('Aucun .glb dans assets-sources/glb/ : rien à faire.');

for (const f of fichiers) {
  const source = join(ENTREE, f);
  const cible = join(SORTIE, f);
  execFileSync(
    'npx',
    ['gltf-transform', 'optimize', source, cible, '--compress', 'draco', '--texture-compress', 'webp', '--texture-size', '1024'],
    { stdio: 'inherit' }
  );
  const ko = (n) => Math.round(statSync(n).size / 1024);
  console.log(`✔ ${f} : ${ko(source)} Ko → ${ko(cible)} Ko`);
}
