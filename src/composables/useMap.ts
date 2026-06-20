// Lit le fichier JSON exporté par Tiled et trouve toutes les cases 
// où le joueur peut planter (GID 1030). Il retourne la liste de 
// ces cases avec leurs coordonnées et expose une fonction pour 
// vérifier si une case donnée est cultivable.

// ============================================================
// IMPORTS
// ============================================================

// ref()      : crée une variable réactive pour stocker les layers.
// computed() : crée des valeurs calculées réactives.
//              cropLayer et cultivableTiles se recalculent
//              automatiquement si leurs dépendances changent.
import { ref, computed } from 'vue'

// Type TileData pour que TypeScript vérifie la structure
// des tiles retournées par cultivableTiles (gid, col, row, isCultivable).
import type { TileData } from '@/types/Tile'

// Le JSON exporté depuis Tiled.
// Contient tous les layers, GIDs et dimensions de la map.
// On l'utilise pour trouver le layer 'cropArea' et ses données.
import mapData from '@/assets/map/map.json'

// MAP_CONFIG : configuration centrale de la map.
// On utilise :
// - MAP_CONFIG.mapWidth      : largeur en tiles (50) → calcul de col = index % mapWidth
// - MAP_CONFIG.cultivableGIDs: liste des GIDs cultivables ([1030])
import { MAP_CONFIG } from '@/data/mapConfig'


// ============================================================
// COMPOSABLE USEMAP
// ============================================================

// Gère tout ce qui concerne la LECTURE de la map Tiled :
// - Chargement des layers depuis le JSON
// - Identification des tiles cultivables (GID 1030)
// - Vérification si une position (col, row) est cultivable
//
// Utilisé dans GameView.vue pour :
// - cultivableTiles → créer les overlays Tiles.vue (v-for)
// - isCultivable()  → valider un clic avant de planter
export function useMap() {

  // ============================================================
  // LAYERS DE LA MAP
  // ============================================================

  // On filtre les layers pour ne garder que les 'tilelayer'.
  // Tiled peut aussi avoir des 'objectlayer' qu'on n'utilise pas ici.
  //
  // as any[] : le JSON importé n'est pas typé automatiquement par TypeScript
  //            → on lui dit de le traiter comme un tableau quelconque.
  //
  // ref() : réactif par convention Vue, même si mapData ne change jamais.
  // En pratique layers ne changera jamais car mapData est statique.
  const layers = ref((mapData.layers as any[]).filter(l => l.type === 'tilelayer'))


  // ============================================================
  // LAYER CROPAREA
  // ============================================================

  // computed() : calculé une fois depuis layers.
  // Se recalculerait si layers changeait (ne change jamais en pratique).
  //
  // On cherche le layer nommé 'cropArea' dans Tiled.
  // C'est le layer qui contient UNIQUEMENT les tiles de parcelles cultivables.
  // Toutes les autres tiles (sol, décors, arbres...) sont dans d'autres layers.
  //
  // .find() : retourne le premier layer dont le nom correspond, ou undefined.
  const cropLayer = computed(() =>
    layers.value.find(l => l.name === 'cropArea')
  )


  // ============================================================
  // TILES CULTIVABLES
  // ============================================================

  // computed<TileData[]> : TypeScript vérifie que le tableau retourné
  // contient bien des objets TileData (gid, col, row, isCultivable).
  // Se recalcule si cropLayer change (ne change jamais en pratique).
  //
  // Construit la liste de TOUTES les parcelles cultivables de la map.
  // Une tile est cultivable si son GID est dans cultivableGIDs ([1030]).
  const cultivableTiles = computed((): TileData[] => {

    // Si le layer cropArea n'existe pas dans la map → tableau vide
    if (!cropLayer.value) return []

    // cropLayer.value.data : tableau de GIDs du layer cropArea.
    // Un GID par case, de gauche à droite et de haut en bas.
    // GID 0 = case vide, GID 1030 = parcelle cultivable.
    return cropLayer.value.data

      // .map() : transforme CHAQUE GID en objet TileData.
      // gid   = la valeur du GID (0 ou 1030 dans le layer cropArea)
      // index = la position dans le tableau (0, 1, 2, 3...)
      .map((gid: number, index: number) => ({

        // On garde le GID brut pour référence
        gid,

        // Calcul de la colonne :
        // index % MAP_CONFIG.mapWidth = reste de la division par 50
        // Exemple : index=52, mapWidth=50 → col = 52 % 50 = 2
        col: index % MAP_CONFIG.mapWidth,

        // Calcul de la ligne :
        // Math.floor(index / MAP_CONFIG.mapWidth) = division entière par 50
        // Exemple : index=52, mapWidth=50 → row = floor(52/50) = 1
        row: Math.floor(index / MAP_CONFIG.mapWidth),

        // Vérifie si cette tile est cultivable.
        // MAP_CONFIG.cultivableGIDs = [1030]
        // .includes(gid) : retourne true si gid est dans le tableau [1030]
        // → true  si GID = 1030 (parcelle de terre cultivable)
        // → false si GID = 0    (case vide dans ce layer)
        isCultivable: MAP_CONFIG.cultivableGIDs.includes(gid),
      }))

      // .filter() : garde UNIQUEMENT les tiles cultivables.
      // Élimine toutes les cases vides (GID 0, isCultivable: false).
      // Résultat : tableau contenant uniquement les parcelles de terre.
      .filter((tile: TileData) => tile.isCultivable)
  })


  // ============================================================
  // VÉRIFIER SI UNE TILE EST CULTIVABLE
  // ============================================================

  // Retourne true si la position (col, row) est une parcelle cultivable.
  // Utilisé dans GameView.vue → handleTileClick() comme double vérification :
  // if (!isCultivable(tile.col, tile.row)) return
  // → empêche de planter en dehors des parcelles
  //
  // En pratique toujours true car Tiles.vue n'est créé QUE sur cultivableTiles,
  // mais c'est une bonne pratique défensive.
  function isCultivable(col: number, row: number): boolean {

    // .some() : retourne true si AU MOINS UNE tile correspond à la condition.
    // On cherche une tile dont col ET row correspondent simultanément.
    return cultivableTiles.value.some(t => t.col === col && t.row === row)
  }


  // ============================================================
  // RÉCUPÉRER UNE TILE
  // ============================================================

  // Retourne l'objet TileData d'une position, ou undefined si introuvable.
  // Non utilisé dans la version actuelle mais disponible pour
  // une utilisation future (ex: afficher des infos sur une tile au survol).
  //
  // Différence avec isCultivable() :
  // isCultivable() → retourne un boolean (oui/non)
  // getTile()      → retourne l'objet TileData complet (ou undefined)
  function getTile(col: number, row: number): TileData | undefined {
    return cultivableTiles.value.find(t => t.col === col && t.row === row)
  }


  // ============================================================
  // EXPOSITION
  // ============================================================

  // On retourne tout ce dont GameView.vue a besoin.
  // GameView.vue destructure ce retour :
  // const { cultivableTiles, isCultivable } = useMap()
  return {
    layers,          // tous les layers (non utilisé directement dans GameView)
    cultivableTiles, // tiles cultivables → v-for dans GameView pour créer Tiles.vue
    isCultivable,    // vérifie si une case est cultivable → handleTileClick
    getTile,         // récupère les infos d'une tile → usage futur
  }
}