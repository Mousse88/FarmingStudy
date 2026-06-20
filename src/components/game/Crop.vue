<!-- Affiche le dessin d'UNE culture sur la map. Si la culture pousse encore, 
il affiche la frame de croissance correspondante. Si elle est prête à récolter, 
il affiche l'icône du produit fini. La position et la taille s'adaptent au zoom actuel. -->

<script setup lang="ts">

// ============================================================
// IMPORTS
// ============================================================

// computed      : valeur calculée réactive → se recalcule quand ses dépendances changent
// CSSProperties : type Vue pour que TypeScript vérifie que spriteStyle retourne
//                 des propriétés CSS valides (notamment imageRendering: 'pixelated')
import { computed } from 'vue'
import type { CSSProperties } from 'vue'

// Type Crop pour que TypeScript vérifie que props.crop a la bonne structure
// (id, seedId, col, row, plantedAt, currentFrame, harvested)
import type { Crop } from '@/types/Crop'

// getCropById : cherche dans cropCatalog.ts les infos STATIQUES d'une culture
// (ses frames dans le PNG, sa hauteur, son harvestSprite, son growthTime...)
// Prend l'id de la graine en paramètre et retourne l'objet CropCatalogItem
import { getCropById } from '@/data/cropCatalog'

// MAP_CONFIG : configuration centrale de la map
// On utilise MAP_CONFIG.scale (zoom actuel) et MAP_CONFIG.tileSize (16px)
import { MAP_CONFIG } from '@/data/mapConfig'

// Le spritesheet qui contient tous les sprites de cultures (112×688px)
// C'est une grande image PNG découpée en cases de 16×16px
// Chaque case correspond à une étape de croissance ou un produit fini
import plantingImg from '@/assets/tiles/planting.png'


// ============================================================
// PROPS
// ============================================================

// defineProps = fonction Vue qui déclare les données reçues depuis CropField.vue
// CropField.vue reçoit lui-même ces données depuis GameView.vue
//
// - crop         : l'objet Crop complet (position col/row, seedId, currentFrame...)
// - currentFrame : index de la frame à afficher (calculé par useCrops.ts)
//                  va de 0 à frames.length-1 pendant la croissance
//                  vaut frames.length quand la culture est prête (signal "prêt")
// - isReady      : true si la culture est prête à récolter
//                  calculé par isReady() dans useCrops.ts :
//                  crop.currentFrame >= cropInfo.growthFrames.length
const props = defineProps<{
  crop        : Crop
  currentFrame: number
  isReady     : boolean
}>()


// ============================================================
// DONNÉES STATIQUES DE LA CULTURE
// ============================================================

// computed() : se recalcule si props.crop change (nouvelle culture plantée)
// getCropById(props.crop.seedId) : cherche dans cropCatalog.ts l'objet
// correspondant à cette graine (ex: 'corn' → objet maïs avec ses frames)
//
// Retourne undefined si la culture n'est pas trouvée dans le catalogue
// → le v-if="cropDefinition" dans le template empêche l'affichage
const cropDefinition = computed(() => getCropById(props.crop.seedId))


// ============================================================
// STYLE DU SPRITE
// ============================================================

