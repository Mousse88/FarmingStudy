// Génère automatiquement la liste des graines depuis 
// cropCatalog.ts via un simple .map(). Utilisé par la barre 
// d'inventaire pour afficher les icônes et les noms. 
// Il n'y a aucune donnée écrite en dur ici — tout vient du catalogue.

// ============================================================
// IMPORTS
// ============================================================

// Type Seed pour que TypeScript vérifie que chaque objet généré
// possède bien tous les champs requis avec les bons types.
import type { Seed } from '@/types/Seed'

// cropCatalog : source unique de vérité pour toutes les cultures.
// seeds.ts ne définit plus ses propres données →
// il les DÉRIVE depuis cropCatalog via .map().
import { cropCatalog } from '@/data/cropCatalog'


// ============================================================
// DONNÉES DES GRAINES
// ============================================================

// GRANDE DIFFÉRENCE vs l'ancienne version :
// Avant : seeds.ts définissait les 5 graines EN DUR avec toutes
// leurs données (id, name, spriteX, spriteY, growthTime, frames, yield).
// → doublon avec crops.ts qui avait aussi id, name, growthTime.
//
// Maintenant : seeds.ts GÉNÈRE automatiquement le tableau seeds
// depuis cropCatalog via .map() → plus aucune donnée en double.
//
// AVANTAGE : si on ajoute une nouvelle culture dans cropCatalog,
// le tableau seeds se met à jour automatiquement → rien à modifier ici.
//
// seeds : Seed[] : TypeScript vérifie que chaque objet respecte
// l'interface Seed (id, name, spriteX, spriteY, growthTime, frames, yield).
export const seeds: Seed[] = cropCatalog.map(crop => ({

  // Identifiant unique de la graine → même valeur que crop.id
  id: crop.id,

  // Nom affiché dans l'interface → même valeur que crop.name
  name: crop.name,

  // Position X de l'icône dans planting.png.
  // Extrait depuis crop.seedSprite.x (toujours 96 = colonne 6)
  spriteX: crop.seedSprite.x,

  // Position Y de l'icône dans planting.png.
  // Extrait depuis crop.seedSprite.y (varie selon la culture)
  // Exemple : maïs → y=128, tomate → y=32, carotte → y=64
  spriteY: crop.seedSprite.y,

  // Temps de croissance en secondes.
  // Extrait directement depuis cropCatalog → source unique.
  // Plus de risque d'incohérence entre seeds.ts et crops.ts.
  growthTime: crop.growthTime,

  // Nombre de frames de croissance.
  // DIFFÉRENCE vs ancienne version qui écrivait "frames: 4" en dur.
  // Maintenant on lit la vraie longueur du tableau growthFrames →
  // si on ajoute des frames dans cropCatalog, seeds.ts se met à jour.
  frames: crop.growthFrames.length,

  // Identifiant de la ressource produite à la récolte.
  // Exemple : 'corn_harvested', 'tomato_harvested'
  yield: crop.yield,
}))