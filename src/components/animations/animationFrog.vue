<!-- Composant d'animation des grenouilles.
     Définit la configuration et la passe à MapAnimation.vue qui fait tout le travail. -->

<script setup lang="ts">

// ============================================================
// IMPORTS
// ============================================================

// MapAnimation : le composant générique qui lit le JSON Tiled,
// gère le timer et affiche les sprites animés.
import MapAnimation from './MapAnimation.vue'

// URL du PNG du spritesheet des grenouilles, importé via Vite.
// animationFrog.png fait 320×128px.
import frogImg from '@/assets/tiles/animationFrog.png'


// ============================================================
// FONCTION UTILITAIRE : GÉNÉRER LES FRAMES
// ============================================================

// Génère le tableau de 10 frames automatiquement depuis une position
// de départ (startX, startY) plutôt que de les écrire à la main.
//
// La grenouille a 10 frames disposées horizontalement dans le PNG.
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
    { x: startX + 256, y: startY }, // frame 9
    { x: startX + 288, y: startY }, // frame 10
  ]
}


// ============================================================
// CONFIGURATION DE L'ANIMATION
// ============================================================

const config = {

  // Identifiant unique de cette animation
  id: 'frog',

  // Nom du layer dans le JSON Tiled qui contient les positions des grenouilles.
  layerName: 'animationFrog',

  // URL du spritesheet des grenouilles
  src: frogImg,

  // GID 689 = coin haut-gauche de la grenouille dans Tiled.
  // Comme le canard, la grenouille occupe 2×2 tiles dans Tiled.
  // On filtre uniquement 689 pour afficher UN seul sprite de 32×32px
  // par grenouille, depuis son coin haut-gauche.
  gids: [689],

  // On appelle makeFrames(0, 64) pour générer les 10 frames.
  // startX=0 : les frames commencent au bord gauche du PNG.
  // startY=64 : la ligne d'animation de la grenouille dans le PNG
  // (4ème ligne : 4 × 16px = 64px depuis le haut).
  // DIFFÉRENCE vs canard : 10 frames au lieu de 8 → saut complet.
  frames: makeFrames(0, 64),

  // 200ms entre chaque frame → plus lent que le canard (180ms).
  // La grenouille saute paresseusement.
  speed: 200,

  // Comme le canard : sprite 2×2 tiles = 32×32px
  width:  32,
  height: 32,

  // Dimensions totales de animationFrog.png
  imgWidth:  320, // 10 frames × 32px
  imgHeight: 128, // 4 lignes × 32px
}
</script>


<template>
  <!--
    On passe toute la config à MapAnimation.vue via :config="config".
    Ce composant n'a donc besoin d'aucun script supplémentaire.
  -->
  <MapAnimation :config="config" />
</template>