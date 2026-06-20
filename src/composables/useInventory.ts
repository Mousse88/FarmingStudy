// Gère tout ce qui concerne les graines du joueur : quel slot est sélectionné, 
// combien de graines il reste, enlever une graine quand on plante (-1) 
// et en ajouter quand on récolte (+2). Il gère aussi la remise à 
// zéro complète de l'inventaire.

// ============================================================
// IMPORTS
// ============================================================

// ref() : crée des variables réactives.
// Quand slots, selectedSlot ou harvestedResources changent,
// tous les composants qui les utilisent se mettent à jour automatiquement.
import { ref } from 'vue'

// Types pour la vérification TypeScript uniquement.
// InventorySlot    : structure d'un slot (id, type, itemId, quantity, image, label)
// HarvestedResource: structure d'une ressource récoltée (id, name, quantity)
import type { InventorySlot, HarvestedResource } from '@/types/Inventory'

// seeds : tableau des 5 graines disponibles (généré depuis cropCatalog.ts).
// Utilisé dans createSlots() pour créer les slots initiaux
// et dans getSelectedSeed() pour retrouver la graine correspondante.
import { seeds } from '@/data/seeds'


// ============================================================
// FONCTION UTILITAIRE : CRÉER LES SLOTS INITIAUX
// ============================================================

// Cette fonction est définie EN DEHORS du composable useInventory().
// POURQUOI ? Car elle est appelée à DEUX endroits différents :
// 1. À l'initialisation → ref<InventorySlot[]>(createSlots())
// 2. Dans resetInventory() → recrée les 5 slots pour remettre à zéro
//
// Si elle était définie à l'intérieur de useInventory(), elle serait
// recréée à chaque appel du composable → moins efficace.
//
// .map() : transforme CHAQUE graine du tableau seeds en un objet InventorySlot.
// Retourne un nouveau tableau de 5 InventorySlot (un par graine).
function createSlots(): InventorySlot[] {
  return seeds.map(seed => ({

    // Identifiant unique du slot.
    // Template literal : `slot-${seed.id}` = "slot-corn", "slot-tomato"...
    id: `slot-${seed.id}`,

    // Type du contenu du slot.
    // 'seed' = contient une graine (seul type utilisé actuellement).
    type: 'seed',

    // Référence à la graine contenue dans ce slot.
    // Exemple : 'corn', 'tomato', 'carrot'...
    // Utilisé par InventorySlot.vue pour trouver le sprite à afficher.
    itemId: seed.id,

    // Quantité initiale : 10 graines de chaque type au départ.
    quantity: 10,

    // Non utilisé actuellement (l'icône est extraite directement
    // depuis planting.png dans InventorySlot.vue).
    image: '',

    // Nom affiché sous l'icône dans la navbar.
    // Exemple : 'Maïs', 'Tomate', 'Carotte'...
    label: seed.name,
  }))
}


// ============================================================
// COMPOSABLE USEINVENTORY
// ============================================================

