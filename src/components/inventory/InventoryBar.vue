<!-- Barre fixe en bas de l'écran qui contient les 5 slots de graines. 
Elle relaie les clics vers GameView sans gérer 
elle-même la logique de sélection. -->

<script setup lang="ts">

// ============================================================
// IMPORTS
// ============================================================

// Type InventorySlot pour que TypeScript vérifie les props.
import type { InventorySlot } from '@/types/Inventory'

// On importe InventorySlot.vue sous le nom InventorySlotComponent
// pour éviter un conflit avec le TYPE InventorySlot importé ci-dessus.
// Si on l'importait sous le nom "InventorySlot", TypeScript serait
// confus entre le type et le composant.
import InventorySlotComponent from './InventorySlot.vue'


// ============================================================
// PROPS
// ============================================================

// Ce composant est la BARRE D'INVENTAIRE en bas de l'écran.
// Son rôle : afficher les 5 slots et relayer les clics vers GameView.vue.
// Il ne contient aucune logique métier.
//
// - slots        : tableau des 5 slots de graines.
//                  Un InventorySlotComponent est créé pour chaque slot.
//
// - selectedSlot : le slot actuellement sélectionné, ou null si aucun.
//                  Utilisé pour savoir quel slot afficher avec la bordure dorée.
const props = defineProps<{
  slots       : InventorySlot[]
  selectedSlot: InventorySlot | null
}>()


// ============================================================
// ÉMISSION D'ÉVÉNEMENTS
// ============================================================

// Quand le joueur clique sur un slot :
// InventorySlot.vue émet 'select' → InventoryBar.vue le RELAIE → GameView.vue
// GameView.vue appelle alors selectSlot() dans useInventory.ts.
//
// Ce composant ne traite pas l'événement lui-même : il le relaie simplement.
const emit = defineEmits<{
  (e: 'select', slot: InventorySlot): void
}>()
</script>


<template>
  <!--
    Conteneur de la barre d'inventaire.

    position: fixed : reste toujours visible, ne bouge pas avec la map.

    bottom: 20px : 20px du bas de la fenêtre.

    left: 50% + translateX(-50%) : centrage horizontal parfait.
    left: 50% → bord GAUCHE au centre.
    translateX(-50%) → décale de -50% de la propre largeur → CENTRE au centre.

    z-index: 100 : au-dessus de la map (0) et du HUD (50).
    En dessous du modal GameMenu (200).
  -->
  <div class="inventory-bar">

    <!--
      v-for="slot in slots" :
      Crée UN InventorySlotComponent pour chaque slot.
      Il y a toujours 5 slots (maïs, tomate, carotte, salade, poivron).

      :key="slot.id" :
      Clé unique pour Vue. slot.id = 'slot-corn', 'slot-tomato'...
      Permet à Vue de mettre à jour chaque slot individuellement.

      :slot="slot" :
      L'objet InventorySlot complet passé à InventorySlotComponent.
      Contient itemId, quantity, label pour l'affichage.

      :is-selected="selectedSlot?.id === slot.id" :
      Calcule si CE slot est le slot sélectionné.
      selectedSlot?.id : optionnel chaining → si selectedSlot est null,
        on ne tente pas de lire .id → retourne undefined sans erreur.
      === slot.id : compare avec l'id du slot courant.
      → true = ce slot est sélectionné → bordure dorée dans InventorySlot.vue
      → false = ce slot n'est pas sélectionné → bordure grise normale

      @select="emit('select', $event)" :
      Écoute l'événement 'select' émis par InventorySlotComponent.
      On le RELAIE vers GameView.vue sans le traiter.
      $event = l'objet InventorySlot du slot cliqué.
    -->
    <InventorySlotComponent
      v-for="slot in slots"
      :key="slot.id"
      :slot="slot"
      :is-selected="selectedSlot?.id === slot.id"
      @select="emit('select', $event)"
    />

  </div>
</template>


<style scoped>
.inventory-bar {
  position: fixed;
  bottom: 20px;      /* 20px du bas de la fenêtre */
  left: 50%;
  transform: translateX(-50%); /* centrage horizontal parfait */

  /* Les slots s'alignent horizontalement côte à côte */
  display: flex;
  gap: 8px;          /* 8px entre chaque slot */

  background: rgba(0, 0, 0, 0.75);
  border: 2px solid #888;
  border-radius: 10px;
  padding: 10px;     /* espace intérieur autour des slots */

  /* Au-dessus de la map et du HUD, en dessous du modal */
  z-index: 100;
}
</style>