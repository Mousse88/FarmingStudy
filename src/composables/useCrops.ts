// Contient toute la logique des cultures : créer une culture quand 
// on plante, calculer quelle frame afficher selon le temps écoulé, 
// supprimer la culture quand on récolte. C'est ici que se décide 
// si une culture est prête ou non.

// ============================================================
// IMPORTS
// ============================================================

// ref() : crée une variable réactive Vue.
// Quand crops change (ajout, suppression, modification d'une culture),
// tous les composants qui l'utilisent se mettent à jour automatiquement.
import { ref } from 'vue'

// Types pour la vérification TypeScript uniquement.
// Crop : structure d'une culture en cours (col, row, seedId, currentFrame...)
// Seed : structure d'une graine (id, name, growthTime, frames...)
import type { Crop } from '@/types/Crop'
import type { Seed } from '@/types/Seed'

// getCropById : cherche dans cropCatalog.ts les infos statiques d'une culture.
// Prend l'id de la graine (ex: 'corn') et retourne son CropCatalogItem
// qui contient growthTime, growthFrames, tileHeight, harvestSprite...
// DIFFÉRENCE vs ancienne version qui utilisait seeds.ts :
// Maintenant tout vient de cropCatalog.ts → source unique de vérité.
import { getCropById } from '@/data/cropCatalog'


// ============================================================
// COMPOSABLE USECROPS
// ============================================================

