<!-- C'est le chef d'orchestre du jeu. Il initialise tous les composables, 
charge les données sauvegardées au démarrage, 
et gère la logique principale quand le joueur clique sur une parcelle 
(planter ou récolter). Il distribue ensuite les données 
à tous les composants enfants. -->

<script setup lang="ts">

// ============================================================
// IMPORTS VUE
// ============================================================

// ref()         : crée des variables réactives locales
// onMounted()   : hook appelé quand GameView est inséré dans le DOM
// onUnmounted() : hook appelé quand GameView est détruit
import { ref, onMounted, onUnmounted } from 'vue'


// ============================================================
// IMPORTS DES TYPES
// ============================================================

// Types uniquement pour la vérification TypeScript.
import type { ModalConfig } from '@/types/Inventory'
import type { TileData } from '@/types/Tile'


// ============================================================
// IMPORTS DES COMPOSANTS
// ============================================================

// GameMap     : affiche la map Tiled complète (layers statiques + animations)
import GameMap from '@/components/game/GameMap.vue'

// CropField   : conteneur de toutes les cultures en cours sur la map
import CropField from '@/components/game/CropField.vue'

// Tiles       : overlays invisibles et cliquables sur les parcelles cultivables
import Tiles from '@/components/game/Tiles.vue'

// InventoryBar : barre d'inventaire en bas de l'écran (5 slots de graines)
import InventoryBar from '@/components/inventory/InventoryBar.vue'

// GameMenu    : modal du menu (Sauvegarder, Réinitialiser, Fermer)
import GameMenu from '@/components/ui/GameMenu.vue'

// GameButton  : bouton réutilisable (ici pour le bouton "Menu")
import GameButton from '@/components/ui/GameButton.vue'


// ============================================================
// IMPORTS DES COMPOSABLES
// ============================================================

// useMap      : lit le JSON Tiled, retourne cultivableTiles et isCultivable()
import { useMap } from '@/composables/useMap'

// useCrops    : gère plantation, croissance (frames) et récolte des cultures
import { useCrops } from '@/composables/useCrops'

// useInventory: gère les slots, quantités, sélection et réinitialisation
import { useInventory } from '@/composables/useInventory'

// useGameTimer: timer toutes les secondes → met à jour les frames des cultures
import { useGameTimer } from '@/composables/useGameTimer'

// useLocalStorage: sauvegarde et charge les données dans le LocalStorage
import { useLocalStorage } from '@/composables/useLocalStorage'

// useMapDrag  : gère le déplacement de la map par glisser-déposer
import { useMapDrag } from '@/composables/useMapDrag'

// scaleRef    : zoom actuel réactif (Ref<number>)
// updateScale : recalcule le zoom lors du resize de la fenêtre
import { scaleRef, updateScale } from '@/data/mapConfig'


// ============================================================
// INITIALISATION DES COMPOSABLES
// ============================================================

// On appelle chaque composable et on destructure son retour.
// GameView.vue est l'ORCHESTRATEUR : il fait le lien entre tous
// les composables et distribue les données aux composants enfants.

// cultivableTiles : tableau réactif des tiles cultivables (TileData[])
//                   → v-for dans le template pour créer les Tiles.vue
// isCultivable()  : vérifie si une position (col, row) est cultivable
//                   → double vérification dans handleTileClick()
const { cultivableTiles, isCultivable } = useMap()

// crops           : tableau réactif de toutes les cultures en cours
// plant()         : crée une nouvelle culture sur une case
// harvest()       : supprime une culture prête → retourne l'objet Crop
// getCrop()       : retourne la culture d'une case ou undefined si vide
// updateFrames()  : recalcule currentFrame de chaque culture (par timer)
// getCurrentFrame(): retourne la frame à afficher dans Crop.vue
// isReady()       : vérifie si une culture est prête à récolter
const { crops, plant, harvest, getCrop, updateFrames, getCurrentFrame, isReady } = useCrops()

// slots              : tableau réactif des 5 slots de graines
// selectedSlot       : le slot actuellement sélectionné (ou null)
// harvestedResources : ressources récoltées (pour la sauvegarde)
// selectSlot()       : sélectionne/désélectionne un slot
// useSeed()          : consomme 1 graine du slot (-1 quantité)
// addResource()      : ajoute 2 graines au slot après récolte
// getSelectedSeed()  : retourne la graine sélectionnée ou null
// resetInventory()   : remet l'inventaire à l'état initial
const { slots, selectedSlot, harvestedResources, selectSlot, useSeed, addResource, getSelectedSeed, resetInventory } = useInventory()

// Fonctions de sauvegarde/chargement/suppression des données LocalStorage
const { saveCrops, loadCrops, saveInventory, loadInventory, saveResources, loadResources, clearAll } = useLocalStorage()

// offsetX/offsetY : décalage réactif de la map → transform: translate()
// Handlers souris et tactile à brancher sur le div principal
// wasClick()      : distingue clic (planter/récolter) de drag (déplacer)
const { offsetX, offsetY, onMouseDown, onMouseMove, onMouseUp, onTouchStart, onTouchMove, onTouchEnd, wasClick } = useMapDrag()


