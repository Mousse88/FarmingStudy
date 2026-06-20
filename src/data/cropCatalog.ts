// C'est la source unique de vérité pour toutes les cultures du jeu. 
// Il contient pour chaque culture : son nom, son temps de pousse, 
// sa hauteur en pixels, les positions de ses frames dans le spritesheet et 
// l'icône à afficher dans l'inventaire. seeds.ts en dérive sa liste de graines.

// ============================================================
// CROPATALOG.TS — SOURCE UNIQUE DE VÉRITÉ
// ============================================================

// Ce fichier est LA GRANDE NOUVEAUTÉ du projet par rapport à l'ancienne
// version qui avait seeds.ts ET crops.ts avec des données dupliquées
// (id, name, growthTime répétés dans les deux fichiers).
//
// Maintenant TOUT est centralisé ici dans cropCatalog.
// seeds.ts et crops.ts en DÉRIVENT via .map() → plus aucun doublon.
//
// Ce fichier est utilisé par :
// - seeds.ts        : génère le tableau seeds depuis cropCatalog
// - crops.ts        : génère cropsData depuis cropCatalog
// - useCrops.ts     : getCropById() pour growthTime et growthFrames
// - Crop.vue        : getCropById() pour les frames et harvestSprite


// ============================================================
// INTERFACE CROPSPRITE
// ============================================================

// Structure d'une position {x, y} dans le spritesheet planting.png.
// Utilisée pour seedSprite, harvestSprite et chaque frame de growthFrames.
// Exportée car utilisée dans Animation.ts pour SpriteFrame également.
export interface CropSprite {
  x: number  // position X en pixels dans planting.png
  y: number  // position Y en pixels dans planting.png
}


// ============================================================
// INTERFACE CROPCATALOGITEM
// ============================================================

// Structure complète d'une culture dans le catalogue.
// Contient TOUTES les données nécessaires : statiques ET visuelles.
// Remplace à la fois Seed (types/Seed.ts) et CropData (data/crops.ts).
export interface CropCatalogItem {

  // Identifiant unique de la culture.
  // Clé de référence dans tout le code.
  // Exemple : 'corn', 'tomato', 'carrot'
  id: string

  // Nom affiché dans l'interface (navbar, préview...).
  name: string

  // Temps de croissance en secondes avant que la culture soit récoltable.
  // Source unique : plus de doublon entre seeds.ts et crops.ts.
  growthTime: number

  // Identifiant de la ressource produite lors de la récolte.
  // Exemple : 'corn_harvested', 'tomato_harvested'
  yield: string

  // Hauteur du sprite en pixels dans planting.png.
  // Valeur RESTREINTE : uniquement 16 ou 32 (TypeScript union littérale).
  // 16px = cultures normales (tomate, carotte, salade)
  // 32px = cultures hautes (maïs, poivron → 2 tiles de haut)
  tileHeight: 16 | 32

  // Position de l'icône de la graine dans planting.png.
  // Utilisée dans InventorySlot.vue pour afficher l'icône dans la navbar.
  // Correspond à la colonne 6 (X=96) du spritesheet = produit fini.
  seedSprite: CropSprite

  // Position du sprite affiché quand la culture est prête à récolter.
  // Affiché par Crop.vue quand isReady = true.
  // Souvent identique à seedSprite mais peut différer (ex: maïs).
  harvestSprite: CropSprite

  // Tableau des 4 frames de croissance dans planting.png.
  // Généré par la fonction growthFrames(y) ci-dessous.
  // frame[0] = début de pousse, frame[3] = presque mûre.
  growthFrames: CropSprite[]
}


// ============================================================
// FONCTION UTILITAIRE : GÉNÉRER LES FRAMES DE CROISSANCE
// ============================================================

// Génère le tableau de 4 frames pour une culture donnée.
// Toutes les cultures partagent les mêmes colonnes X dans planting.png :
// col 2 (X=32) → col 3 (X=48) → col 4 (X=64) → col 5 (X=80)
// Seule la ligne Y diffère selon la culture.
//
// AVANTAGE : évite de répéter les 4 objets {x, y} pour chaque culture.
// Au lieu d'écrire :
//   frames: [{x:32,y:112},{x:48,y:112},{x:64,y:112},{x:80,y:112}]
// On écrit simplement :
//   growthFrames: growthFrames(112)
//
// Paramètre :
// - y : position Y (ligne) dans planting.png pour cette culture
function growthFrames(y: number): CropSprite[] {
  return [
    { x: 32, y }, // frame 1 : col 2 → début de pousse
    { x: 48, y }, // frame 2 : col 3 → pousse intermédiaire
    { x: 64, y }, // frame 3 : col 4 → presque mûre
    { x: 80, y }, // frame 4 : col 5 → mûre (avant récolte)
    // Note : col 6 (X=96) = harvestSprite → défini séparément
  ]
}


