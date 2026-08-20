/**
 * optimiser-images — convertit les photos d'équipe en WebP.
 *
 * Les fichiers arrivent tels que sortis de l'appareil : de 1,4 à **12,6 Mo**
 * en JPEG. Servis dans le panneau de la page équipe, ils feraient attendre le
 * lecteur plusieurs secondes sur la fiche d'une personne. Et comme `public/`
 * est recopié verbatim dans `dist/`, les originaux partiraient en production
 * même sans être affichés — d'où la séparation :
 *
 *   assets-source/image_equipe/   les originaux, hors build
 *   public/image_equipe/          les .webp, seuls servis
 *
 * C'est la convention déjà en place pour les figurines (`lego-*.png` →
 * `lego-*.webp`) et les modèles 3D.
 *
 * Pas de `sharp` ni d'ImageMagick sur ce poste ; Playwright est déjà en
 * devDependency, alors l'encodage passe par le canvas du navigateur
 * (`OffscreenCanvas.convertToBlob`). C'est le même encodeur WebP que Chrome.
 *
 *   npm run images
 *
 * Relancer après avoir déposé de nouvelles photos dans `assets-source`.
 */
import { chromium } from 'playwright';
import { readdirSync, readFileSync, writeFileSync, statSync, mkdirSync } from 'fs';
import { join, extname, basename } from 'path';

const SOURCE = 'assets-source/image_equipe';
const SORTIE = 'public/image_equipe';
/** Au-delà, on ne gagne plus rien à l'écran : personne n'affiche 4000 px. */
const LARGEUR_MAX = 1600;
const QUALITE = 0.82;

mkdirSync(SORTIE, { recursive: true });

const sources = readdirSync(SOURCE).filter((f) => /\.(jpe?g|png)$/i.test(f));
if (!sources.length) {
  console.log('Rien à convertir.');
  process.exit(0);
}

const navigateur = await chromium.launch();
const page = await navigateur.newPage();

for (const fichier of sources) {
  const chemin = join(SOURCE, fichier);
  const avant = statSync(chemin).size;
  const type = extname(fichier).toLowerCase() === '.png' ? 'image/png' : 'image/jpeg';
  const source = `data:${type};base64,${readFileSync(chemin).toString('base64')}`;

  const base64 = await page.evaluate(
    async ([src, max, q]) => {
      const reponse = await fetch(src);
      const image = await createImageBitmap(await reponse.blob());
      const ratio = Math.min(1, max / image.width);
      const toile = new OffscreenCanvas(
        Math.round(image.width * ratio),
        Math.round(image.height * ratio),
      );
      const ctx = toile.getContext('2d');
      ctx.drawImage(image, 0, 0, toile.width, toile.height);
      const blob = await toile.convertToBlob({ type: 'image/webp', quality: q });
      const tampon = await blob.arrayBuffer();
      let binaire = '';
      const octets = new Uint8Array(tampon);
      for (let i = 0; i < octets.length; i++) binaire += String.fromCharCode(octets[i]);
      return btoa(binaire);
    },
    [source, LARGEUR_MAX, QUALITE],
  );

  const sortie = join(SORTIE, `${basename(fichier, extname(fichier)).toLowerCase()}.webp`);
  writeFileSync(sortie, Buffer.from(base64, 'base64'));
  const apres = statSync(sortie).size;
  console.log(
    `${fichier.padEnd(16)} ${(avant / 1024).toFixed(0).padStart(6)} Ko → ` +
      `${basename(sortie).padEnd(16)} ${(apres / 1024).toFixed(0).padStart(5)} Ko`,
  );
}

await navigateur.close();
