<!-- Composant GÉNÉRIQUE d'animation.
     Reçoit une configuration et s'occupe de tout :
     lire le JSON Tiled, placer les sprites et les animer avec un timer. -->

<script setup lang="ts">

// ============================================================
// IMPORTS
// ============================================================

// computed  : valeur calculée réactive → positions recalculées si config change
// onMounted : démarre le timer quand le composant est dans le DOM
// onUnmounted: nettoie le timer quand le composant est détruit → évite les fuites mémoire
// ref       : variable réactive pour la frame courante

import { computed, onMounted, onUnmounted, ref } from 'vue'

// CSSProperties : type Vue pour que TypeScript vérifie que getStyle()
// retourne des propriétés CSS valides (notamment imageRendering)

import type { CSSProperties } from 'vue'

// Le JSON exporté depuis Tiled.
// Contient tous les layers avec leurs données (GIDs et positions).
import mapData from '@/assets/map/map.json'

// MAP_CONFIG : on utilise MAP_CONFIG.scale (zoom actuel) et MAP_CONFIG.tileSize (16px).
import { MAP_CONFIG } from '@/data/mapConfig'


// ============================================================
// PROPS
// ============================================================

// Ce composant reçoit UNE SEULE prop : la configuration complète de l'animation.
// Record<string, any> : on accepte n'importe quel objet (pas de type strict
// AnimationConfig). Toute la logique est dérivée de cette config → un seul
// composant gère TOUTES les animations (abeille, canard, eau, torche...).
const props = defineProps<{
  config: Record<string, any>
}>()


// ============================================================
// INTERFACE LOCALE : ANIMATEDTILE
// ============================================================

// Représente UNE tile à animer sur la map.
// Contient sa position (col, row) ET son GID.
// Le GID est nécessaire pour l'eau qui a des frames différentes
// selon le GID → getFrames(tile.gid) retourne les bonnes frames.
interface AnimatedTile {
  col: number // colonne sur la map
  row: number // ligne sur la map (avec rowOffset appliqué si défini)
  gid: number // GID Tiled → détermine quelles frames utiliser
}


// ============================================================
// ÉTAT DE L'ANIMATION
// ============================================================

// Index de la frame actuellement affichée.
// Quand currentFrame change → getStyle() recalcule backgroundPosition
// → la frame change visuellement sur toutes les tiles → animation.
const currentFrame = ref(0)

// Identifiant du timer pour pouvoir l'arrêter dans onUnmounted.
let timer: number | null = null


// ============================================================
// POSITIONS DES TILES À ANIMER
// ============================================================

