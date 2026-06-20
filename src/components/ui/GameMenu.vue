<!-- Fenêtre popup qui apparaît quand le joueur clique sur Menu. 
Elle propose trois actions : Sauvegarder, Réinitialiser (avec un écran 
de confirmation intermédiaire) et Fermer. Elle s'affiche et disparaît 
avec une animation de fondu. -->

<script setup lang="ts">

// ============================================================
// IMPORTS
// ============================================================

// ref() : crée une variable réactive locale.
// Utilisé pour confirmingReset → contrôle quel écran afficher
// dans le modal (menu principal ou écran de confirmation).
import { ref } from 'vue'

// Type ModalConfig pour que TypeScript vérifie que props.modal
// a bien la bonne structure (visible: boolean, title: string, message: string)
import type { ModalConfig } from '@/types/Inventory'

// GameButton : le bouton réutilisable du projet.
// Utilisé pour tous les boutons du modal (Sauvegarder, Réinitialiser, etc.)
import GameButton from './GameButton.vue'


// ============================================================
// PROPS
// ============================================================

// defineProps = fonction Vue qui déclare les données reçues depuis GameView.vue.
//
// Ce composant est le MODAL DU MENU PRINCIPAL.
// Il affiche une fenêtre popup par-dessus le jeu avec des actions.
//
// - modal : objet ModalConfig qui contrôle le modal.
//           Contient :
//           - visible : true = modal affiché / false = modal caché
//           - title   : titre affiché en haut du modal (ex: 'Menu')
//           - message : texte d'explication sous le titre
//           Défini et modifié dans GameView.vue via ref<ModalConfig>({...})
const props = defineProps<{
  modal: ModalConfig
}>()


// ============================================================
// ÉMISSION D'ÉVÉNEMENTS
// ============================================================

// defineEmits = fonction Vue qui déclare les événements que ce composant émet.
// Chaque événement est capturé dans GameView.vue :
//
// 'close' : fermer le modal sans rien faire.
//           @close="closeMenu" dans GameView.vue
//           → closeMenu() passe modal.visible à false
//
// 'save'  : sauvegarder la progression.
//           @save="saveGame" dans GameView.vue
//           → saveGame() appelle saveCrops, saveInventory, saveResources
//
// 'reset' : réinitialiser le jeu (après confirmation dans CE composant).
//           @reset="resetGame" dans GameView.vue
//           → resetGame() remet tout à zéro
const emit = defineEmits<{
  (e: 'close'): void
  (e: 'save' ): void
  (e: 'reset'): void
}>()


// ============================================================
// ÉTAT LOCAL : CONFIRMATION DE RÉINITIALISATION
// ============================================================

// ref(false) : commence en mode "menu principal".
// C'est un état INTERNE à ce composant → GameView.vue n'a pas à le gérer.
// Toute la logique de confirmation est encapsulée ici.
//
// false → affiche le menu principal (Sauvegarder / Réinitialiser / Fermer)
// true  → affiche l'écran de confirmation (Oui réinitialiser / Annuler)
//
// Quand confirmingReset change, Vue re-rend le template automatiquement
// → le bon écran s'affiche grâce au v-if/v-else dans le template.
const confirmingReset = ref(false)


// ============================================================
// FONCTIONS DE GESTION DU MODAL
// ============================================================

// Passe à l'écran de confirmation quand le joueur clique "Réinitialiser".
// On ne réinitialise PAS directement pour éviter une suppression accidentelle.
function askReset() { confirmingReset.value = true }

// Retourne au menu principal sans réinitialiser.
// Appelée quand le joueur clique "Annuler" dans l'écran de confirmation.
function cancelReset() { confirmingReset.value = false }

// Confirme la réinitialisation :
// 1. Remet confirmingReset à false → prochaine ouverture sur menu principal
// 2. Émet 'reset' → GameView.vue appelle resetGame()
function confirmReset() {
  confirmingReset.value = false
  emit('reset')
}

// Ferme le modal :
// 1. Remet confirmingReset à false → prochaine ouverture sur menu principal
// 2. Émet 'close' → GameView.vue appelle closeMenu() → modal.visible = false
function handleClose() {
  confirmingReset.value = false
  emit('close')
}
</script>