// ============================================================
// ÉTAT LOCAL : MODAL DU MENU
// ============================================================

// Objet réactif qui contrôle l'affichage et le contenu du modal.
// ref<ModalConfig>({...}) : ref typé avec l'interface ModalConfig.
const modal = ref<ModalConfig>({
  visible: false,                     // caché au départ
  title  : 'Menu',                    // titre affiché dans le modal
  message: 'Que voulez-vous faire ?', // message sous le titre
})

// Ouvre le modal → Transition de fondu dans GameMenu.vue
function openMenu() { modal.value.visible = true }

// Ferme le modal → Transition de fondu de sortie dans GameMenu.vue
function closeMenu() { modal.value.visible = false }


// ============================================================
// SAUVEGARDE
// ============================================================

// Sauvegarde l'état COMPLET du jeu dans le LocalStorage.
// Appelé quand le joueur clique "Sauvegarder" dans GameMenu.vue.
function saveGame() {
  saveCrops(crops.value)                  // cultures en cours
  saveInventory(slots.value)              // quantités de graines
  saveResources(harvestedResources.value) // ressources récoltées
  closeMenu()
}


// ============================================================
// RÉINITIALISATION
// ============================================================

// Remet TOUT le jeu à zéro.
// Appelé quand le joueur confirme "Oui, réinitialiser" dans GameMenu.vue.
function resetGame() {
  resetInventory()              // remet les slots à 10 graines de chaque
  clearAll()                    // supprime toutes les données du LocalStorage
  crops.value = []              // vide le tableau des cultures → disparaissent
  harvestedResources.value = [] // vide les ressources récoltées
  closeMenu()
}


// ============================================================
// GESTION DU CLIC SUR UNE TILE
// ============================================================

// Fonction centrale du gameplay → décide quoi faire au clic sur une parcelle.
// Appelée depuis Tiles.vue via l'événement @click="handleTileClick".
function handleTileClick(tile: TileData) {

  // Si c'était un drag (pas un clic) → on ignore complètement
  if (!wasClick()) return

  // Double vérification que la tile est cultivable (sécurité défensive)
  if (!isCultivable(tile.col, tile.row)) return

  // Culture existante sur cette case (undefined si vide)
  const existingCrop = getCrop(tile.col, tile.row)

  // CAS 1 : culture prête → on la récolte et on ajoute +2 graines
  if (existingCrop && isReady(existingCrop)) {
    const harvested = harvest(tile.col, tile.row)
    if (harvested) addResource(harvested.seedId)
    return
  }

  // CAS 2 : culture en cours (pas prête) → on ne fait rien
  if (existingCrop) return

  // CAS 3 : case vide → on essaie de planter

  // On vérifie qu'une graine est sélectionnée
  const seed = getSelectedSeed()
  if (!seed) return

  // On consomme 1 graine (-1) → false si stock épuisé
  const ok = useSeed(seed.id)
  if (!ok) return

  // Tout est bon → on crée la culture
  plant(tile.col, tile.row, seed)
}


// ============================================================
// TIMER DE CROISSANCE
// ============================================================

// On initialise le timer SANS le démarrer.
// Le démarrage se fait dans onMounted() APRÈS le chargement
// des données LocalStorage pour éviter des conflits.
// onReady = () => {} : pas de notification dans la version actuelle.
const { start } = useGameTimer(crops, updateFrames, isReady, () => {})


// ============================================================
// CYCLE DE VIE DU COMPOSANT
// ============================================================

onMounted(() => {

  // Écoute le redimensionnement → updateScale() recalcule scaleRef
  // → toute la map se redimensionne automatiquement (réactivité Vue)
  window.addEventListener('resize', updateScale)

  // Chargement des données sauvegardées depuis le LocalStorage.
  // On vérifie .length avant d'écraser les valeurs par défaut.
  const savedCrops = loadCrops()
  if (savedCrops.length) crops.value = savedCrops

  const savedInventory = loadInventory()
  if (savedInventory.length) slots.value = savedInventory

  const savedResources = loadResources()
  if (savedResources.length) harvestedResources.value = savedResources

  // On démarre le timer APRÈS le chargement des données.
  // Les cultures chargées continueront de pousser en tenant compte
  // du temps écoulé depuis leur plantation (plantedAt).
  start()
})

// IMPORTANT : on retire l'écouteur resize pour éviter une fuite mémoire.
// Sans ça, updateScale continuerait à s'appeler même après
// la destruction du composant.
// Le timer est nettoyé automatiquement par onUnmounted() dans useGameTimer.ts.
onUnmounted(() => window.removeEventListener('resize', updateScale))
</script>


