<!-- Composant d'animation des champignons.
     Définit la configuration et la passe à MapAnimation.vue qui fait tout le travail. -->

<script setup lang="ts">

// ============================================================
// IMPORTS
// ============================================================

// MapAnimation : le composant générique qui lit le JSON Tiled,
// gère le timer et affiche les sprites animés.
import MapAnimation from './MapAnimation.vue'

// URL du PNG du spritesheet des champignons, importé via Vite.
// animationMushroom.png fait 96×16px : 6 frames sur UNE seule ligne.
import mushroomImg from '@/assets/tiles/animationMushroom.png'


// ============================================================
// FONCTION UTILITAIRE : GÉNÉRER LES FRAMES
// ============================================================

// Génère le tableau de 6 frames automatiquement depuis une position
// de départ (startX, startY) plutôt que de les écrire à la main.
//
// Le champignon a 6 frames disposées horizontalement dans le PNG.
// Chaque frame fait 16px de large (1 tile).
// Step de 16px en X entre chaque frame.
function makeFrames(startX: number, startY: number) {
  return [
    { x: startX,      y: startY }, // frame 1
    { x: startX + 16, y: startY }, // frame 2
    { x: startX + 32, y: startY }, // frame 3
    { x: startX + 48, y: startY }, // frame 4
    { x: startX + 64, y: startY }, // frame 5
    { x: startX + 80, y: startY }, // frame 6
  ]
}


// ============================================================
// CONFIGURATION DE L'ANIMATION
// ============================================================

const config = {

  // Identifiant unique de cette animation
  id: 'mushroom',

  // Nom du layer dans le JSON Tiled qui contient les positions des champignons.
  layerName: 'animationMushroom',

  // URL du spritesheet des champignons
  src: mushroomImg,

  // GID 817 = la tile de champignon animé dans notre map.
  // Le champignon occupe 1×1 tile → un seul GID suffit.
  gids: [817],

  // On appelle makeFrames(0, 0) pour générer les 6 frames.
  // startX=0, startY=0 : les frames commencent au coin haut-gauche du PNG
  // (PNG d'une seule ligne).
  frames: makeFrames(0, 0),

  // 250ms entre chaque frame → modérément lent.
  // Le champignon pulse doucement.
  speed: 250,

  // Sprite 1×1 tile = 16×16px (comme l'abeille et l'herbe)
  width:  16,
  height: 16,

  // Dimensions totales de animationMushroom.png
  imgWidth:  96, // 6 frames × 16px (moins large que l'herbe qui avait 128px)
  imgHeight: 16, // 1 seule ligne de 16px
}
</script>


<template>
  <!--
    On passe toute la config à MapAnimation.vue via :config="config".
    Ce composant n'a donc besoin d'aucun script supplémentaire.
  -->
  <MapAnimation :config="config" />
</template>