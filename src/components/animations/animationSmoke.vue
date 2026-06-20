<!-- Composant d'animation de la fumée de cheminée.
     Définit la configuration et la passe à MapAnimation.vue qui fait tout le travail. -->

<script setup lang="ts">

// ============================================================
// IMPORTS
// ============================================================

// MapAnimation : le composant générique qui lit le JSON Tiled,
// gère le timer et affiche les sprites animés.
import MapAnimation from './MapAnimation.vue'

// URL du PNG du spritesheet de la fumée, importé via Vite.
// animationSmoke.png fait 500×32px : 5 frames sur UNE seule ligne.
import smokeImg from '@/assets/tiles/animationSmoke.png'


// ============================================================
// FONCTION UTILITAIRE : GÉNÉRER LES FRAMES
// ============================================================

// Génère le tableau de 5 frames automatiquement depuis une position
// de départ (startX, startY) plutôt que de les écrire à la main.
//
// La fumée a 5 frames disposées horizontalement dans le PNG.
// DIFFÉRENCE vs les autres animations :
// Le step entre frames est de 48px (pas 16 ou 32px)
// car le sprite fait 48px de large (3 tiles).
function makeFrames(startX: number, startY: number) {
  return [
    { x: startX,       y: startY }, // frame 1
    { x: startX + 48,  y: startY }, // frame 2
    { x: startX + 96,  y: startY }, // frame 3
    { x: startX + 144, y: startY }, // frame 4
    { x: startX + 192, y: startY }, // frame 5
  ]
}


// ============================================================
// CONFIGURATION DE L'ANIMATION
// ============================================================

const config = {

  // Identifiant unique de cette animation
  id: 'smoke',

  // Nom du layer dans le JSON Tiled qui contient les positions de la fumée.
  layerName: 'animationSmoke',

  // URL du spritesheet de la fumée
  src: smokeImg,

  // GID 823 = coin haut-gauche de la fumée dans Tiled.
  // La fumée occupe 3×2 tiles dans Tiled (6 cases au total).
  // On filtre uniquement 823 pour afficher UN seul sprite de 48×32px
  // par fumée, depuis son coin haut-gauche.
  gids: [823],

  // On appelle makeFrames(0, 0) pour générer les 5 frames.
  // startX=0, startY=0 : les frames commencent au coin haut-gauche du PNG
  // (PNG d'une seule ligne).
  frames: makeFrames(0, 0),

  // 120ms entre chaque frame → même vitesse que l'abeille.
  // La fumée monte rapidement de façon continue.
  speed: 120,

  // DIFFÉRENCE vs toutes les autres animations :
  // La fumée fait 3×2 tiles = 48×32px → seul sprite rectangulaire non carré.
  width:  48, // 3 tiles de large
  height: 32, // 2 tiles de haut

  // Dimensions totales de animationSmoke.png
  imgWidth:  500, // largeur totale du PNG (avec espaces entre les frames)
  imgHeight: 32,  // 1 seule ligne de 32px
}
</script>


<template>
  <!--
    On passe toute la config à MapAnimation.vue via :config="config".
    Ce composant n'a donc besoin d'aucun script supplémentaire.
  -->
  <MapAnimation :config="config" />
</template>