// computed<AnimatedTile[]> :
// computed() = valeur calculée réactive Vue, se recalcule automatiquement
// si ses dépendances changent.
// <AnimatedTile[]> = TypeScript sait que cette valeur est un tableau d'AnimatedTile.
//
// Le but de ce computed est de répondre à la question :
// "Où sont toutes les tiles de cette animation sur la map ?"
// Par exemple pour l'abeille : "où sont toutes les tiles avec GID 1 ?"
const positions = computed<AnimatedTile[]>(() => {

  // ---- ÉTAPE 1 : Trouver le bon layer dans le JSON Tiled ----
  //
  // mapData.layers = tableau de TOUS les layers (ground, cropArea, animationBee...)
  // as any[] = on dit à TypeScript de le traiter comme un tableau quelconque
  //            car le JSON n'est pas typé automatiquement
  // .find() = parcourt le tableau et retourne le PREMIER layer
  //           dont le nom correspond à ce qu'on cherche
  //
  // props.config.layerName = le nom du layer qu'on cherche.
  // Exemple pour l'abeille : 'animationBee'
  // Exemple pour l'eau     : 'animationWater'
  const layer = (mapData.layers as any[]).find(
    layer => layer.name === props.config.layerName,
  )

  // Si le layer n'est pas trouvé dans la map → on retourne un tableau vide.
  // [] = aucune tile à animer → rien ne s'affiche.
  if (!layer) return []


  // ---- ÉTAPE 2 : Préparer la liste des GIDs à chercher ----
  //
  // props.config.gids = tableau des GIDs qui correspondent à cette animation.
  // Exemple abeille : [1]
  // Exemple eau     : [885, 886, 887, 909, 910, ...]
  //
  // On convertit ce tableau en "Set" (ensemble) plutôt que de garder un tableau.
  // POURQUOI ?
  // Pour vérifier si un GID est dans la liste, on peut utiliser :
  // - tableau : gids.includes(gid) → doit parcourir TOUT le tableau à chaque fois
  // - Set     : gids.has(gid)      → réponse INSTANTANÉE, peu importe la taille
  //
  // Sur une map de 50×35 = 1750 tiles, on appellera .has() 1750 fois.
  // Avec un Set c'est beaucoup plus rapide qu'avec .includes() sur un tableau.
  const gids = new Set(props.config.gids)

  // result = tableau vide qu'on va remplir avec les positions des tiles trouvées
  const result: AnimatedTile[] = []


  // ---- ÉTAPE 3 : Parcourir toutes les tiles du layer ----
  //
  // layer.data = tableau de GIDs, une valeur par case de la map.
  // La map fait 50×35 = 1750 cases → layer.data a 1750 valeurs.
  // Les cases vides ont GID = 0.
  //
  // Exemple simplifié pour une map de 3×2 :
  // layer.data = [0, 1, 0, 0, 1, 0]
  // index :       0  1  2  3  4  5
  // → tiles avec GID 1 aux index 1 et 4
  //
  // .forEach() parcourt chaque valeur du tableau.
  // gid   = la valeur du GID à cet endroit (0 si vide, 1 si abeille, etc.)
  // index = la position dans le tableau (0, 1, 2, 3, ...)
  layer.data.forEach((gid: number, index: number) => {

    // Si ce GID n'est PAS dans notre liste de GIDs à animer → on ignore.
    // .has() retourne true si le GID est dans le Set, false sinon.
    // !gids.has(gid) = "si ce GID n'est PAS dans notre liste"
    // return dans un forEach = "passe à l'élément suivant" (comme continue)
    if (!gids.has(gid)) return


    // ---- ÉTAPE 4 : Calculer la position col/row depuis l'index ----
    //
    // Le tableau layer.data est en 1 DIMENSION (une longue liste)
    // mais la map est en 2 DIMENSIONS (colonnes et lignes).
    // On doit donc convertir l'index en col/row.
    //
    // Exemple sur une map de largeur 50 :
    // index 0   → col 0,  row 0  (1ère case de la 1ère ligne)
    // index 1   → col 1,  row 0  (2ème case de la 1ère ligne)
    // index 49  → col 49, row 0  (dernière case de la 1ère ligne)
    // index 50  → col 0,  row 1  (1ère case de la 2ème ligne)
    // index 52  → col 2,  row 1  (3ème case de la 2ème ligne)
    //
    // FORMULE pour la colonne :
    // col = index % mapData.width
    // % = modulo = reste de la division entière
    // Exemple : index=52, width=50 → 52 % 50 = 2 → col 2 ✓
    //
    // FORMULE pour la ligne :
    // row = Math.floor(index / mapData.width)
    // Math.floor = arrondi vers le bas
    // Exemple : index=52, width=50 → 52/50 = 1.04 → floor = 1 → row 1 ✓

    result.push({
      col: index % mapData.width,

      // Pour la torche, on ajoute rowOffset = -2 pour remonter de 2 lignes.
      // POURQUOI ? Car on filtre le GID du BAS de la torche (1994).
      // Sans rowOffset, le sprite partirait du bas → il dépasserait vers le bas.
      // Avec rowOffset: -2, il remonte de 2 lignes → part du haut de la torche.
      //
      // ?? 0 = opérateur "nullish coalescing" :
      // Si rowOffset n'est pas défini dans la config → on utilise 0 (pas de décalage)
      // Toutes les animations sauf la torche n'ont pas de rowOffset → ?? 0 = 0
      row: Math.floor(index / mapData.width) + (props.config.rowOffset ?? 0),

      // On garde aussi le GID dans l'objet AnimatedTile.
      // POURQUOI ? Car pour l'eau, chaque GID a ses propres frames.
      // getFrames(tile.gid) utilisera ce GID pour retourner les bonnes frames.
      // Pour les autres animations (abeille, herbe...) le GID ne change rien
      // car elles ont toutes les mêmes frames.
      gid,
    })
  })

  // On retourne le tableau rempli avec toutes les positions trouvées.
  // MapAnimation créera ensuite UN div par élément de ce tableau.
  return result
})