// ============================================================
// CATALOGUE DES CULTURES
// ============================================================

// Tableau statique de toutes les cultures disponibles dans le jeu.
// C'est la SOURCE UNIQUE DE VÉRITÉ : toute donnée sur une culture
// vient d'ici, nulle part ailleurs.
export const cropCatalog: CropCatalogItem[] = [

  // ----------------------------------------------------------
  // MAÏS
  // ----------------------------------------------------------
  {
    id        : 'corn',
    name      : 'Maïs',
    growthTime: 30,           // 30 secondes pour pousser
    yield     : 'corn_harvested',
    tileHeight: 32,           // 2 tiles de haut → sprite 16×32px

    // Icône inventaire : colonne 6 (X=96), ligne Y=128
    // Y=128 = partie BASSE du sprite 32px (là où se trouve l'épi)
    seedSprite   : { x: 96, y: 128 },
    harvestSprite: { x: 96, y: 128 },

    // 4 frames de croissance sur la ligne Y=112 (partie HAUTE du sprite 32px)
    growthFrames: growthFrames(112),
  },

  // ----------------------------------------------------------
  // TOMATE
  // ----------------------------------------------------------
  {
    id        : 'tomato',
    name      : 'Tomate',
    growthTime: 60,           // 60 secondes = culture la plus longue après le poivron
    yield     : 'tomato_harvested',
    tileHeight: 16,           // 1 tile de haut → sprite 16×16px

    // Ligne Y=32 dans planting.png (ligne 2 : 2 × 16px)
    seedSprite   : { x: 96, y: 32 },
    harvestSprite: { x: 96, y: 32 },
    growthFrames : growthFrames(32),
  },

  // ----------------------------------------------------------
  // CAROTTE
  // ----------------------------------------------------------
  {
    id        : 'carrot',
    name      : 'Carotte',
    growthTime: 45,           // durée intermédiaire
    yield     : 'carrot_harvested',
    tileHeight: 16,

    // Ligne Y=64 dans planting.png (ligne 4 : 4 × 16px)
    seedSprite   : { x: 96, y: 64 },
    harvestSprite: { x: 96, y: 64 },
    growthFrames : growthFrames(64),
  },

  // ----------------------------------------------------------
  // SALADE
  // ----------------------------------------------------------
  {
    id        : 'salad',
    name      : 'Salade',
    growthTime: 20,           // la plus rapide à pousser
    yield     : 'salad_harvested',
    tileHeight: 16,

    // Ligne Y=224 dans planting.png (ligne 14 : 14 × 16px)
    // Plus bas dans le spritesheet car planting.png contient
    // de nombreuses cultures dans l'ordre
    seedSprite   : { x: 96, y: 224 },
    harvestSprite: { x: 96, y: 224 },
    growthFrames : growthFrames(224),
  },

  // ----------------------------------------------------------
  // POIVRON ROUGE
  // ----------------------------------------------------------
  {
    id        : 'pepper',
    name      : 'Poivron rouge',
    growthTime: 90,           // la plus longue à pousser
    yield     : 'pepper_harvested',
    tileHeight: 32,           // 2 tiles de haut comme le maïs

    // Ligne Y=320 dans planting.png (ligne 20 : 20 × 16px)
    seedSprite   : { x: 96, y: 320 },
    harvestSprite: { x: 96, y: 320 },

    // growthFrames à Y=304 (partie HAUTE du sprite 32px)
    // harvestSprite à Y=320 (partie BASSE du sprite 32px)
    growthFrames : growthFrames(304),
  },
]


// ============================================================
// FONCTION UTILITAIRE : TROUVER UNE CULTURE PAR ID
// ============================================================

// Retourne le CropCatalogItem correspondant à un id donné, ou undefined.
// Exportée et utilisée par :
// - useCrops.ts : getCropById(crop.seedId) pour growthTime et growthFrames
// - Crop.vue    : getCropById(props.crop.seedId) pour le rendu visuel
//
// Remplace les anciennes recherches :
// seeds.find(s => s.id === ...) dans useCrops.ts
// cropsData.find(c => c.id === ...) dans Crop.vue
export function getCropById(id: string) {
  return cropCatalog.find(crop => crop.id === id)
}