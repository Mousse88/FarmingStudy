<!-- Affiche un slot individuel dans la barre d'inventaire : l'icône de la 
graine extraite du spritesheet, son nom et sa quantité. 
La bordure devient dorée quand le slot est sélectionné. -->

<script setup lang="ts">

// ============================================================
// IMPORTS
// ============================================================

// CSSProperties : type Vue pour que TypeScript vérifie que spriteStyle()
// retourne des propriétés CSS valides (notamment imageRendering: 'pixelated')
// Sans ce typage, TypeScript refuserait 'pixelated' car il ne peut pas
// vérifier que c'est une valeur valide pour imageRendering.
import type { CSSProperties } from 'vue'

// Type InventorySlot pour que TypeScript vérifie que props.slot
// a bien la bonne structure (id, type, itemId, quantity, image, label)
import type { InventorySlot } from '@/types/Inventory'

// seeds : tableau des 5 graines disponibles (généré depuis cropCatalog.ts)
// Utilisé pour trouver spriteX/spriteY de l'icône à afficher dans le slot
import { seeds } from '@/data/seeds'

// Le spritesheet qui contient toutes les icônes de graines (112×688px).
// La colonne 6 (X=96) contient les icônes des produits finis.
// C'est ce PNG qu'on affiche en arrière-plan du div .sprite
import plantingImg from '@/assets/tiles/planting.png'


// ============================================================
// PROPS
// ============================================================

// defineProps = fonction Vue qui déclare les données reçues depuis InventoryBar.vue.
//
// Ce composant représente UN slot individuel dans la barre d'inventaire.
// Il affiche l'icône de la graine, son nom et sa quantité.
//
// - slot       : l'objet InventorySlot complet.
//                Contient :
//                - itemId   : référence à la graine (ex: 'corn') → pour trouver l'icône
//                - quantity : nombre de graines disponibles → affiché en bas à droite
//                - label    : nom de la graine (ex: 'Maïs') → affiché en haut
//
// - isSelected : true si CE slot est actuellement sélectionné par le joueur.
//                Calculé dans InventoryBar.vue : selectedSlot?.id === slot.id
//                Si true → classe CSS 'selected' → bordure dorée + fond légèrement doré
const props = defineProps<{
  slot      : InventorySlot
  isSelected: boolean
}>()


// ============================================================
// ÉMISSION D'ÉVÉNEMENTS
// ============================================================

// defineEmits = fonction Vue qui déclare les événements que ce composant peut émettre.
// Quand le joueur clique sur ce slot → on émet 'select' avec l'objet slot.
// InventoryBar.vue relaie cet événement vers GameView.vue
// qui appelle selectSlot() dans useInventory.ts.
const emit = defineEmits<{
  (e: 'select', slot: InventorySlot): void
}>()


// ============================================================
// RÉCUPÉRER LA GRAINE DU SLOT
// ============================================================

// Cherche et retourne l'objet Seed correspondant à ce slot.
// On compare slot.itemId (ex: 'corn') avec l'id de chaque graine dans seeds.ts.
// .find() retourne le premier élément qui correspond, ou undefined si non trouvé.
function getSeed() {
  return seeds.find(s => s.id === props.slot.itemId)
}


// ============================================================
// STYLE DU SPRITE DE L'ICÔNE
// ============================================================

// Calcule et retourne les styles CSS pour afficher l'icône de la graine
// en utilisant la technique du spritesheet sur planting.png.
//
// : CSSProperties : on type explicitement le retour de la fonction.
// Permet à TypeScript d'accepter imageRendering: 'pixelated'
// car CSSProperties connaît le type exact de chaque propriété CSS.
//
// POURQUOI backgroundSize et pas transform: scale() ?
// transform: scale() peut faire déborder le sprite hors du slot.
// backgroundSize × scale zoome directement dans le CSS → pas de débordement.
function spriteStyle(): CSSProperties {
  const seed = getSeed()

  // Si la graine n'est pas trouvée → objet vide → le div .sprite est invisible
  if (!seed) return {}

  // Scale FIXE à 2.5 pour la navbar (indépendant du zoom de la map).
  // La navbar garde toujours la même taille visuelle sur l'écran,
  // quelle que soit la taille de la fenêtre.
  const scale = 2.5

  return {
    // Image de fond = le spritesheet planting.png
    backgroundImage: `url(${plantingImg})`,

    // Décalage négatif pour afficher la bonne icône dans planting.png.
    // seed.spriteX = 96 (colonne 6, toujours la même pour toutes les graines)
    // seed.spriteY = varie selon la graine (ligne dans le PNG)
    // × scale pour zoomer proportionnellement
    // Exemple maïs (spriteX=96, spriteY=128), scale=2.5 :
    // backgroundPosition = -240px -320px
    backgroundPosition: `${-seed.spriteX * scale}px ${-seed.spriteY * scale}px`,

    // Taille totale du PNG × scale.
    // planting.png fait 112×688px → avec scale 2.5 : 280×1720px
    // INDISPENSABLE pour que backgroundPosition soit cohérent avec le zoom.
    backgroundSize: `${112 * scale}px ${688 * scale}px`,

    // Rendu pixel art net sans lissage
    imageRendering: 'pixelated',

    // Taille du div .sprite = 1 tile × scale = 16×2.5 = 40px
    width : `${16 * scale}px`,
    height: `${16 * scale}px`,
  }
}
</script>


