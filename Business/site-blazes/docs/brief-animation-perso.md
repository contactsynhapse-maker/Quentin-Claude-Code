# Animation « sauce personnalisée » — scénario et prompts IA

## Le scénario (section épinglée, tout suit le scroll, dans les deux sens)

| Scroll | À l'écran | Texte |
|---|---|---|
| 0 → 15 % | Plan large : un pré doré au coucher du soleil, un couple minuscule au loin, de dos. Lent mouvement de caméra. | Accroche mystérieuse, en grand : **« Chaque sauce a son histoire. »** |
| 15 → 35 % | La caméra avance et commence à tourner autour du couple. | L'accroche s'efface. Petite ligne : **« Et si la prochaine, c'était la tienne ? »** |
| 35 → 65 % | Orbite + zoom : on passe de dos à de face, ils s'embrassent, plan de plus en plus serré. | — |
| 65 → 75 % | Cadrage final = exactement la photo de l'étiquette. L'image se fond dans la photo imprimée sur la bouteille 3D (même image). | — |
| 75 → 100 % | Dézoom : le papier de l'étiquette apparaît, puis toute la bouteille, qui pivote et se pose à sa place. On arrive sur le formulaire (nom, texte, photo, intensité). | Révélation en conclusion : **« Ta sauce. Ton histoire. »** + bouton « Créer ma sauce » |

## Ce qu'il faut générer

1. **Image A — plan large** (16:9, au moins 3000 px de large)
2. **Image B — gros plan final** (même couple, même lumière, cadrage de l'étiquette ≈ 4:3)
3. **Vidéo** de 6 à 8 s qui va de A à B (outils avec « image de début + image de fin » : Kling, Runway Gen-4, Veo, Luma…)

Envoyer la photo du couple en **image de référence** à chaque génération, pour garder les mêmes visages.

---

### Prompt image A — plan large (en anglais, ça marche mieux)

> Cinematic wide shot of the couple from the reference photo, standing far away in the middle of a vast golden meadow near Toulouse, south of France, at golden hour. They are small in the frame, seen from behind, holding each other, about to kiss. Tall dry grass and wild flowers gently backlit, warm soft sunlight, light haze, rolling hills on the horizon. Shot on 35mm, shallow depth of field, natural colors, subtle film grain, premium lifestyle advertising photography. Calm, romantic, authentic. No text, no logo. 16:9, ultra high resolution.

### Prompt image B — gros plan final (doit ressembler à l'étiquette)

> Close-up portrait of the same couple from the reference photo kissing tenderly in the same golden meadow at golden hour, framed from the shoulders up, both faces clearly visible in three-quarter profile, centered composition. Warm backlight creating a soft rim light in their hair, blurred golden grass in the background. Same outfits, same light and same color grading as the wide shot. Natural skin, authentic emotion, premium lifestyle photography, 85mm lens, soft bokeh. No text, no logo. 4:3, ultra high resolution.

### Prompt vidéo — de l'image A à l'image B

> (image de début : A — image de fin : B)
> One continuous cinematic camera move, no cuts. The camera slowly pushes in from the wide shot while orbiting smoothly around the couple, about 120 degrees, moving from behind them to the front, ending on a close-up of their kiss that matches the last frame exactly. The couple stays almost still, holding each other, only a gentle natural sway; grass and hair move softly in the breeze. Constant golden hour light, consistent faces and outfits throughout, realistic motion, steady gimbal-like movement, no shaking, no zoom jumps, no morphing. 8 seconds, 24 fps, 1080p or higher, 16:9.

**À éviter** (champ « negative prompt » s'il existe) :
> cuts, jump cuts, fast motion, camera shake, morphing faces, extra people, distorted hands, text, watermark, logo, oversaturated colors, cartoon, CGI look

### Conseils
- Générer d'abord A et B, vérifier que c'est bien le même couple, **puis** la vidéo.
- Si l'outil propose « camera control », choisir **orbit + push in** (ou « arc right + dolly in »).
- Faire 2 ou 3 essais de vidéo et garder la plus fluide.
- Envoyer : l'image B en grand (elle remplacera la photo de l'étiquette) et la vidéo en .mp4.
