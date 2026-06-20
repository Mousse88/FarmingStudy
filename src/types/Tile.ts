// Définit la structure d'une case de la map : 
// sa position en colonnes et lignes, 
// son GID Tiled et si elle est cultivable. 
// TypeScript l'utilise pour vérifier les données échangées 
// entre useMap, Tiles.vue et GameView.vue.

// ============================================================
// INTERFACE TILEDATA
// ============================================================

// Définit la structure TypeScript d'UNE TILE de la map Tiled.
// Représente les données d'une case sur la map, notamment
// si elle est cultivable ou non.
//
// CONTEXTE :
// La map Tiled contient un layer 'cropArea' qui définit où le joueur
// peut planter des graines. useMap.ts lit ce layer, construit des
// objets TileData et retourne uniquement les tiles cultivables.
//
// Utilisée dans :
// - useMap.ts     : cultivableTiles retourne TileData[]
//                   construit depuis le layer cropArea du JSON Tiled.
//                   isCultivable() et getTile() cherchent dans ce tableau.
// - Tiles.vue     : reçoit un TileData en prop (:tile="tile").
//                   Utilise tile.col, tile.row et tile.isCultivable pour
//                   positionner l'overlay et appliquer la classe CSS.
//                   Émet l'objet TileData complet via @click.
// - GameView.vue  : reçoit le TileData dans handleTileClick(tile: TileData).
//                   Utilise tile.col et tile.row pour appeler getCrop(),
//                   isCultivable(), plant() et harvest().
//
// "export interface" : importable depuis d'autres fichiers :
// import type { TileData } from '@/types/Tile'
export interface TileData {

  // GID (Global ID) de la tile dans Tiled.
  // Numéro unique attribué par Tiled à chaque tile à travers
  // TOUS les tilesets de la map.
  //
  // Dans le layer cropArea de notre map :
  // GID 0    = case vide (pas de tile dans ce layer)
  // GID 1030 = tile de terre cultivable (parcelle où planter)
  //
  // GID 1030 est défini dans MAP_CONFIG.cultivableGIDs = [1030].
  // useMap.ts vérifie : MAP_CONFIG.cultivableGIDs.includes(gid)
  // → true si GID = 1030 → isCultivable = true
  gid: number

  // Position HORIZONTALE de la tile sur la map (numéro de colonne).
  // col 0 = première colonne à gauche.
  // col 49 = dernière colonne (map de 50 tiles de large).
  //
  // Calculé dans useMap.ts :
  // col = index % MAP_CONFIG.mapWidth
  // Exemple : index=52, mapWidth=50 → col = 2
  //
  // Utilisé dans :
  // - Tiles.vue    : left = tile.col × 16 × scale + 'px'
  // - GameView.vue : getCrop(tile.col, tile.row)
  //                  plant(tile.col, tile.row, seed)
  //                  harvest(tile.col, tile.row)
  col: number

  // Position VERTICALE de la tile sur la map (numéro de ligne).
  // row 0 = première ligne en haut.
  // row 34 = dernière ligne (map de 35 tiles de haut).
  //
  // Calculé dans useMap.ts :
  // row = Math.floor(index / MAP_CONFIG.mapWidth)
  // Exemple : index=52, mapWidth=50 → row = 1
  //
  // Utilisé conjointement avec col dans Tiles.vue et GameView.vue.
  // Dans Tiles.vue : top = tile.row × 16 × scale + 'px'
  row: number

  // Indique si cette tile est une parcelle cultivable.
  //
  // Calculé dans useMap.ts :
  // isCultivable = MAP_CONFIG.cultivableGIDs.includes(gid)
  // → true  si GID = 1030 (parcelle de terre)
  // → false si GID = 0    (case vide dans le layer cropArea)
  //
  // Note : cultivableTiles filtre déjà les tiles isCultivable = true.
  // Donc en pratique toutes les TileData dans le tableau retourné
  // ont isCultivable = true. Le champ est conservé pour :
  // 1. Tiles.vue : :class="{ cultivable: tile.isCultivable }"
  //    → ajoute la classe CSS 'cultivable' → curseur pointer
  // 2. GameView.vue : if (!isCultivable(tile.col, tile.row)) return
  //    → double vérification avant de planter
  isCultivable: boolean
}