<template>
  <!--
    <Transition name="fade"> :
    Composant Vue natif qui anime l'apparition/disparition du modal.
    name="fade" → Vue applique automatiquement ces classes CSS :
    - .fade-enter-active  : pendant toute la durée de l'apparition
    - .fade-enter-from    : état initial avant l'apparition (opacity: 0)
    - .fade-leave-active  : pendant toute la durée de la disparition
    - .fade-leave-to      : état final de la disparition (opacity: 0)
    Résultat : le modal apparaît et disparaît avec un fondu de 0.3s.
  -->
  <Transition name="fade">

    <!--
      v-if="modal.visible" :
      Le modal n'existe dans le DOM QUE si modal.visible est true.
      Quand openMenu() → modal.visible = true → Transition anime l'apparition.
      Quand closeMenu() → modal.visible = false → Transition anime la disparition.

      @click.self="handleClose" :
      Ferme le modal si le joueur clique sur l'overlay (fond sombre).
      .self = modificateur Vue → l'événement ne se déclenche QUE si le clic
      est directement sur CE div, pas sur ses enfants (le modal lui-même).
      → cliquer EN DEHORS du modal ferme, mais cliquer SUR le modal ne ferme pas.
    -->
    <div v-if="modal.visible" class="modal-overlay" @click.self="handleClose">
      <div class="modal">

        <!--
          <template> : élément Vue virtuel → aucun HTML généré dans le DOM.
          Sert à regrouper plusieurs éléments sous une condition v-if/v-else
          sans ajouter de div inutile.

          v-if="confirmingReset" : affiche l'écran de confirmation
          quand confirmingReset = true (joueur a cliqué "Réinitialiser")
        -->
        <template v-if="confirmingReset">
          <h2 class="modal-title">Confirmation</h2>
          <p class="modal-message">
            Es-tu sûr de vouloir tout réinitialiser ? Cette action est irréversible.
          </p>
          <div class="modal-actions">
            <!-- Confirme → confirmReset() : emit('reset') + ferme -->
            <GameButton label="Oui, réinitialiser" @click="confirmReset" />
            <!-- Annule → cancelReset() : retour au menu principal -->
            <GameButton label="Annuler" @click="cancelReset" />
          </div>
        </template>

        <!--
          v-else : affiche le menu principal si confirmingReset = false.
          C'est l'écran affiché par défaut à l'ouverture du modal.
          modal.title et modal.message viennent des props (GameView.vue).
        -->
        <template v-else>
          <h2 class="modal-title">{{ modal.title }}</h2>
          <p class="modal-message">{{ modal.message }}</p>
          <div class="modal-actions">
            <!-- Sauvegarde → émet 'save' directement vers GameView.vue -->
            <GameButton label="Sauvegarder"   @click="emit('save')" />
            <!-- Réinitialiser → askReset() : passe à l'écran de confirmation -->
            <GameButton label="Réinitialiser" @click="askReset" />
            <!-- Fermer → handleClose() : reset confirmingReset + émet 'close' -->
            <GameButton label="Fermer"        @click="handleClose" />
          </div>
        </template>

      </div>
    </div>
  </Transition>
</template>


<style scoped>
.modal-overlay {
  position: fixed;
  /* inset: 0 = raccourci CSS pour top:0, right:0, bottom:0, left:0
     → couvre TOUTE la fenêtre du navigateur */
  inset: 0;
  /* Fond noir semi-transparent → assombrit le jeu derrière le modal */
  background: rgba(0, 0, 0, 0.6);
  /* Centre le .modal horizontalement ET verticalement */
  display: flex;
  align-items: center;
  justify-content: center;
  /* Au-dessus de tout le reste
     Ordre : map (0) → HUD (50) → navbar (100) → modal (200) */
  z-index: 200;
}

.modal {
  background: #1a1a1a;
  border: 2px solid #888;
  /* Coins plus arrondis que les autres éléments → aspect "fenêtre" */
  border-radius: 12px;
  padding: 24px 32px;
  /* min-width : le modal fait au minimum 300px → évite un modal trop étroit */
  min-width: 300px;
  /* Empile titre, message et boutons verticalement */
  display: flex;
  flex-direction: column;
  gap: 16px;
  color: white;
}

.modal-title   { font-size: 18px; font-weight: bold; color: gold; text-align: center; }
.modal-message { font-size: 13px; color: #ccc; text-align: center; }
.modal-actions { display: flex; gap: 10px; justify-content: center; }

/* Animation de fondu appliquée par <Transition name="fade"> */
.fade-enter-active,
.fade-leave-active { transition: opacity 0.3s ease; }
/* Invisible au début de l'apparition et à la fin de la disparition */
.fade-enter-from,
.fade-leave-to     { opacity: 0; }
</style>