// Un composable est une fonction qui regroupe de la logique réutilisable.
// Convention Vue 3 : les composables commencent par "use".
//
// useCrops() gère TOUT ce qui concerne les cultures :
// planter, faire pousser (frames), récolter, détecter la maturité.
//
// Utilisé dans GameView.vue :
// const { crops, plant, harvest, getCrop, updateFrames, getCurrentFrame, isReady } = useCrops()
export function useCrops() {

  // ============================================================
  // ÉTAT RÉACTIF
  // ============================================================

  // crops = tableau réactif de toutes les cultures actives sur la map.
  // ref<Crop[]>([]) :
  //   ref()    = rend la valeur réactive → Vue surveille les changements
  //   <Crop[]> = TypeScript : ce ref contient un tableau de Crop
  //   ([])     = valeur initiale : tableau vide (aucune culture au départ)
  //
  // Quand on ajoute/modifie/supprime une culture dans crops.value,
  // Vue détecte le changement et re-rend CropField.vue automatiquement.
  const crops = ref<Crop[]>([])


  // ============================================================
  // PLANTER UNE GRAINE
  // ============================================================

  // Crée une nouvelle culture sur la parcelle (col, row).
  // Retourne true si la plantation a réussi.
  // Retourne false si une culture existe déjà sur cette case.
  //
  // Appelée dans GameView.vue → handleTileClick() :
  // const ok = useSeed(seed.id)  // consomme une graine
  // if (!ok) return
  // plant(tile.col, tile.row, seed)  // crée la culture
  function plant(col: number, row: number, seed: Seed): boolean {

    // .some() : retourne true si AU MOINS UNE culture occupe déjà cette case.
    // On vérifie col ET row car deux cultures peuvent avoir le même col ou row
    // sans être sur la même case.
    const exists = crops.value.some(crop => crop.col === col && crop.row === row)

    // Si une culture existe déjà → on refuse et retourne false
    // GameView.vue saura que la plantation a échoué
    if (exists) return false

    // On crée un nouvel objet Crop et on l'ajoute au tableau.
    // .push() ajoute un élément à la fin du tableau.
    // Vue détecte cette modification → CropField.vue se met à jour.
    crops.value.push({
      // Identifiant unique construit depuis la position.
      // Template literal (backticks) : `${col}-${row}` = "12-8" par exemple.
      // Garantit l'unicité car deux cultures ne peuvent pas être sur la même case.
      id: `${col}-${row}`,

      seedId      : seed.id,    // référence à la graine plantée (ex: 'corn')
      col,                      // col: col = raccourci ES6 (nom = valeur)
      row,
      plantedAt   : Date.now(), // timestamp actuel en millisecondes
                                // Date.now() = millisecondes depuis le 01/01/1970
                                // Utilisé dans updateFrames() pour calculer
                                // le temps écoulé depuis la plantation
      currentFrame: 0,          // commence à la frame 0 (début de pousse)
      harvested   : false,      // pas encore récoltée
    })

    // La plantation a réussi → GameView.vue peut confirmer l'action
    return true
  }


  // ============================================================
  // RÉCOLTER UNE CULTURE
  // ============================================================

  // Supprime la culture de la case (col, row) si elle est prête.
  // Retourne l'objet Crop récolté pour que GameView.vue puisse
  // ajouter les ressources à l'inventaire via addResource().
  // Retourne null si aucune culture ou si pas encore prête.
  function harvest(col: number, row: number): Crop | null {

    // .findIndex() : retourne l'INDEX du premier élément correspondant, ou -1.
    // On a besoin de l'index (pas juste la valeur) pour utiliser .splice() plus bas.
    const index = crops.value.findIndex(crop => crop.col === col && crop.row === row)

    // Si index = -1 : aucune culture sur cette case → on retourne null
    if (index === -1) return null

    const crop = crops.value[index]

    // Double vérification :
    // !crop    : sécurité TypeScript (index valide mais valeur undefined)
    // !isReady : la culture n'est pas encore mûre → on ne peut pas récolter
    if (!crop || !isReady(crop)) return null

    // .splice(index, 1) : supprime 1 élément à l'index donné.
    // Modifie le tableau en place → Vue détecte la modification
    // → CropField.vue se met à jour → la culture disparaît visuellement.
    crops.value.splice(index, 1)

    // On retourne la culture récoltée.
    // GameView.vue l'utilise : addResource(harvested.seedId) → +2 graines
    return crop
  }


  // ============================================================
  // RÉCUPÉRER UNE CULTURE
  // ============================================================

  // Retourne la culture à la position (col, row), ou undefined si vide.
  // Utilisé dans GameView.vue pour :
  // 1. Vérifier si une case est occupée avant de planter
  // 2. Vérifier si une culture est prête avant de récolter
  // 3. Passer la culture à Tiles.vue (prop :crop)
  function getCrop(col: number, row: number): Crop | undefined {
    // .find() : retourne le PREMIER élément qui correspond, ou undefined.
    // Différence avec .findIndex() : retourne l'objet, pas l'index.
    return crops.value.find(crop => crop.col === col && crop.row === row)
  }


  // ============================================================
  // METTRE À JOUR LES FRAMES
  // ============================================================

  // Appelée toutes les secondes par useGameTimer.ts.
  // Met à jour currentFrame de chaque culture en fonction
  // du temps écoulé depuis la plantation.
  // C'est ce mécanisme qui fait "pousser" visuellement les cultures.
  function updateFrames() {

    // .forEach() : parcourt chaque culture du tableau.
    crops.value.forEach(crop => {

      // getCropById() : cherche les infos statiques de cette culture
      // dans cropCatalog.ts (growthTime, growthFrames...)
      const cropInfo = getCropById(crop.seedId)

      // Sécurité : si la culture n'existe pas dans le catalogue → on passe.
      // "return" dans un forEach = continue (passe à l'élément suivant)
      if (!cropInfo) return

      // Temps écoulé depuis la plantation en SECONDES.
      // Date.now() = timestamp actuel en millisecondes
      // - crop.plantedAt = timestamp de plantation en millisecondes
      // / 1000 = conversion en secondes
      const elapsed = (Date.now() - crop.plantedAt) / 1000

      // Progression de 0 à 1 (0 = vient d'être planté, 1 = prêt).
      // Math.min(..., 1) : on ne dépasse jamais 1 (100%)
      const progress = Math.min(elapsed / cropInfo.growthTime, 1)

      // Nombre total de frames de croissance (toujours 4 dans ce projet)
      const frameCount = cropInfo.growthFrames.length

      if (elapsed >= cropInfo.growthTime) {

        // La culture est prête !
        // On met currentFrame à frameCount (valeur AU-DELÀ du max normal).
        // Les frames normales vont de 0 à frameCount-1.
        // frameCount (sans -1) est une VALEUR SPÉCIALE qui signifie "prêt".
        //
        // POURQUOI cette astuce ?
        // currentFrame est dans crops (ref réactif) → quand il passe à frameCount,
        // Vue détecte le changement → isReady() retourne true →
        // Crop.vue affiche le harvestSprite AUTOMATIQUEMENT.
        crop.currentFrame = frameCount
        return // passe à la culture suivante

      }

      // La culture pousse encore.
      // Math.floor(progress * frameCount) : frame proportionnelle au temps
      // Exemple : progress=0.5, frameCount=4 → frame 2
      // Math.min(..., frameCount - 1) : ne dépasse pas le dernier index valide
      crop.currentFrame = Math.min(
        Math.floor(progress * frameCount),
        frameCount - 1,
      )
    })
  }


  // ============================================================
  // VÉRIFIER SI UNE CULTURE EST PRÊTE
  // ============================================================

  // Retourne true si la culture peut être récoltée.
  //
  // CHOIX IMPORTANT : on se base sur currentFrame (réactif) plutôt que Date.now().
  // currentFrame est dans crops (ref réactif) → Vue peut détecter quand il change
  // → les composants se mettent à jour automatiquement.
  // Si on utilisait Date.now() directement, Vue ne saurait pas quand re-rendre.
  function isReady(crop: Crop): boolean {
    const cropInfo = getCropById(crop.seedId)

    // Si la culture n'est pas trouvée → on considère qu'elle n'est pas prête
    if (!cropInfo) return false

    // currentFrame >= frameCount = valeur spéciale "prêt" mise par updateFrames().
    // On utilise >= (pas ===) par sécurité au cas où currentFrame dépasserait
    // frameCount (ne devrait pas arriver mais prudence).
    return crop.currentFrame >= cropInfo.growthFrames.length
  }


  // ============================================================
  // OBTENIR LA FRAME ACTUELLE POUR L'AFFICHAGE
  // ============================================================

  // Retourne l'index de frame valide à passer à Crop.vue pour l'affichage.
  // On limite à growthFrames.length - 1 car les frames valides vont de
  // 0 à length-1. La valeur "length" est le signal "prêt" mais n'est pas
  // un index valide dans le tableau growthFrames.
  function getCurrentFrame(crop: Crop): number {
    const cropInfo = getCropById(crop.seedId)

    // Si la culture n'est pas trouvée → on retourne 0 (première frame)
    if (!cropInfo) return 0

    // Math.min() : si currentFrame vaut frameCount (signal "prêt"),
    // on retourne frameCount-1 → Crop.vue affiche la dernière frame
    // jusqu'à ce que isReady() soit vrai et bascule sur harvestSprite.
    return Math.min(crop.currentFrame, cropInfo.growthFrames.length - 1)
  }


  // ============================================================
  // EXPOSITION
  // ============================================================

  // On retourne UNIQUEMENT ce dont GameView.vue a besoin.
  // GameView.vue destructure ce retour :
  // const { crops, plant, harvest, ... } = useCrops()
  return {
    crops,           // tableau réactif des cultures → CropField.vue, Tiles.vue
    plant,           // planter une graine sur une case
    harvest,         // récolter une culture prête
    getCrop,         // vérifier l'état d'une case
    updateFrames,    // appelé par useGameTimer toutes les secondes
    getCurrentFrame, // frame à afficher dans Crop.vue
    isReady,         // vérifier si une culture est récoltable
  }
}