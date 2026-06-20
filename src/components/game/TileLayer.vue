<!-- Affiche TOUT CE QUI NE BOUGE PAS
 Affiche UN layer de la map Tiled. Il parcourt tous les GIDs du layer, 
trouve le bon PNG pour chacun grâce à la liste des tilesets, 
calcule la position du sprite dans le PNG, et affiche un div par 
tile avec le bon morceau d'image en arrière-plan. -->

<script setup lang="ts">

// ============================================================
// IMPORTS
// ============================================================

// computed : valeur calculée réactive → tiles se recalcule quand scale change
// isRef   : vérifie si une valeur est un ref() Vue ou un simple nombre
//           → nécessaire car props.scale peut être l'un ou l'autre
import { computed, isRef } from 'vue'

// Type Ref pour pouvoir écrire "number | Ref<number>" dans les props
import type { Ref } from 'vue'


// ============================================================
// INTERFACE TILESET
// ============================================================

//Description D'un PNG
// Structure d'un tileset passé en prop depuis GameMap.vue.
// Définit le PNG à utiliser et comment y trouver chaque tile.
interface Tileset {
  firstgid : number  // premier GID de ce tileset dans Tiled
  src      : string  // URL du PNG (importée via Vite dans GameMap.vue)
  cols     : number  // nombre de colonnes dans le PNG
  imgWidth : number  // largeur totale du PNG en pixels
  imgHeight: number  // hauteur totale du PNG en pixels
}


// ============================================================
// INTERFACE TILERENDERDATA
// ============================================================

//Afficher une tile à l'écran
interface TileRenderData {
  x  : number  // position X sur la map en pixels (avec zoom)
  y  : number  // position Y sur la map en pixels (avec zoom)
  src: string  // URL du PNG du tileset
  bgX: number  // backgroundPosition X (valeur négative pour le décalage)
  bgY: number  // backgroundPosition Y (valeur négative pour le décalage)
  bgW: number  // backgroundSize largeur (PNG × zoom)
  bgH: number  // backgroundSize hauteur (PNG × zoom)
}


// ============================================================
// PROPS
// ============================================================

// Ce composant reçoit depuis GameMap.vue les données d'UN layer.
//
// - layer      : objet avec sa propriété data = tableau de GIDs.
//                NOUVEAUTÉ : typé précisément { data: number[] }
//                au lieu de "any" → TypeScript vérifie que c'est bien
//                un tableau de nombres.
//
// - tilesets   : tous les tilesets pour identifier le PNG de chaque GID
//
// - mapWidth   : largeur de la map en tiles (50)
//                → calcul de col = index % mapWidth
//
// - mapHeight  : hauteur de la map en tiles (35)
//
// - scale      : zoom actuel. Accepte number OU Ref<number>
//                pour être flexible (GameMap.vue passe scaleRef qui est un Ref)
const props = defineProps<{
  layer    : { data: number[] }
  tilesets : Tileset[]
  mapWidth : number
  mapHeight: number
  scale    : number | Ref<number>
}>()


// Taille d'une tile dans les fichiers source : toujours 16×16px
const TILE = 16


// ============================================================
// RÉCUPÉRER LA VALEUR NUMÉRIQUE DU SCALE
// ============================================================

// Retourne toujours un number, que props.scale soit un Ref ou un number.
// isRef() : true si c'est un Ref Vue → on lit .value
//           false si c'est un number → on retourne directement
function getScale(): number {
  return isRef(props.scale) ? props.scale.value : props.scale
}


// ============================================================
// TROUVER LE TILESET D'UN GID
// ============================================================