// ============================================================
// RÉCUPÉRER LES FRAMES D'UN GID
// ============================================================

// Cette fonction résout un problème : config.frames n'a pas toujours
// la même structure selon l'animation.
//
// FORMAT 1 (tableau simple) : toutes les animations sauf l'eau.
// frames: [ {x:0,y:0}, {x:16,y:0}, ... ]
// → toutes les tiles de cette animation partagent les MÊMES frames
//
// FORMAT 2 (dictionnaire) : l'eau uniquement.
// frames: { 885: [...], 886: [...], ... }
// → chaque GID a SES propres frames
function getFrames(gid: number) {

  // Array.isArray() : vérifie si config.frames est un TABLEAU.
  // Si oui → FORMAT 1 → on retourne directement le tableau (même pour tous les GIDs)
  if (Array.isArray(props.config.frames)) return props.config.frames

  // Sinon → FORMAT 2 → on utilise le GID comme clé pour trouver ses frames.
  // ?? [] : si le GID n'est pas trouvé dans le dictionnaire → tableau vide (sécurité)
  return props.config.frames[gid] ?? []
}


// ============================================================
// NOMBRE TOTAL DE FRAMES
// ============================================================

// Ce computed répond à la question : "combien de frames a cette animation ?"
// On en a besoin pour faire BOUCLER le timer correctement.
//
// Le timer fait : currentFrame = (currentFrame + 1) % frameCount
// % frameCount = modulo → remet à 0 quand on dépasse le nombre de frames
const frameCount = computed(() => {

  // On prend le PREMIER GID de la liste de l'animation.
  // Exemple abeille : gids = [1]    → firstGid = 1
  // Exemple eau     : gids = [885, 886, ...] → firstGid = 885
  //
  // POURQUOI seulement le premier GID ?
  // Tous les GIDs d'une même animation ont le MÊME nombre de frames
  // dans ce projet → on peut se contenter d'en lire un seul.
  const firstGid = props.config.gids[0]

  // Sécurité : si gids est un tableau vide → firstGid = undefined
  // → on retourne 1 pour éviter une division par 0 dans le timer
  if (!firstGid) return 1

  // getFrames(firstGid).length : nombre de frames de ce GID.
  // || 1 : si .length = 0 (tableau vide) → on retourne 1
  // Évite encore une fois une division par 0 dans le timer
  return getFrames(firstGid).length || 1
})


// ============================================================
// CALCUL DU STYLE CSS POUR UNE TILE
// ============================================================