<template>
  <!--
    Conteneur principal du jeu. Couvre toute la fenêtre (100vw × 100vh).

    Événements souris capturés ici (niveau le plus haut) pour que le drag
    fonctionne même si la souris sort de la map.

    @mouseleave="onMouseUp" : si la souris sort de la fenêtre pendant un drag
    → on arrête le drag (évite que la map reste "collée" à la souris).

    .passive sur touchstart/touchmove : indique au navigateur que l'événement
    n'appellera pas preventDefault() → meilleures performances tactiles.

    cursor: grab / grabbing (CSS) : curseur adapté pour le drag.
    user-select: none (CSS) : empêche la sélection de texte pendant le drag.
  -->
  <div
    class="game-view"
    @mousedown="onMouseDown"
    @mousemove="onMouseMove"
    @mouseup="onMouseUp"
    @mouseleave="onMouseUp"
    @touchstart.passive="onTouchStart"
    @touchmove.passive="onTouchMove"
    @touchend="onTouchEnd"
  >

    <!--
      Conteneur de la map — se déplace avec offsetX/offsetY.
      transform: translate(x, y) décale ce div ET tout son contenu.
      will-change: transform (CSS) : prépare l'accélération GPU → drag fluide.
    -->
    <div
      class="map-container"
      :style="{ transform: `translate(${offsetX}px, ${offsetY}px)` }"
    >

      <!-- La map Tiled : layers statiques + composants d'animation -->
      <GameMap />

      <!--
        Couche des overlays cliquables sur les parcelles.
        pointer-events: all (CSS) : les clics sont captés.

        v-for : crée UN Tiles pour CHAQUE tile cultivable de la map.
        :key : clé unique construite depuis col et row.

        Props transmises à Tiles.vue :
        :tile     → données de la tile (col, row, gid, isCultivable)
        :crop     → culture existante sur cette case ou undefined
        :scale    → scaleRef pour positionner l'overlay
        :is-ready → true si la culture est prête à récolter
                    !! : convertit en boolean (getCrop peut retourner undefined)
                    && : évite d'appeler isReady si getCrop retourne undefined
                    !  après getCrop(...) : non-null assertion TypeScript

        @click → quand Tiles.vue émet 'click' → handleTileClick()
      -->
      <div class="tiles-layer">
        <Tiles
          v-for="tile in cultivableTiles"
          :key="`${tile.col}-${tile.row}`"
          :tile="tile"
          :crop="getCrop(tile.col, tile.row)"
          :scale="scaleRef"
          :is-ready="!!getCrop(tile.col, tile.row) && isReady(getCrop(tile.col, tile.row)!)"
          @click="handleTileClick"
        />
      </div>

      <!--
        Couche des cultures visuelles.
        pointer-events: none (CSS) : les clics traversent vers tiles-layer.

        :crops            → tableau réactif des cultures
        :get-current-frame → fonction pour la frame à afficher
        :is-ready          → fonction pour détecter la maturité
      -->
      <div class="crops-layer">
        <CropField
          :crops="crops"
          :get-current-frame="getCurrentFrame"
          :is-ready="isReady"
        />
      </div>

    </div>

    <!--
      Éléments d'UI FIXES (position: fixed en CSS) :
      ne bougent PAS avec la map → placés EN DEHORS du .map-container.
    -->

    <!-- Barre d'inventaire fixe en bas de l'écran -->
    <InventoryBar
      :slots="slots"
      :selected-slot="selectedSlot"
      @select="selectSlot"
    />

    <!-- Bouton "Menu" fixe en haut à droite -->
    <div class="menu-btn">
      <GameButton label="Menu" @click="openMenu" />
    </div>

    <!--
      Modal du menu principal.
      Invisible par défaut (modal.visible = false).
      Géré par GameMenu.vue avec Transition de fondu.
    -->
    <GameMenu
      :modal="modal"
      @close="closeMenu"
      @save="saveGame"
      @reset="resetGame"
    />

  </div>
</template>


<style scoped>
.game-view {
  position: relative;   /* les enfants en absolute se positionnent ici */
  width: 100vw;         /* toute la largeur de la fenêtre */
  height: 100vh;        /* toute la hauteur de la fenêtre */
  overflow: hidden;     /* cache ce qui dépasse (map > écran) */
  cursor: grab;         /* main ouverte = drag possible */
  background: #1a1a1a;  /* fond sombre si la map ne couvre pas tout */
  user-select: none;    /* empêche la sélection de texte pendant le drag */
}

/* Main fermée quand le bouton souris est pressé */
.game-view:active { cursor: grabbing; }

.map-container {
  position: absolute;  /* positionné par rapport à .game-view */
  top: 0;
  left: 0;
  /* Prépare l'accélération GPU pour les changements de transform
     → drag plus fluide */
  will-change: transform;
}

/* Les deux couches se superposent sur toute la surface de la map */
.tiles-layer,
.crops-layer {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
}

/* tiles-layer capte les clics → planter/récolter */
.tiles-layer { pointer-events: all; }

/* crops-layer ne capte PAS les clics → passent vers tiles-layer */
.crops-layer { pointer-events: none; }

.menu-btn {
  position: fixed;  /* fixe par rapport à la fenêtre */
  top: 16px;
  right: 16px;
  z-index: 100;     /* au-dessus de la map et du HUD */
}
</style>