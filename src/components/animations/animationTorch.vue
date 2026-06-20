<!-- Composant d'animation des torches.
     Définit la configuration et la passe à MapAnimation.vue qui fait tout le travail. -->

<script setup lang="ts">

// ============================================================
// IMPORTS
// ============================================================

// MapAnimation : le composant générique qui lit le JSON Tiled,
// gère le timer et affiche les sprites animés.
import MapAnimation from './MapAnimation.vue'

// URL du PNG du spritesheet des torches, importé via Vite.
// torch.png fait 128×48px : 8 frames sur UNE seule ligne.
import torchImg from '@/assets/tiles/torch.png'


// ============================================================
// FONCTION UTILITAIRE : GÉNÉRER LES FRAMES
// ============================================================

// Génère le tableau de 8 frames automatiquement depuis une position
// de départ (startX, startY) plutôt que de les écrire à la main.
//
// La torche a 8 frames disposées horizontalement dans le PNG.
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
  id: 'torch',

  // Nom du layer dans le JSON Tiled qui contient les positions des torches.
  layerName: 'animationTorch',

  // URL du spritesheet des torches
  src: torchImg,

  // GID 1994 = tile du BAS de la torche dans Tiled.
  // La torche occupe 3 tiles en hauteur dans Tiled :
  //   1978 = tile du HAUT
  //   1986 = tile du MILIEU
  //   1994 = tile du BAS (pied de la torche)
  //
  // On filtre uniquement 1994 (le bas) car on veut UNE seule instance
  // du sprite par torche. Le rowOffset: -2 remonte ensuite le sprite
  // pour qu'il couvre les 3 tiles depuis le haut.
  gids: [1994],

  // On appelle makeFrames(0, 0) pour générer les 8 frames.
  // startX=0, startY=0 : les frames commencent au coin haut-gauche du PNG
  // (PNG d'une seule ligne).
  frames: makeFrames(0, 0),

  // 100ms entre chaque frame → l'animation la plus rapide du projet.
  // Simule le vacillement d'une flamme.
  speed: 100,

  // DIFFÉRENCE vs les autres animations 1×1 tile :
  // La torche fait 1 tile de large mais 3 tiles de haut = 16×48px.
  // Seul sprite vertical non carré du projet.
  width:  16,
  height: 48, // 3 tiles de haut

  // Dimensions totales de torch.png
  imgWidth:  128, // 8 frames × 16px
  imgHeight: 48,  // 1 seule ligne de 48px (3 tiles empilées)

  // Décalage de lignes appliqué à la position row de la tile.
  // On filtre le GID 1994 (bas de la torche) → row = ligne du bas.
  // rowOffset: -2 → on remonte de 2 lignes pour partir du HAUT.
  // Exemple : bas de la torche à row=10
  // → row + rowOffset = 10 + (-2) = 8
  // → le sprite commence à la ligne 8 (haut de la torche)
  // → il couvre exactement les 3 tiles Tiled de la torche ✓
  rowOffset: -2,
}
</script>


<template>
  <!--
    On passe toute la config à MapAnimation.vue via :config="config".
    Ce composant n'a donc besoin d'aucun script supplémentaire.
  -->
  <MapAnimation :config="config" />
</template>