// Définit la structure d'une graine : son identifiant, son nom, 
// sa position dans le spritesheet et son temps de croissance. 
// TypeScript l'utilise pour vérifier les données dans l'inventaire.

// ============================================================
// INTERFACE SEED
// ============================================================

// Définit la structure TypeScript d'UNE GRAINE disponible dans le jeu.
// Représente les données STATIQUES d'une graine → ne change jamais.
//
// NOUVEAUTÉ vs ancienne version :
// Avant : seeds.ts définissait les données en dur et cette interface
//         était la seule source de vérité pour les graines.
// Maintenant : les données viennent de cropCatalog.ts →
//              seeds.ts les DÉRIVE via .map().
//              Cette interface est conservée pour la compatibilité
//              avec les composants qui utilisent des objets Seed
//              (InventorySlot.vue, SeedSelector.vue, etc.)
//
// Utilisée dans :
// - seeds.ts            : type du tableau exporté seeds: Seed[]
// - useInventory.ts     : getSelectedSeed() retourne Seed | null
// - useCrops.ts         : plant() reçoit un Seed en paramètre
// - InventorySlot.vue   : getSeed() retourne un Seed pour l'icône
// - SeedSelector.vue    : getSelectedSeed() retourne un Seed
// - SelectedItemPreview : affiche seed.name et seed.spriteX/spriteY
//
// "export interface" : importable depuis d'autres fichiers :
// import type { Seed } from '@/types/Seed'
export interface Seed {

  // Identifiant unique de la graine.
  // Correspond à l'id dans cropCatalog.ts → lien entre les deux.
  // Exemple : 'corn', 'tomato', 'carrot', 'salad', 'pepper'
  // Utilisé comme clé de recherche partout dans le code :
  // seeds.find(s => s.id === crop.seedId)
  id: string

  // Nom affiché dans l'interface utilisateur.
  // Exemple : 'Maïs', 'Tomate', 'Carotte', 'Salade', 'Poivron rouge'
  // Utilisé dans :
  // - useInventory.ts   : createSlots() → label: seed.name
  // - SeedSelector.vue  : {{ getSelectedSeed()?.name }}
  // - SelectedItemPreview.vue : {{ seed.name }}
  name: string

  // Position X en pixels de l'icône dans planting.png.
  // Toujours 96 (colonne 6 = X=96) pour toutes les graines.
  // C'est la colonne du PRODUIT FINI dans le spritesheet.
  // Dérivé depuis crop.seedSprite.x dans seeds.ts.
  //
  // Utilisé dans InventorySlot.vue :
  // backgroundPosition: `${-seed.spriteX * scale}px ...`
  spriteX: number       // position X de l'icône (produit fini) dans planting.png

  // Position Y en pixels de l'icône dans planting.png.
  // Différente pour chaque graine (ligne dans le spritesheet).
  // Dérivée depuis crop.seedSprite.y dans seeds.ts.
  // Exemples :
  // maïs         → y=128  (ligne 8  : 8  × 16px)
  // tomate       → y=32   (ligne 2  : 2  × 16px)
  // carotte      → y=64   (ligne 4  : 4  × 16px)
  // salade       → y=224  (ligne 14 : 14 × 16px)
  // poivron rouge→ y=320  (ligne 20 : 20 × 16px)
  spriteY: number       // position Y dans planting.png

  // Temps de croissance en secondes.
  // Dérivé depuis crop.growthTime dans seeds.ts.
  // Utilisé dans useCrops.ts → updateFrames() :
  // elapsed = (Date.now() - crop.plantedAt) / 1000
  // progress = elapsed / seed.growthTime
  growthTime: number    // temps de croissance en secondes

  // Nombre d'étapes visuelles de croissance.
  // Dérivé depuis crop.growthFrames.length dans seeds.ts.
  // Toujours 4 dans ce projet (4 frames dans growthFrames).
  // Utilisé dans useCrops.ts pour calculer la frame actuelle
  // et détecter la maturité (currentFrame >= frames).
  frames: number        // nombre d'étapes visuelles (4)

  // Identifiant de la ressource produite lors de la récolte.
  // Dérivé depuis crop.yield dans seeds.ts.
  // Exemple : 'corn_harvested', 'tomato_harvested'
  // Non utilisé directement dans la version actuelle car
  // addResource() utilise seedId pour retrouver le slot.
  // Conservé pour une extension future.
  yield: string         // id de la ressource produite
}