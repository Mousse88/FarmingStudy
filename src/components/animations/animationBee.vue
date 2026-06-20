<!-- Composant d'animation des abeilles.
     Définit la configuration et la passe à MapAnimation.vue qui fait tout le travail. -->

<script setup lang="ts">

// ============================================================
// IMPORTS
// ============================================================

// MapAnimation : le composant générique qui lit le JSON Tiled,
// gère le timer et affiche les sprites animés.
// Tous les composants d'animation lui délèguent le rendu.
import MapAnimation from './MapAnimation.vue'

// URL du PNG du spritesheet des abeilles, importé via Vite.
// animationBee.png fait 64×32px : 4 frames sur une seule ligne.
import beeImg from '@/assets/tiles/animationBee.png'


// ============================================================
// FONCTION UTILITAIRE : GÉNÉRER LES FRAMES
// ============================================================

// Génère le tableau de frames automatiquement depuis une position
// de départ (startX, startY) plutôt que de les écrire à la main.
// AVANTAGE : code homogène avec tous les autres composants d'animation
// (canard, grenouille, eau...) qui utilisent tous makeFrames().
//
// L'abeille a 4 frames disposées horizontalement dans le PNG.
// Chaque frame fait 16px de large (1 tile).
// Step de 16px en X entre chaque frame.
function makeFrames(startX: number, startY: number) {
  return [
    { x: startX,      y: startY }, // frame 1
    { x: startX + 16, y: startY }, // frame 2
    { x: startX + 32, y: startY }, // frame 3
    { x: startX + 48, y: startY }, // frame 4
  ]
}


// ============================================================
// CONFIGURATION DE L'ANIMATION
// ============================================================

// Objet de configuration passé à MapAnimation.vue via :config="config".
// MapAnimation s'occupe de tout :
// - lire le layer 'animationBee' dans le JSON Tiled
// - trouver les tiles avec GID 1
// - démarrer le timer (120ms)
// - afficher un div par abeille avec le bon backgroundPosition
const config = {

  // Identifiant unique de cette animation
  id: 'bee',

  // Nom du layer dans le JSON Tiled qui contient les positions des abeilles.
  // MapAnimation.vue lira ce layer pour trouver où placer chaque sprite.
  layerName: 'animationBee',

  // URL du PNG du spritesheet (importée via Vite ci-dessus)
  src: beeImg,

  // Liste des GIDs Tiled qui correspondent à une abeille.
  // GID 1 = la tile d'abeille dans notre map.
  // C'est un tableau car certaines animations ont plusieurs GIDs (ex: eau).
  gids: [1],

  // On appelle makeFrames(0, 0) pour générer les 4 frames.
  // startX=0, startY=0 : les frames commencent au coin haut-gauche du PNG.
  frames: makeFrames(0, 0),

  // Durée entre chaque frame en millisecondes.
  // 120ms = ~8 frames/seconde → animation rapide (battement d'ailes)
  speed: 120,

  // Dimensions d'UNE frame en pixels dans le fichier source.
  // L'abeille fait 1×1 tile = 16×16px.
  width:  16,
  height: 16,

  // Dimensions TOTALES du PNG animationBee.png.
  // Nécessaires pour backgroundSize × scale dans MapAnimation.vue.
  imgWidth:  64, // 4 frames × 16px
  imgHeight: 32, // 2 lignes × 16px
}
</script>


<template>
  <!--
    On passe toute la config à MapAnimation.vue via :config="config".
    Ce composant n'a donc besoin d'aucun script supplémentaire.
  -->
  <MapAnimation :config="config" />
</template>