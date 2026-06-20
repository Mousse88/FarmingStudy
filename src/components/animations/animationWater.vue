<!-- Composant d'animation de l'eau.
     C'est l'animation la plus complexe du projet : 13 GIDs différents,
     chacun avec ses propres frames. Passe la configuration à MapAnimation.vue. -->

<script setup lang="ts">

// ============================================================
// IMPORTS
// ============================================================

// MapAnimation : le composant générique qui lit le JSON Tiled,
// gère le timer et affiche les sprites animés.
import MapAnimation from './MapAnimation.vue'

// URL du PNG du spritesheet de l'eau, importé via Vite.
// animationWater.png fait 384×80px.
import waterImg from '@/assets/tiles/animationWater.png'


// ============================================================
// FONCTION UTILITAIRE : GÉNÉRER LES FRAMES D'UN GID
// ============================================================

// L'eau a 13 GIDs différents, chacun avec ses propres 8 frames.
// Plutôt que d'écrire les 13 × 8 = 104 frames à la main,
// makeFrames() génère automatiquement les 8 frames d'un GID
// à partir de sa position de départ dans le PNG.
//
// Le step entre frames est de 48px en X
// car 3 GIDs côte à côte × 16px = 48px par "colonne de frames".
function makeFrames(startX: number, startY: number) {
  return [
    { x: startX,       y: startY }, // frame 1
    { x: startX + 48,  y: startY }, // frame 2
    { x: startX + 96,  y: startY }, // frame 3
    { x: startX + 144, y: startY }, // frame 4
    { x: startX + 192, y: startY }, // frame 5
    { x: startX + 240, y: startY }, // frame 6
    { x: startX + 288, y: startY }, // frame 7
    { x: startX + 336, y: startY }, // frame 8
  ]
}


// ============================================================
// CONFIGURATION DE L'ANIMATION
// ============================================================

const config = {

  // Identifiant unique de cette animation
  id: 'water',

  // Nom du layer dans le JSON Tiled qui contient les positions de l'eau.
  layerName: 'animationWater',

  // URL du spritesheet de l'eau
  src: waterImg,

  // DIFFÉRENCE MAJEURE vs toutes les autres animations :
  // L'eau utilise 13 GIDs différents au lieu d'un seul.
  // Chaque GID correspond à un type de tile d'eau différent
  // (bord gauche, centre, bord droit, coin...) selon sa position
  // dans la zone aquatique de la map.
  gids: [
    885, 886, 887, // ligne Y=0  dans le PNG
    909, 910, 911, // ligne Y=16 dans le PNG
    933, 934, 935, // ligne Y=32 dans le PNG
    957, 958,      // ligne Y=48 dans le PNG
    981, 982,      // ligne Y=64 dans le PNG
  ],

  // AUTRE GRANDE DIFFÉRENCE vs les autres animations :
  // frames est un OBJET (dictionnaire) GID → tableau de 8 frames.
  // Chaque GID a ses propres frames à des positions différentes dans le PNG
  // car chaque type de tile d'eau a son propre décalage dans le spritesheet.
  // makeFrames(startX, startY) calcule les 8 frames depuis ce point de départ.
  frames: {
    // ---- LIGNE Y=0 du PNG ----
    885: makeFrames(0,  0),  // col 0 : frames démarrent à X=0
    886: makeFrames(16, 0),  // col 1 : frames démarrent à X=16
    887: makeFrames(32, 0),  // col 2 : frames démarrent à X=32

    // ---- LIGNE Y=16 du PNG ----
    909: makeFrames(0,  16),
    910: makeFrames(16, 16),
    911: makeFrames(32, 16),

    // ---- LIGNE Y=32 du PNG ----
    933: makeFrames(0,  32),
    934: makeFrames(16, 32),
    935: makeFrames(32, 32),

    // ---- LIGNE Y=48 du PNG ----
    957: makeFrames(0,  48),
    958: makeFrames(16, 48),

    // ---- LIGNE Y=64 du PNG ----
    981: makeFrames(0,  64),
    982: makeFrames(16, 64),
  },

  // 150ms entre chaque frame → toutes les tiles d'eau avancent
  // à la même frame → l'eau ondule de façon cohérente sur toute la zone.
  speed: 150,

  // L'eau fait 1×1 tile = 16×16px (comme l'abeille, l'herbe, le champignon)
  width:  16,
  height: 16,

  // Dimensions totales de animationWater.png
  imgWidth:  384, // largeur totale du PNG
  imgHeight: 80,  // 5 lignes × 16px de haut
}
</script>


<template>
  <!--
    On passe toute la config à MapAnimation.vue via :config="config".
    Ce composant n'a donc besoin d'aucun script supplémentaire.
  -->
  <MapAnimation :config="config" />
</template>