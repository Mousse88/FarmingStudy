<!-- Conteneur simple qui affiche toutes les cultures en même temps via un v-for. 
Il ne contient aucune logique — il reçoit les fonctions nécessaires depuis 
GameView et les transmet à chaque Crop.vue. -->

<script setup lang="ts">

// ============================================================
// IMPORTS
// ============================================================

// Type Crop pour que TypeScript vérifie que le tableau crops
// contient bien des objets Crop valides (id, seedId, col, row...)
import type { Crop } from '@/types/Crop'

// On importe Crop.vue sous le nom CropComponent pour éviter un conflit :
// si on l'importait sous le nom "Crop", TypeScript serait confus
// entre le TYPE Crop (importé juste au-dessus) et le COMPOSANT Crop.vue
import CropComponent from './Crop.vue'


// ============================================================
// PROPS
// ============================================================

// defineProps = fonction Vue qui déclare les données reçues depuis GameView.vue
//
// Ce composant est un CONTENEUR SIMPLE : il n'a aucune logique propre.
// Son seul rôle est de parcourir le tableau crops et créer
// un CropComponent pour chaque culture active sur la map.
// Toute la logique (calcul des frames, détection de maturité) reste
// dans GameView.vue qui passe les fonctions nécessaires en props.
//
// - crops          : tableau réactif de toutes les cultures en cours.
//                    Quand une culture est ajoutée (plantation) ou supprimée
//                    (récolte), Vue re-rend automatiquement ce composant.
//
// - getCurrentFrame: fonction qui retourne la frame à afficher pour une culture.
//                    (crop: Crop) => number signifie :
//                    "une fonction qui prend un Crop et retourne un number"
//                    On passe une FONCTION en prop plutôt que d'importer
//                    useCrops directement → couplage faible entre les composants.
//
// - isReady        : fonction qui vérifie si une culture est prête à récolter.
//                    (crop: Crop) => boolean signifie :
//                    "une fonction qui prend un Crop et retourne un boolean"
//                    Si true → CropComponent affiche le harvestSprite
//                    Si false → CropComponent affiche la frame de croissance
const props = defineProps<{
  crops          : Crop[]
  getCurrentFrame: (crop: Crop) => number
  isReady        : (crop: Crop) => boolean
}>()
</script>


<template>
  <!--
    Conteneur de toutes les cultures.

    position: absolute + top/left: 0 + width/height: 100% (CSS) :
    Ce div se superpose exactement sur toute la surface de la map.

    pointer-events: none (CSS) :
    INDISPENSABLE → les clics traversent ce layer et ses enfants.
    Sans ça, les divs des cultures bloqueraient les clics sur les
    parcelles en dessous → impossible de planter ou récolter.
    Les clics sont gérés par tiles-layer dans GameView.vue.
  -->
  <div class="crop-field">

    <!--
      v-for="crop in crops" :
      Crée UN CropComponent pour CHAQUE culture du tableau.
      Quand crops change (ajout/suppression), Vue met à jour
      automatiquement la liste des CropComponents.

      :key="crop.id" :
      Clé unique obligatoire pour Vue dans un v-for.
      crop.id = identifiant unique au format "col-row" (ex: "12-8").
      Permet à Vue de mettre à jour chaque culture individuellement
      sans tout re-rendre → performances optimisées.

      :crop="crop" :
      L'objet Crop complet passé à CropComponent.
      Le : = binding dynamique → valeur réactive.

      :current-frame="getCurrentFrame(crop)" :
      On APPELLE la fonction avec la culture courante.
      Elle retourne 0, 1, 2 ou 3 selon l'avancement de la croissance.
      current-frame en kebab-case = currentFrame en camelCase dans Crop.vue
      (Vue convertit automatiquement kebab-case ↔ camelCase pour les props).

      :is-ready="isReady(crop)" :
      On APPELLE la fonction avec la culture courante.
      Elle retourne true si crop.currentFrame >= growthFrames.length.
      Si true → Crop.vue affiche le harvestSprite au lieu de la frame.
    -->
    <CropComponent
      v-for="crop in crops"
      :key="crop.id"
      :crop="crop"
      :current-frame="getCurrentFrame(crop)"
      :is-ready="isReady(crop)"
    />

  </div>
</template>


<style scoped>
.crop-field {
  /* Se superpose exactement sur toute la surface de la map */
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;

  /* Les clics traversent ce layer ET tous ses enfants (les cultures).
     Sans ça, les divs des cultures bloqueraient les clics sur les
     parcelles → impossible de planter ou récolter. */
  pointer-events: none;
}
</style>