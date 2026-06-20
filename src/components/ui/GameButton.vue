<!-- Bouton réutilisable dans tout le projet. Il affiche un label, 
peut être désactivé, et remonte les clics vers son parent. 
Tous les boutons du jeu (Menu, Sauvegarder, Fermer...) utilisent ce composant. -->

<script setup lang="ts">

// ============================================================
// PROPS
// ============================================================

// Ce composant est un BOUTON RÉUTILISABLE dans tout le projet.
// Utilisé dans : GameMenu.vue (Sauvegarder, Réinitialiser, Fermer,
// Confirmer, Annuler) et GameView.vue (bouton "Menu").
// En centralisant le style ici, tous les boutons ont le même aspect.
//
// - label    : texte affiché sur le bouton. Obligatoire.
//              Exemple : 'Sauvegarder', 'Menu', 'Annuler'.
//
// - disabled : optionnel (le ? = pas obligatoire).
//              Si non fourni → undefined → bouton actif.
//              Si true → bouton grisé et non cliquable.
//
// Note : pas de "const props = " car on n'utilise pas les props
// dans le script, seulement dans le template.
defineProps<{
  label   : string
  disabled?: boolean  // ? = prop optionnelle
}>()


// ============================================================
// ÉMISSION D'ÉVÉNEMENTS
// ============================================================

// On déclare UN seul événement 'click' sans données associées.
// Le parent écoute avec @click="maFonction".
//
// Pourquoi ne pas utiliser directement @click du <button> dans le parent ?
// Car le parent utilise GameButton comme composant Vue, pas comme
// élément HTML natif. Les événements natifs du <button> interne
// ne remontent pas automatiquement → on les relaie via emit.
const emit = defineEmits<{
  (e: 'click'): void
}>()
</script>


<template>
  <!--
    On utilise l'élément HTML natif <button> (pas un div).
    Important pour la sémantique web et l'accessibilité :
    - focusable au clavier (Tab)
    - déclenche un clic avec Entrée/Espace
    - identifié correctement par les lecteurs d'écran

    :disabled="disabled" :
    Applique l'attribut HTML "disabled" si disabled est true.
    Le navigateur :
    - désactive visuellement le bouton (CSS .game-button:disabled)
    - empêche nativement les clics
    Si disabled est undefined (non fourni) → pas d'attribut → bouton actif.

    @click="emit('click')" :
    Au clic → émet l'événement Vue 'click' vers le parent.

    {{ label }} : affiche le texte du bouton.
  -->
  <button
    class="game-button"
    :disabled="disabled"
    @click="emit('click')"
  >
    {{ label }}
  </button>
</template>


<style scoped>
.game-button {
  background: rgba(0, 0, 0, 0.75);
  border: 2px solid #888;  /* bordure grise par défaut */
  border-radius: 6px;
  color: white;
  font-size: 13px;
  font-weight: bold;
  padding: 6px 16px;
  cursor: pointer;

  /* Transition douce de 0.15s sur la bordure ET le fond.
     Le changement de couleur au hover est progressif → plus agréable. */
  transition: border-color 0.15s, background 0.15s;
}

/*
  :hover:not(:disabled) : hover UNIQUEMENT si le bouton n'est PAS désactivé.
  Sans :not(:disabled), un bouton grisé aurait aussi l'effet hover
  → trompeur pour l'utilisateur.
*/
.game-button:hover:not(:disabled) {
  border-color: gold;
  background: rgba(255, 215, 0, 0.15); /* fond légèrement doré */
}

/* Bouton désactivé : semi-transparent et curseur d'interdiction */
.game-button:disabled {
  opacity: 0.4;          /* 40% d'opacité → grisé */
  cursor: not-allowed;   /* cercle barré */
}
</style>