<template>
  <!--
    Conteneur du slot.

    :class="{ selected: isSelected }" :
    Ajoute la classe CSS 'selected' SI isSelected est true.
    { selected: condition } = syntaxe Vue pour les classes conditionnelles.
    La classe 'selected' applique bordure dorée + fond légèrement doré.

    @click="emit('select', slot)" :
    Au clic → émet directement 'select' vers InventoryBar.vue.
    "slot" sans props. car Vue expose automatiquement les props dans le template.
  -->
  <div
    class="slot"
    :class="{ selected: isSelected }"
    @click="emit('select', slot)"
  >

    <!--
      sprite-wrapper : conteneur avec overflow: hidden.
      Limite la zone d'affichage à 40×40px.
      Empêche l'icône de déborder hors du slot si elle est plus grande.
    -->
    <div class="sprite-wrapper">

      <!--
        Le div qui affiche l'icône via backgroundImage (technique spritesheet).
        :style="spriteStyle()" : on APPELLE la fonction → retourne l'objet CSS.
        La fonction est appelée à chaque rendu du composant.
        flex-shrink: 0 (CSS) : le sprite ne rétrécit pas dans le conteneur flex.
      -->
      <div class="sprite" :style="spriteStyle()" />

    </div>

    <!--
      Quantité en bas à droite du slot.
      {{ slot.quantity }} : interpolation Vue → affiche la valeur actuelle.
      Exemple : slot.quantity = 9 → affiche "9"
      text-shadow (CSS) : ombre noire pour rendre le texte lisible sur tout fond.
    -->
    <span class="quantity">{{ slot.quantity }}</span>

    <!--
      Nom de la graine en haut du slot.
      {{ slot.label }} : ex 'Maïs', 'Tomate'...
    -->
    <span class="label">{{ slot.label }}</span>

  </div>
</template>


<style scoped>
.slot {
  /* position: relative : permet à .quantity et .label (position: absolute)
     de se positionner par rapport à CE slot et non à la page */
  position: relative;
  width: 72px;   /* taille sur grand écran */
  height: 72px;
  background: rgba(0, 0, 0, 0.6);
  border: 2px solid #555;   /* bordure grise par défaut */
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  /* Transition douce de 0.15s sur la bordure au hover et à la sélection */
  transition: border-color 0.15s;
}

/* Bordure grise claire au survol → indique l'interactivité */
.slot:hover { border-color: #aaa; }

/* Slot sélectionné : bordure dorée + léger fond doré */
.selected {
  border-color: gold;
  /* rgba(255,215,0) = couleur gold, 0.15 = 15% d'opacité */
  background: rgba(255, 215, 0, 0.15);
}

.sprite-wrapper {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  /* Cache ce qui dépasse les 40×40px → empêche le débordement de l'icône */
  overflow: hidden;
}

/* Le sprite ne doit pas rétrécir dans le conteneur flex */
.sprite { flex-shrink: 0; }

.quantity {
  /* Se positionne par rapport au .slot (position: relative) */
  position: absolute;
  bottom: 3px;
  right: 5px;
  font-size: 12px;
  color: white;
  font-weight: bold;
  /* Ombre noire pour lisibilité sur n'importe quel fond */
  text-shadow: 1px 1px 0 #000;
}

.label {
  position: absolute;
  top: 3px;
  left: 0;
  right: 0;    /* left:0 + right:0 = toute la largeur du slot */
  text-align: center;
  font-size: 10px;
  color: #ddd;
  text-shadow: 1px 1px 0 #000;
}

/* ============================================================
   RESPONSIVE : taille réduite selon la largeur de l'écran
   ============================================================
   @media (max-width: Xpx) : ces styles s'appliquent UNIQUEMENT
   quand la fenêtre fait moins de X pixels de large. */

/* Écrans moyens (< 1280px) : slots légèrement réduits */
@media (max-width: 1280px) {
  .slot           { width: 58px; height: 58px; }
  .sprite-wrapper { width: 38px; height: 38px; }
}

/* Petits écrans / mobile (< 768px) : slots encore plus petits */
@media (max-width: 768px) {
  .slot           { width: 48px; height: 48px; }
  .sprite-wrapper { width: 32px; height: 32px; }
  .label          { font-size: 8px; }
  .quantity       { font-size: 10px; }
}
</style>