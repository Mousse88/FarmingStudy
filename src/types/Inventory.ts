// Définit la structure d'un slot d'inventaire, 
// d'une ressource récoltée et de la configuration du modal. 
// TypeScript l'utilise pour vérifier que les données passées 
// entre composants sont correctes.

// ============================================================
// CE FICHIER CONTIENT 3 INTERFACES LIÉES À L'INVENTAIRE ET À L'UI
// ============================================================
// Importables depuis d'autres fichiers :
// import type { InventorySlot, HarvestedResource, ModalConfig } from '@/types/Inventory'


// ============================================================
// INTERFACE INVENTORYSLOT
// ============================================================

// Représente UN EMPLACEMENT dans la barre d'inventaire du joueur.
// Données DYNAMIQUES : quantity change pendant le jeu.
//
// Utilisée dans :
// - useInventory.ts   : createSlots() crée 5 slots, useSeed() et
//                       addResource() modifient les quantités
// - useLocalStorage.ts: saveInventory/loadInventory persistent les slots
// - InventoryBar.vue  : reçoit le tableau de slots, crée un
//                       InventorySlotComponent par slot via v-for
// - InventorySlot.vue : reçoit un slot en prop, affiche icône/nom/quantité
// - GameView.vue      : passe slots et selectedSlot aux composants
export interface InventorySlot {

  // Identifiant unique du slot.
  // Construit dans createSlots() : `slot-${seed.id}`
  // Exemple : 'slot-corn', 'slot-tomato', 'slot-carrot'
  // Utilisé comme :key dans InventoryBar.vue (v-for).
  // Utilisé dans selectSlot() pour comparer :
  // selectedSlot.value?.id === slot.id
  id: string

  // Type de contenu du slot.
  // 'seed'     = contient une graine (maïs, tomate, etc.)
  // 'resource' = contient une ressource récoltée (non utilisé actuellement)
  //
  // Union littérale TypeScript : seules ces deux valeurs sont acceptées.
  // Utilisé dans useInventory.ts :
  // useSeed() → s.type === 'seed'
  // getSelectedSeed() → selectedSlot.value.type !== 'seed'
  type: 'seed' | 'resource'

  // Identifiant de l'élément contenu dans ce slot.
  // Pour type='seed' → correspond à l'id d'un objet dans seeds.ts
  // Exemple : 'corn', 'tomato', 'carrot', 'salad', 'pepper'
  //
  // Utilisé dans :
  // - useInventory.ts   : getSelectedSeed() → seeds.find(s => s.id === itemId)
  // - InventorySlot.vue : getSeed() → seeds.find(s => s.id === slot.itemId)
  itemId: string        // référence à une Seed ou HarvestedResource

  // Nombre d'éléments disponibles dans ce slot.
  // Valeur initiale : 10 (définie dans createSlots()).
  // Diminue de 1 à la plantation (useSeed() → quantity--).
  // Augmente de 2 à la récolte (addResource() → quantity += 2).
  // Affiché dans InventorySlot.vue : {{ slot.quantity }}
  quantity: number

  // Chemin vers l'image de l'icône.
  // NON UTILISÉ dans la version actuelle : l'icône est extraite
  // directement depuis planting.png via spriteX/spriteY dans seeds.ts.
  // Conservé pour cohérence et extension future éventuelle.
  image: string

  // Nom affiché sous l'icône dans la barre d'inventaire.
  // Défini dans createSlots() : label: seed.name
  // Exemple : 'Maïs', 'Tomate', 'Carotte', 'Salade', 'Poivron rouge'
  // Affiché dans InventorySlot.vue : {{ slot.label }}
  label: string
}


// ============================================================
// INTERFACE HARVESTEDRESOURCE
// ============================================================

// Représente UNE RESSOURCE RÉCOLTÉE par le joueur.
// Comptabilise les ressources accumulées au fil des récoltes.
//
// Utilisée dans :
// - useInventory.ts   : harvestedResources ref<HarvestedResource[]>([])
// - useLocalStorage.ts: saveResources/loadResources persistent les ressources
// - GameHud.vue       : reçoit resources → crée un ResourceCounter par ressource
// - ResourceCounter.vue: affiche resource.name et resource.quantity
export interface HarvestedResource {

  // Identifiant unique de la ressource.
  // Correspond au seedId de la culture récoltée.
  // Exemple : 'corn', 'tomato', 'carrot'
  // Utilisé comme :key dans GameHud.vue (v-for).
  id: string

  // Nom affiché dans le HUD.
  // Exemple : 'Maïs', 'Tomate', 'Carotte'
  // Affiché dans ResourceCounter.vue : {{ resource.name }}
  name: string

  // Nombre total de cette ressource récoltée.
  // Augmente de 2 à chaque récolte (addResource() → quantity += 2).
  // Affiché dans ResourceCounter.vue : x{{ resource.quantity }}
  // Exemple affiché : "Maïs x4"
  quantity: number
}


// ============================================================
// INTERFACE MODALCONFIG
// ============================================================

// Représente la configuration du MODAL (fenêtre popup) du menu.
// Contrôle l'affichage et le contenu de GameMenu.vue.
//
// Utilisée dans :
// - GameView.vue  : const modal = ref<ModalConfig>({...})
//                   openMenu() → modal.value.visible = true
//                   closeMenu() → modal.value.visible = false
// - GameMenu.vue  : reçoit modal en prop
//                   v-if="modal.visible" → affiche/cache le modal
//                   {{ modal.title }} et {{ modal.message }} → contenu
export interface ModalConfig {

  // Contrôle si le modal est visible ou non.
  // true  = modal visible → GameMenu.vue s'affiche avec animation
  // false = modal caché  → GameMenu.vue est absent du DOM
  visible: boolean

  // Titre affiché en haut du modal, en doré et gras.
  // Défini dans GameView.vue : title: 'Menu'
  // Affiché dans GameMenu.vue : {{ modal.title }}
  title: string

  // Message explicatif affiché sous le titre, en gris clair.
  // Défini dans GameView.vue : message: 'Que voulez-vous faire ?'
  // Affiché dans GameMenu.vue : {{ modal.message }}
  // Prévu pour pouvoir changer le message selon le contexte
  // sans modifier le composant GameMenu.vue.
  message: string
}