// Gère tout ce qui concerne l'inventaire du joueur :
// - Les 5 slots de graines (quantités, sélection)
// - La consommation d'une graine à la plantation (-1)
// - L'ajout de graines après récolte (+2)
// - La réinitialisation complète de l'inventaire
//
// Utilisé dans GameView.vue :
// const { slots, selectedSlot, ..., resetInventory } = useInventory()
export function useInventory() {

  // ============================================================
  // ÉTAT RÉACTIF
  // ============================================================

  // slots : tableau réactif des 5 slots de graines.
  // ref<InventorySlot[]>(createSlots()) :
  //   ref()                = rend la valeur réactive
  //   <InventorySlot[]>    = TypeScript : tableau d'InventorySlot
  //   (createSlots())      = valeur initiale : 5 slots de 10 graines chacun
  // Quand slots change → InventoryBar.vue se met à jour.
  const slots = ref<InventorySlot[]>(createSlots())

  // selectedSlot : le slot actuellement sélectionné par le joueur, ou null.
  // null = aucun slot sélectionné au départ.
  // Quand il change → InventoryBar.vue met à jour la bordure dorée.
  const selectedSlot = ref<InventorySlot | null>(null)

  // harvestedResources : tableau des ressources récoltées.
  // Non affiché actuellement mais sauvegardé dans le LocalStorage.
  // [] = vide au départ.
  const harvestedResources = ref<HarvestedResource[]>([])


  // ============================================================
  // SÉLECTIONNER UN SLOT
  // ============================================================

  // Appelée depuis GameView.vue quand le joueur clique sur un slot.
  // Fonctionne comme un TOGGLE : cliquer deux fois sur le même slot
  // le désélectionne (comportement similaire à Minecraft).
  function selectSlot(slot: InventorySlot) {

    // Opérateur ternaire :
    // selectedSlot.value?.id === slot.id :
    //   ?. = optionnel chaining → si selectedSlot est null, retourne undefined
    //   Si le slot cliqué EST déjà sélectionné → on retourne null (désélectionne)
    //   Sinon → on sélectionne le nouveau slot
    selectedSlot.value = selectedSlot.value?.id === slot.id ? null : slot
  }


  // ============================================================
  // CONSOMMER UNE GRAINE (lors d'une plantation)
  // ============================================================

  // Diminue de 1 la quantité de la graine seedId dans l'inventaire.
  // Retourne true si la consommation a réussi.
  // Retourne false si le slot n'existe pas ou si quantité = 0.
  //
  // Appelée dans GameView.vue → handleTileClick() avant plant() :
  // const ok = useSeed(seed.id)
  // if (!ok) return  // plus de graines → on ne plante pas
  // plant(tile.col, tile.row, seed)
  function useSeed(seedId: string): boolean {

    // On cherche le slot correspondant à cette graine.
    // Double condition :
    // s.itemId === seedId : le slot contient la bonne graine
    // s.type === 'seed'   : c'est bien un slot de graine
    const slot = slots.value.find(s => s.itemId === seedId && s.type === 'seed')

    // Si le slot n'existe pas OU si la quantité est 0 ou moins → refus.
    if (!slot || slot.quantity <= 0) return false

    // On décrémente la quantité.
    // slot.quantity-- = raccourci pour slot.quantity = slot.quantity - 1
    // Vue détecte cette modification → InventorySlot.vue met à jour le compteur.
    slot.quantity--

    return true
  }


  // ============================================================
  // AJOUTER DES RESSOURCES (après récolte)
  // ============================================================

  // Ajoute 2 graines au slot correspondant après une récolte.
  // +2 au lieu de +1 pour "récompenser" le joueur de sa patience.
  //
  // Appelée dans GameView.vue → handleTileClick() après harvest() :
  // const harvested = harvest(tile.col, tile.row)
  // if (harvested) addResource(harvested.seedId)
  function addResource(seedId: string) {
    const slot = slots.value.find(s => s.itemId === seedId && s.type === 'seed')

    // Si le slot existe → on ajoute 2 graines.
    // slot.quantity += 2 = raccourci pour slot.quantity = slot.quantity + 2
    // Vue détecte la modification → le compteur augmente visuellement.
    if (slot) slot.quantity += 2
  }


  // ============================================================
  // OBTENIR LA GRAINE SÉLECTIONNÉE
  // ============================================================

  // Retourne l'objet Seed correspondant au slot sélectionné, ou null.
  // Utilisé dans GameView.vue → handleTileClick() pour savoir quelle graine planter.
  function getSelectedSeed() {

    // Deux conditions pour retourner null :
    // 1. !selectedSlot.value : aucun slot sélectionné
    // 2. selectedSlot.value.type !== 'seed' : le slot n'est pas une graine
    if (!selectedSlot.value || selectedSlot.value.type !== 'seed') return null

    // On cherche la graine dont l'id correspond à l'itemId du slot.
    // Le ! (non-null assertion) dit à TypeScript que selectedSlot.value
    // n'est pas null ici (on vient de le vérifier juste au-dessus).
    // ?? null : si .find() retourne undefined → on retourne null.
    return seeds.find(s => s.id === selectedSlot.value!.itemId) ?? null
  }


  // ============================================================
  // RÉINITIALISER L'INVENTAIRE
  // ============================================================

  // Remet l'inventaire à son état initial.
  // Appelée depuis GameView.vue → resetGame() quand le joueur confirme
  // la réinitialisation dans GameMenu.vue.
  function resetInventory() {

    // Recrée les 5 slots avec 10 graines chacun.
    // On réassigne slots.value entièrement → Vue détecte le changement
    // → InventoryBar.vue se met à jour avec les nouvelles quantités.
    slots.value = createSlots()

    // Désélectionne le slot actuel.
    // Sans ça, selectedSlot pourrait pointer vers un ancien objet
    // qui n'existe plus dans le nouveau tableau slots.
    selectedSlot.value = null

    // Vide les ressources récoltées.
    harvestedResources.value = []
  }


  // ============================================================
  // EXPOSITION
  // ============================================================

  // On retourne tout ce dont GameView.vue a besoin.
  // GameView.vue destructure ce retour :
  // const { slots, selectedSlot, ..., resetInventory } = useInventory()
  return {
    slots,              // tableau des slots → InventoryBar.vue
    selectedSlot,       // slot sélectionné → InventoryBar.vue + GameView.vue
    harvestedResources, // ressources récoltées → sauvegarde LocalStorage
    selectSlot,         // sélectionner/désélectionner un slot
    useSeed,            // consommer une graine avant de planter (-1)
    addResource,        // ajouter des graines après récolte (+2)
    getSelectedSeed,    // obtenir la graine à planter
    resetInventory,     // remettre l'inventaire à zéro
  }
}