// RAPPEL : dans Tiled, les GIDs sont numérotés en CONTINU à travers
// tous les tilesets. Chaque tileset commence à un firstgid différent.
// Exemple de notre projet :
// animationBee.png  → GIDs 1    à 8    (firstgid: 1)
// animationDuck.png → GIDs 9    à 648  (firstgid: 9)
// animationFrog.png → GIDs 649  à 808  (firstgid: 649)
// ...
// cropArea.png      → GIDs 1021 à 1076 (firstgid: 1021)
// decoration.png    → GIDs 1077 à ...  (firstgid: 1077)
//
// PROBLÈME : pour afficher un GID donné, on doit savoir dans
// QUEL PNG il se trouve et à quelle position dans ce PNG.
//
// SOLUTION : on cherche le tileset dont le firstgid est le plus grand
// possible SANS dépasser le GID qu'on cherche.
//
// Paramètre :
// - gid : le GID Tiled de la tile qu'on veut afficher (ex: 1050)
//
// Retourne le tileset correspondant, ou null si non trouvé.
function getTilesetForGid(gid: number): Tileset | null {

  // result = le meilleur candidat trouvé jusqu'ici.
  // On commence à null car on n'a encore rien trouvé.
  let result: Tileset | null = null

  // On parcourt les tilesets UN PAR UN dans l'ordre croissant de firstgid.
  // (ils sont triés dans le tableau tilesets de GameMap.vue)
  for (const tileset of props.tilesets) {

    if (tileset.firstgid <= gid) {
      // Ce tileset POURRAIT contenir notre GID car son firstgid ne dépasse pas le GID.
      // On le garde comme candidat mais on continue à chercher
      // car un tileset suivant pourrait être encore plus précis.
      //
      // Exemple GID=1050, on a déjà vu firstgid=1021 (cropArea) :
      // 1021 <= 1050 → result = cropArea, on continue...
      // Peut-être que le tileset suivant a firstgid=1030 → encore plus précis !
      result = tileset

    } else {
      // Ce tileset a un firstgid PLUS GRAND que notre GID.
      // → Il ne peut pas contenir notre GID.
      // → Le tileset précédent (result) était le bon.
      // → On arrête immédiatement la boucle avec "break".
      //
      // Exemple GID=1050 :
      // firstgid=1077 (decoration) > 1050 → STOP
      // → result = cropArea (firstgid=1021) est le bon tileset ✓
      break
    }
  }

  // On retourne le meilleur candidat trouvé.
  // Si aucun tileset n'a été trouvé → retourne null
  // (ne devrait pas arriver si la map est correctement configurée)
  return result
}

// ============================================================
// CALCUL DES TILES À AFFICHER (computed)
// ============================================================

// computed<TileRenderData[]> :
// computed() = valeur calculée réactive → se recalcule quand scale change.
// <TileRenderData[]> = TypeScript vérifie que le tableau retourné
// contient bien des objets avec x, y, src, bgX, bgY, bgW, bgH.
//
// Ce computed parcourt TOUTES les cases du layer et calcule pour chacune
// comment l'afficher à l'écran (position, quel PNG, quelle partie du PNG).
const tiles = computed<TileRenderData[]>(() => {

  // Zoom actuel (1.5, 2, 2.5 ou 3 selon la taille de l'écran)
  const scale = getScale()

  // Tableau qu'on va remplir avec les données de rendu de chaque tile
  const result: TileRenderData[] = []

  // props.layer.data = tableau de GIDs du layer.
  // Un GID par case, de gauche à droite et de haut en bas.
  // La map fait 50×35 = 1750 cases → data a 1750 valeurs.
  // Exemple : [0, 0, 1396, 0, 1396, 1396, 0, ...]
  const data = props.layer.data

  // On parcourt CHAQUE case du layer avec une boucle for classique.
  // "i" = index dans le tableau (0, 1, 2, ... 1749)
  for (let i = 0; i < data.length; i++) {

    const gid = data[i]

    // On ignore les cases vides :
    // gid === 0         : case vide dans Tiled → rien à afficher
    // gid === undefined : sécurité TypeScript → ne devrait pas arriver
    // "continue" = passe immédiatement à l'itération suivante de la boucle
    if (gid === undefined || gid === 0) continue

    // On cherche dans quel PNG se trouve ce GID.
    // getTilesetForGid() retourne le bon tileset ou null si non trouvé.
    const tileset = getTilesetForGid(gid)

    // Si le tileset n'est pas trouvé → on ignore cette tile
    if (!tileset) continue


    // ---- ÉTAPE 1 : Trouver la position de la tile dans son PNG ----

    // localId = position de la tile dans SON tileset (index local).
    // On soustrait firstgid pour avoir un index qui commence à 0.
    //
    // Exemple : GID=1050, firstgid=1021 (cropArea)
    // localId = 1050 - 1021 = 29
    // → c'est la 30ème tile de cropArea.png (index 29)
    const localId = gid - tileset.firstgid

    // Position X de la tile dans le PNG :
    // localId % cols = numéro de colonne dans le PNG
    // × TILE (16px) = position en pixels
    //
    // Exemple : localId=29, cols=7
    // colonne = 29 % 7 = 1 (2ème colonne)
    // srcX = 1 × 16 = 16px depuis la gauche du PNG
    const srcX = (localId % tileset.cols) * TILE

    // Position Y de la tile dans le PNG :
    // floor(localId / cols) = numéro de ligne dans le PNG
    // × TILE (16px) = position en pixels
    //
    // Exemple : localId=29, cols=7
    // ligne = floor(29/7) = floor(4.14) = 4 (5ème ligne)
    // srcY = 4 × 16 = 64px depuis le haut du PNG
    const srcY = Math.floor(localId / tileset.cols) * TILE


    // ---- ÉTAPE 2 : Calculer la position de la tile sur la map ----

    // col = numéro de colonne sur la map
    // Exemple : i=52, mapWidth=50 → col = 52 % 50 = 2
    const col = i % props.mapWidth

    // row = numéro de ligne sur la map
    // Exemple : i=52, mapWidth=50 → row = floor(52/50) = 1
    const row = Math.floor(i / props.mapWidth)


    // ---- ÉTAPE 3 : Ajouter les données de rendu au tableau ----

    result.push({

      // Position en pixels sur la map avec zoom
      // col=2, row=1, scale=2.5 → x=80px, y=40px
      x: col * TILE * scale,
      y: row * TILE * scale,

      // URL du PNG à utiliser comme image de fond
      src: tileset.src,

      // backgroundPosition : décalage NÉGATIF pour cadrer sur la bonne tile.
      // On déplace le PNG vers la gauche/haut pour que la bonne tile
      // apparaisse dans la "fenêtre" du div (technique du spritesheet).
      // × scale pour que le décalage corresponde au zoom.
      //
      // Exemple : srcX=16, scale=2.5 → bgX = -(16×2.5) = -40px
      bgX: -(srcX * scale),
      bgY: -(srcY * scale),

      // backgroundSize : taille totale du PNG × zoom.
      // INDISPENSABLE pour que backgroundPosition soit cohérent.
      // Sans ça, le navigateur n'agrandit pas le PNG → décalage incorrect.
      //
      // Exemple cropArea (112×128px), scale=2.5 :
      // bgW = 112×2.5 = 280px, bgH = 128×2.5 = 320px
      bgW: tileset.imgWidth  * scale,
      bgH: tileset.imgHeight * scale,
    })
  }

  // On retourne le tableau complet avec toutes les tiles à afficher.
  // TileLayer créera ensuite UN div par élément de ce tableau.
  return result
})

