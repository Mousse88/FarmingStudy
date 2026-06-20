<!-- Composant d'animation des canards.
     Définit la configuration et la passe à MapAnimation.vue qui fait tout le travail. -->

<script setup lang="ts">

// ============================================================
// IMPORTS
// ============================================================

// MapAnimation : le composant générique qui lit le JSON Tiled,
// gère le timer et affiche les sprites animés.
import MapAnimation from './MapAnimation.vue'

// URL du PNG du spritesheet des canards, importé via Vite.
// animationDuck.png fait 256×640px : contient de nombreuses animations
// sur plusieurs lignes (marcher, nager, voler...).
import duckImg from '@/assets/tiles/animationDuck.png'


// ============================================================
// FONCTION UTILITAIRE : GÉNÉRER LES FRAMES
// ============================================================

// Génère le tableau de 8 frames automatiquement depuis une position
// de départ (startX, startY) plutôt que de les écrire à la main.
//
// Le canard a 8 frames disposées horizontalement dans le PNG.
// Chaque frame fait 32px de large (2 tiles côte à côte).
// Step de 32px en X entre chaque frame.
function makeFrames(startX: number, startY: number) {
  return [
    { x: startX,       y: startY }, // frame 1
    { x: startX + 32,  y: startY }, // frame 2
    { x: startX + 64,  y: startY }, // frame 3
    { x: startX + 96,  y: startY }, // frame 4
    { x: startX + 128, y: startY }, // frame 5
    { x: startX + 160, y: startY }, // frame 6
    { x: startX + 192, y: startY }, // frame 7
    { x: startX + 224, y: startY }, // frame 8
  ]
}


// ============================================================
// CONFIGURATION DE L'ANIMATION
// ============================================================

const config = {

  // Identifiant unique de cette animation
  id: 'duck',

  // Nom du layer dans le JSON Tiled qui contient les positions des canards.
  layerName: 'animationDuck',

  // URL du spritesheet des canards
  src: duckImg,

  // GID 297 = coin haut-gauche du canard dans Tiled.
  // Le canard occupe 2×2 tiles dans Tiled :
  //   297 298  (ligne du haut)
  //   313 314  (ligne du bas)
  // On filtre uniquement 297 pour afficher UN seul sprite de 32×32px
  // par canard, depuis son coin haut-gauche.
  gids: [297],

  // On appelle makeFrames(0, 288) pour générer les 8 frames.
  // startX=0 : les frames commencent au bord gauche du PNG.
  // startY=288 : la ligne d'animation de nage du canard dans le PNG
  // (18ème ligne : 18 × 16px = 288px depuis le haut).
  frames: makeFrames(0, 288),

  // 180ms entre chaque frame → plus lent que l'abeille (120ms).
  // Le canard se déplace posément.
  speed: 180,

  // Le canard fait 2×2 tiles = 32×32px
  // DIFFÉRENCE vs l'abeille qui faisait 1×1 tile = 16×16px
  width:  32,
  height: 32,

  // Dimensions totales de animationDuck.png
  imgWidth:  256, // 8 frames × 32px
  imgHeight: 640, // nombreuses lignes d'animations différentes
}
</script>


<template>
  <!--
    On passe toute la config à MapAnimation.vue via :config="config".
    Ce composant n'a donc besoin d'aucun script supplémentaire.
  -->
  <MapAnimation :config="config" />
</template>