// computed<CSSProperties> : se recalcule quand props ou MAP_CONFIG.scale changent
// Gère 2 cas visuels différents selon l'état de la culture :
// CAS 1 → culture prête    : affiche le harvestSprite (icône produit fini)
// CAS 2 → culture en cours : affiche la frame de croissance correspondante
const spriteStyle = computed<CSSProperties>(() => {

  const definition = cropDefinition.value

  // Si la culture n'est pas dans le catalogue → on retourne {} (div invisible)
  if (!definition) return {}

  // MAP_CONFIG.scale : zoom actuel (1.5, 2, 2.5 ou 3 selon la taille de l'écran)
  // C'est un getter réactif → quand la fenêtre est redimensionnée,
  // scale change et spriteStyle se recalcule automatiquement
  const scale = MAP_CONFIG.scale


  // ----------------------------------------------------------
  // CAS 1 : CULTURE PRÊTE À RÉCOLTER (isReady = true)
  // ----------------------------------------------------------

  if (props.isReady) {

    // harvestSprite : position {x, y} de l'icône produit fini dans planting.png
    // C'est la même icône que dans la barre d'inventaire (colonne 6, X=96)
    // Toujours 16×16px même pour les cultures hautes comme le maïs
    const frame = definition.harvestSprite

    return {
      // Position sur la map : col/row × 16px × zoom
      // Exemple : col=5, row=10, scale=2.5 → left=200px, top=400px
      left  : props.crop.col * MAP_CONFIG.tileSize * scale + 'px',
      top   : props.crop.row * MAP_CONFIG.tileSize * scale + 'px',

      // Taille du div : toujours 1 tile × zoom = 16px × scale
      // Même pour le maïs qui fait 32px en croissance : le harvestSprite
      // fait toujours 16×16px car c'est juste une petite icône
      width : MAP_CONFIG.tileSize * scale + 'px',
      height: MAP_CONFIG.tileSize * scale + 'px',

      // Technique du spritesheet CSS :
      // backgroundImage    : l'URL du grand PNG (planting.png)
      // backgroundPosition : décalage négatif pour cadrer sur la bonne case
      //                      -frame.x × scale et -frame.y × scale
      // backgroundSize     : taille totale du PNG × zoom
      //                      INDISPENSABLE pour que backgroundPosition soit cohérent
      backgroundImage   : `url(${plantingImg})`,
      backgroundPosition: `${-frame.x * scale}px ${-frame.y * scale}px`,
      backgroundSize    : `${112 * scale}px ${688 * scale}px`,

      // Rendu pixel art net sans lissage → sprites nets même zoomés
      imageRendering    : 'pixelated',
    }
  }


  // ----------------------------------------------------------
  // CAS 2 : CULTURE EN COURS DE CROISSANCE (isReady = false)
  // ----------------------------------------------------------

  // growthFrames : tableau des 4 frames de croissance dans planting.png
  // Exemple maïs : [{x:32,y:112}, {x:48,y:112}, {x:64,y:112}, {x:80,y:112}]
  const frames = definition.growthFrames

  // Math.min() : sécurité pour ne pas dépasser le dernier index valide
  // Si currentFrame vaut frames.length (signal "prêt") mais isReady pas encore true
  // → on affiche la dernière frame au lieu de planter une erreur
  const frameIndex = Math.min(props.currentFrame, frames.length - 1)

  // On récupère la frame à afficher
  // ?? frames[0]     : si frameIndex donne undefined → première frame
  // ?? { x: 0, y: 0 }: sécurité ultime si frames est vide
  const frame = frames[frameIndex] ?? frames[0] ?? { x: 0, y: 0 }

  // extraHeight : décalage vertical pour les cultures hautes (maïs, poivron)
  // tileHeight = hauteur du sprite dans planting.png (16 ou 32px)
  // MAP_CONFIG.tileSize = 16px (taille d'une tile standard)
  //
  // Pour tomate, carotte, salade (tileHeight=16) : extraHeight = 16-16 = 0
  // → pas de décalage, le sprite part du haut de la case
  //
  // Pour maïs, poivron (tileHeight=32) : extraHeight = 32-16 = 16
  // → on remonte d'une tile pour que le BAS du sprite soit aligné
  //   avec la case plantée (le sprite dépasse vers le haut)
  const extraHeight = definition.tileHeight - MAP_CONFIG.tileSize

  return {
    left: props.crop.col * MAP_CONFIG.tileSize * scale + 'px',

    // IMPORTANT : on soustrait extraHeight AVANT de multiplier par scale
    // Exemple maïs : col=5, row=10, extraHeight=16, scale=2.5
    // top = (10×16 - 16) × 2.5 = 144 × 2.5 = 360px
    // Sans extraHeight : top = 10×16×2.5 = 400px → sprite trop bas
    top: (props.crop.row * MAP_CONFIG.tileSize - extraHeight) * scale + 'px',

    // Largeur : toujours 1 tile (toutes les cultures font 1 tile de large)
    width: MAP_CONFIG.tileSize * scale + 'px',

    // Hauteur : tileHeight × zoom
    // Cultures normales : 16 × scale
    // Cultures hautes   : 32 × scale (maïs, poivron)
    height: definition.tileHeight * scale + 'px',

    backgroundImage   : `url(${plantingImg})`,
    backgroundPosition: `${-frame.x * scale}px ${-frame.y * scale}px`,
    backgroundSize    : `${112 * scale}px ${688 * scale}px`,
    imageRendering    : 'pixelated',
  }
})
</script>


<template>
  <!--
    v-if="cropDefinition" : n'affiche le div que si la culture
    est trouvée dans cropCatalog.ts → évite d'afficher un div vide

    :style="spriteStyle" : binding dynamique → Vue réapplique le style
    quand currentFrame, isReady ou MAP_CONFIG.scale change
  -->
  <div
    v-if="cropDefinition"
    class="crop"
    :style="spriteStyle"
  />
</template>


<style scoped>
.crop {
  /* Se positionne par rapport à .crop-field dans CropField.vue */
  position: absolute;

  /* Un seul sprite, pas de répétition du PNG en mosaïque */
  background-repeat: no-repeat;
}
</style>