// Version computed du scale pour l'utiliser dans le template.
// Un computed() est nécessaire car Vue doit détecter la dépendance
// à props.scale pour re-rendre quand scaleRef change.
const scaleVal = computed(() => getScale())
</script>


<template>
  <!--
    Conteneur du layer.
    position: absolute + top/left: 0 + width/height: 100% (CSS) :
    Se superpose exactement sur toute la surface du .map dans GameMap.vue.
    image-rendering: pixelated (CSS) : rendu pixel art net sur le conteneur.
  -->
  <div class="tile-layer">

    <!--
      v-for : crée UN div par tile non vide du layer.
      tile = l'objet TileRenderData calculé dans computed.
      i    = index utilisé comme clé unique.

      :style : binding dynamique → Vue réapplique quand scaleVal change.

      left/top           → position de la tile sur la map (pixels avec zoom)
      width/height       → taille de la tile (16px × zoom)
      backgroundImage    → le PNG du tileset
      backgroundPosition → décalage pour cadrer sur la bonne tile (spritesheet)
      backgroundSize     → taille du PNG avec zoom pour cohérence
    -->
    <div
      v-for="(tile, i) in tiles"
      :key="i"
      class="tile"
      :style="{
        left             : tile.x   + 'px',
        top              : tile.y   + 'px',
        width            : 16 * scaleVal + 'px',
        height           : 16 * scaleVal + 'px',
        backgroundImage  : `url(${tile.src})`,
        backgroundPosition: `${tile.bgX}px ${tile.bgY}px`,
        backgroundSize   : `${tile.bgW}px ${tile.bgH}px`,
      }"
    />

  </div>
</template>


<style scoped>
.tile-layer {
  /* Se superpose sur toute la surface du .map dans GameMap.vue */
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;

  /* Rendu pixel art net sans lissage lors du zoom.
     S'applique au conteneur ET à tous ses enfants (.tile). */
  image-rendering: pixelated;
}

.tile {
  /* Chaque tile se positionne par rapport à .tile-layer */
  position: absolute;

  /* Un seul sprite, pas de répétition du PNG en mosaïque */
  background-repeat: no-repeat;

  /* Redondant avec .tile-layer mais plus sûr */
  image-rendering: pixelated;
}
</style>