// Cette fonction calcule les styles CSS pour afficher UNE tile animée.
// Appelée dans le template pour chaque tile via :style="getStyle(tile)".
// Quand currentFrame change (toutes les X ms) → Vue rappelle getStyle()
// → backgroundPosition change → la frame suivante s'affiche → animation !
function getStyle(tile: AnimatedTile): CSSProperties {

  // Le zoom actuel de la map (1.5, 2, 2.5 ou 3 selon la taille de l'écran)
  const scale = MAP_CONFIG.scale

  // On récupère le tableau de frames pour ce GID spécifique.
  const frames = getFrames(tile.gid)

  // On calcule quelle frame afficher EN CE MOMENT.
  //
  // currentFrame.value % frames.length :
  // Le modulo garantit qu'on ne dépasse jamais le tableau.
  // Exemple abeille (4 frames) :
  // currentFrame=0 → 0%4=0 → frames[0] = 1ère frame
  // currentFrame=1 → 1%4=1 → frames[1] = 2ème frame
  // currentFrame=4 → 4%4=0 → frames[0] = reboucle !
  //
  // ?? { x: 0, y: 0 } : sécurité si frames est vide
  const frame = frames[currentFrame.value % frames.length] ?? { x: 0, y: 0 }

  return {

    // ---- POSITION SUR LA MAP ----
    // tile.col × 16px × zoom = position horizontale en pixels
    // tile.row × 16px × zoom = position verticale en pixels
    left: tile.col * MAP_CONFIG.tileSize * scale + 'px',
    top : tile.row * MAP_CONFIG.tileSize * scale + 'px',

    // ---- TAILLE DU DIV ----
    // config.width/height = dimensions d'une frame dans le PNG × zoom
    width : props.config.width  * scale + 'px',
    height: props.config.height * scale + 'px',

    // ---- SPRITESHEET CSS ----
    // C'est la technique du spritesheet : on utilise un grand PNG
    // contenant toutes les frames et on "cadre" sur la bonne via
    // backgroundPosition. Comme regarder par une fenêtre (le div)
    // sur une grande image (le PNG).

    // L'URL du PNG du spritesheet
    backgroundImage: `url(${props.config.src})`,

    // Décalage NÉGATIF pour cadrer sur la bonne frame.
    // frame.x/frame.y = position de la frame dans le PNG × scale
    // Le signe NÉGATIF déplace le PNG vers la gauche/haut pour que
    // la bonne partie apparaisse dans la "fenêtre" du div.
    backgroundPosition: `${-frame.x * scale}px ${-frame.y * scale}px`,

    // Taille totale du PNG × zoom.
    // INDISPENSABLE pour que backgroundPosition soit cohérent avec le zoom.
    backgroundSize: `${props.config.imgWidth * scale}px ${props.config.imgHeight * scale}px`,

    // Rendu pixel art net sans lissage
    imageRendering: 'pixelated',
  }
}


// ============================================================
// CYCLE DE VIE
// ============================================================

// onMounted : fonction Vue appelée UNE SEULE FOIS quand le composant
// est inséré dans le DOM. C'est ici qu'on démarre le timer.
onMounted(() => {

  // window.setInterval() : explicitement sur window pour TypeScript
  // → évite l'ambiguïté entre setInterval du navigateur (retourne number)
  // et setInterval de Node.js (retourne un objet Timeout).
  timer = window.setInterval(() => {

    // À chaque tick, on avance d'une frame.
    // % frameCount.value : modulo → reboucle quand on dépasse le max
    // Exemple abeille (4 frames) :
    // tick1: 0+1=1, tick2: 1+1=2, tick3: 2+1=3, tick4: 3+1=4%4=0 → reboucle !
    currentFrame.value = (currentFrame.value + 1) % frameCount.value

  }, props.config.speed) // délai entre chaque frame en ms (ex: 120ms abeille)
})

// onUnmounted : fonction Vue appelée quand le composant est retiré du DOM.
// INDISPENSABLE pour éviter une fuite mémoire : sans ça, le timer
// continuerait à s'exécuter même après la destruction du composant.
onUnmounted(() => {
  // On vérifie que timer n'est pas null avant d'appeler clearInterval.
  if (timer !== null) clearInterval(timer)
})
</script>


<template>
  <!--
    v-for : crée UN div par tile à animer trouvée sur la map.
    :key : clé unique construite depuis l'id de l'animation, la position et l'index.
    :style="getStyle(tile)" : Vue réapplique le style quand currentFrame change
    → la frame se met à jour → animation visible.
  -->
  <div
    v-for="(tile, index) in positions"
    :key="`${config.id}-${tile.col}-${tile.row}-${index}`"
    class="map-animation"
    :style="getStyle(tile)"
  />
</template>


<style scoped>
.map-animation {
  /* Se positionne par rapport au conteneur .map dans GameMap.vue */
  position: absolute;

  /* Un seul sprite, pas de répétition du PNG en mosaïque */
  background-repeat: no-repeat;

  /* Ne capte pas les clics → les interactions passent à travers */
  pointer-events: none;
}
</style>