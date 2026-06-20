<!-- Zone invisible posée par-dessus chaque parcelle cultivable. 
Elle ne s'affiche pas visuellement sauf au survol (légère surbrillance). 
Son seul rôle est de détecter les clics du joueur et de 
les remonter vers GameView.vue. -->

<script setup lang="ts">

// ============================================================
// IMPORTS
// ============================================================

// Types uniquement pour la vérification TypeScript.
// "import type" = effacé à la compilation, aucun impact sur le bundle.
import type { TileData } from '@/types/Tile'
import type { Crop } from '@/types/Crop'


// ============================================================
// PROPS
// ============================================================

// defineProps = fonction Vue qui déclare les données reçues depuis GameView.vue
//
// Ce composant représente un OVERLAY INVISIBLE posé sur une parcelle cultivable.
// Il ne s'affiche visuellement que lors du survol (légère surbrillance).
// Son seul rôle : détecter les clics du joueur et les remonter vers GameView.vue.
//
// - tile    : données de la tile (col, row, gid, isCultivable).
//             Utilisé pour positionner l'overlay sur la bonne case
//             et pour l'émettre au clic vers GameView.vue.
//
// - crop    : culture existante sur cette case, ou undefined si vide.
//             "Crop | undefined" = soit un objet Crop soit rien.
//             Reçu en prop mais non utilisé directement dans ce composant.
//             Disponible pour une utilisation future (ex: info-bulle au survol).
//
// - scale   : zoom actuel (number simple, pas un Ref).
//             GameView.vue passe scaleRef directement → Vue détecte la dépendance
//             et re-rend quand scaleRef change → l'overlay se repositionne.
//
// - isReady : true si la culture sur cette case est prête à récolter.
//             Reçu en prop mais non utilisé directement dans ce composant.
//             Disponible pour une utilisation future (ex: icône de récolte).
const props = defineProps<{
  tile   : TileData
  crop   : Crop | undefined
  scale  : number
  isReady: boolean
}>()


// ============================================================
// ÉMISSION D'ÉVÉNEMENTS
// ============================================================

// defineEmits = fonction Vue qui déclare les événements qu'un composant peut émettre.
// On déclare UN seul événement 'click' qui transmet le TileData cliqué.
//
// Capturé dans GameView.vue avec @click="handleTileClick".
// handleTileClick reçoit le TileData et décide quoi faire :
// → planter si la case est vide et une graine est sélectionnée
// → récolter si une culture prête est présente
// → ignorer si une culture en cours de croissance est présente
const emit = defineEmits<{
  (e: 'click', tile: TileData): void
}>()


// ============================================================
// GESTION DU CLIC
// ============================================================

// Appelée quand le joueur clique sur l'overlay.
// Émet l'événement 'click' vers GameView.vue avec les données de la tile.
// On aurait pu écrire @click="emit('click', tile)" directement dans le template,
// mais une fonction séparée est plus lisible et permet d'ajouter
// de la logique supplémentaire si besoin dans le futur.
function handleClick() {
  emit('click', props.tile)
}
</script>


<template>
  <!--
    Div transparent positionné exactement sur la tile cultivable.
    Invisible normalement → légèrement visible au survol (CSS .cultivable:hover).

    :class="{ cultivable: tile.isCultivable }" :
    Ajoute la classe 'cultivable' si tile.isCultivable est true.
    → change le curseur en pointer (main cliquable)
    → active l'effet de survol (légère surbrillance blanche)
    En pratique toutes les tiles reçues ici sont cultivables car
    GameView.vue filtre avec cultivableTiles, mais c'est une
    bonne pratique défensive de vérifier quand même.

    :style : positionne et dimensionne l'overlay exactement sur la tile.
    left   = tile.col × 16px × scale → position horizontale en pixels
    top    = tile.row × 16px × scale → position verticale en pixels
    width  = height = 16px × scale   → 1 tile zoomée

    @click="handleClick" :
    Écoute le clic natif du navigateur → appelle handleClick()
    → émet l'événement Vue 'click' vers GameView.vue.
  -->
  <div
    class="tile"
    :class="{ cultivable: tile.isCultivable }"
    :style="{
      left  : tile.col * 16 * scale + 'px',
      top   : tile.row * 16 * scale + 'px',
      width : 16 * scale + 'px',
      height: 16 * scale + 'px',
    }"
    @click="handleClick"
  />
</template>


<style scoped>
.tile {
  /* Se positionne par rapport à .tiles-layer dans GameView.vue */
  position: absolute;

  /* Curseur normal par défaut → sera écrasé par .cultivable */
  cursor: default;
}

.cultivable {
  /* Curseur "main pointeuse" → indique que c'est cliquable */
  cursor: pointer;
}

.cultivable:hover {
  /* Légère surbrillance blanche au survol → indique la case survolée */
  background: rgba(255, 255, 255, 0.1);

  /* Bordure subtile pour délimiter la case survolée */
  border: 1px solid rgba(255, 255, 255, 0.2);
}
</style>