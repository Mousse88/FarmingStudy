<!-- Composant d'animation de l'herbe.
     Définit la configuration et la passe à MapAnimation.vue qui fait tout le travail. -->

<script setup lang="ts">

// ============================================================
// IMPORTS
// ============================================================

// MapAnimation : le composant générique qui lit le JSON Tiled,
// gère le timer et affiche les sprites animés.
import MapAnimation from './MapAnimation.vue'

// URL du PNG du spritesheet de l'herbe animée, importé via Vite.
// animationGrass.png fait 128×16px : 8 frames sur UNE seule ligne.
import grassImg from '@/assets/tiles/animationGrass.png'


// ============================================================
// FONCTION UTILITAIRE : GÉNÉRER LES FRAMES
// ============================================================

// Génère le tableau de 8 frames automatiquement depuis une position
// de départ (startX, startY) plutôt que de les écrire à la main.
//
// L'herbe a 8 frames disposées horizontalement dans le PNG.
// Chaque frame fait 16px de large (1 tile).
// Step de 16px en X entre chaque frame.
function makeFrames(startX: number, startY: number) {
  return [
    { x: startX,       y: startY }, // frame 1
    { x: startX + 16,  y: startY }, // frame 2
    { x: startX + 32,  y: startY }, // frame 3
    { x: startX + 48,  y: startY }, // frame 4
    { x: startX + 64,  y: startY }, // frame 5
    { x: startX + 80,  y: startY }, // frame 6
    { x: startX + 96,  y: startY }, // frame 7
    { x: startX + 112, y: startY }, // frame 8
  ]
}


// ============================================================
// CONFIGURATION DE L'ANIMATION
// ============================================================

const config = {

  // Identifiant unique de cette animation
  id: 'grass',

  // Nom du layer dans le JSON Tiled qui contient les positions de l'herbe animée.
  layerName: 'animationGrass',

  // URL du spritesheet de l'herbe
  src: grassImg,

  // GID 809 = la tile d'herbe animée dans notre map.
  // L'herbe occupe 1×1 tile → un seul GID suffit.
  gids: [809],

  // On appelle makeFrames(0, 0) pour générer les 8 frames.
  // startX=0, startY=0 : les frames commencent au coin haut-gauche du PNG
  // (PNG d'une seule ligne).
  frames: makeFrames(0, 0),

  // 300ms entre chaque frame → l'animation la plus lente du projet.
  // L'herbe se balance doucement dans le vent.
  speed: 300,

  // Sprite 1×1 tile = 16×16px (comme l'abeille)
  width:  16,
  height: 16,

  // Dimensions totales de animationGrass.png
  imgWidth:  128, // 8 frames × 16px
  imgHeight: 16,  // 1 seule ligne de 16px
}
</script>


<template>
  <!--
    On passe toute la config à MapAnimation.vue via :config="config".
    Ce composant n'a donc besoin d'aucun script supplémentaire.
  -->
  <MapAnimation :config="config" />
</template>