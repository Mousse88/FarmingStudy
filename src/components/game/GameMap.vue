<!-- Composant qui affiche la carte du jeu.
     Il affiche les layers statiques ET les animations dans le bon ordre,
     en respectant exactement l'ordre des layers défini dans Tiled
     pour que les éléments se superposent correctement. -->

<script setup lang="ts">

// ============================================================
// IMPORTS VUE
// ============================================================

// computed : crée des valeurs calculées réactives.
// Utilisé pour mapWidth et mapHeight → se recalculent quand scaleRef change.
import { computed } from 'vue'


// ============================================================
// IMPORTS DES COMPOSANTS
// ============================================================

// TileLayer : affiche UNE couche statique de la map Tiled.
// On l'appelle plusieurs fois dans le template, une fois par layer statique.
import TileLayer from './TileLayer.vue'

// Composants d'animation : chacun gère ses propres sprites animés.
// Ils lisent le JSON Tiled via MapAnimation.vue pour trouver leurs positions.
import AnimationBee      from '@/components/animations/animationBee.vue'
import AnimationDuck     from '@/components/animations/animationDuck.vue'
import AnimationFrog     from '@/components/animations/animationFrog.vue'
import AnimationGrass    from '@/components/animations/animationGrass.vue'
import AnimationMushroom from '@/components/animations/animationMushroom.vue'
import AnimationSmoke    from '@/components/animations/animationSmoke.vue'
import AnimationTorch    from '@/components/animations/animationTorch.vue'
import AnimationWater    from '@/components/animations/animationWater.vue'


// ============================================================
// IMPORTS DES DONNÉES
// ============================================================

// Le JSON exporté depuis Tiled.
// Contient tous les layers, GIDs et dimensions de la map.
import mapData from '@/assets/map/map.json'

// scaleRef : zoom actuel réactif (Ref<number>).
// Quand il change → mapWidth/mapHeight se recalculent → la map se redimensionne.
import { scaleRef } from '@/data/mapConfig'


// ============================================================
// IMPORTS DES IMAGES (tilesets PNG)
// ============================================================

// Chaque PNG est importé via Vite → URL optimisée après compilation.
// On NE PEUT PAS utiliser des chemins en string directe depuis src/assets
// car Vite renomme les fichiers lors du build.
import imgBee        from '@/assets/tiles/animationBee.png'
import imgDuck       from '@/assets/tiles/animationDuck.png'
import imgFrog       from '@/assets/tiles/animationFrog.png'
import imgGrass      from '@/assets/tiles/animationGrass.png'
import imgMushroom   from '@/assets/tiles/animationMushroom.png'
import imgSmoke      from '@/assets/tiles/animationSmoke.png'
import imgWater      from '@/assets/tiles/animationWater.png'
import imgBush       from '@/assets/tiles/bush.png'
import imgCropArea   from '@/assets/tiles/cropArea.png'
import imgDecoration from '@/assets/tiles/decoration.png'
import imgFence      from '@/assets/tiles/fence.png'
import imgFlower     from '@/assets/tiles/flower.png'
import imgGrassTile  from '@/assets/tiles/grass.png'
import imgLawnEdge   from '@/assets/tiles/lawnEdge.png'
import imgPaving     from '@/assets/tiles/paving.png'
import imgPlanting   from '@/assets/tiles/planting.png'
import imgShed       from '@/assets/tiles/shed.png'
import imgTorch      from '@/assets/tiles/torch.png'
import imgTree       from '@/assets/tiles/tree.png'


// ============================================================
// TILESETS
// ============================================================

// Tableau qui décrit TOUS les tilesets utilisés dans la map Tiled.
// TileLayer.vue l'utilise pour savoir quel PNG afficher pour chaque GID.
//
// Tiled numérote les tiles en CONTINU à travers tous les tilesets :
// animationBee.png → GIDs 1 à 8   (firstgid: 1)
// animationDuck.png→ GIDs 9 à 648 (firstgid: 9)
// etc.
//
// Pour chaque tileset :
// - firstgid  : premier GID de ce tileset → permet à TileLayer de trouver
//               quel PNG utiliser pour un GID donné
// - src       : URL du PNG (importée via Vite ci-dessus)
// - cols      : nombre de colonnes dans le PNG
//               → calcul de la position X d'une tile :
//               colonne = (GID - firstgid) % cols
// - imgWidth  : largeur totale du PNG en pixels
// - imgHeight : hauteur totale du PNG en pixels
//               → utilisés pour backgroundSize × scale dans TileLayer.vue
const tilesets = [
  { firstgid: 1,    src: imgBee,        cols: 4,  imgWidth: 64,  imgHeight: 32  },
  { firstgid: 9,    src: imgDuck,       cols: 16, imgWidth: 256, imgHeight: 640 },
  { firstgid: 649,  src: imgFrog,       cols: 20, imgWidth: 320, imgHeight: 128 },
  { firstgid: 809,  src: imgGrass,      cols: 8,  imgWidth: 128, imgHeight: 16  },
  { firstgid: 817,  src: imgMushroom,   cols: 6,  imgWidth: 96,  imgHeight: 16  },
  { firstgid: 823,  src: imgSmoke,      cols: 31, imgWidth: 500, imgHeight: 32  },
  { firstgid: 885,  src: imgWater,      cols: 24, imgWidth: 384, imgHeight: 80  },
  { firstgid: 1005, src: imgBush,       cols: 4,  imgWidth: 64,  imgHeight: 64  },
  { firstgid: 1021, src: imgCropArea,   cols: 7,  imgWidth: 112, imgHeight: 128 },
  { firstgid: 1077, src: imgDecoration, cols: 9,  imgWidth: 144, imgHeight: 416 },
  { firstgid: 1311, src: imgFence,      cols: 5,  imgWidth: 80,  imgHeight: 80  },
  { firstgid: 1336, src: imgFlower,     cols: 6,  imgWidth: 96,  imgHeight: 160 },
  { firstgid: 1396, src: imgGrassTile,  cols: 1,  imgWidth: 16,  imgHeight: 16  },
  { firstgid: 1397, src: imgLawnEdge,   cols: 16, imgWidth: 256, imgHeight: 160 },
  { firstgid: 1557, src: imgPaving,     cols: 9,  imgWidth: 144, imgHeight: 128 },
  { firstgid: 1629, src: imgPlanting,   cols: 7,  imgWidth: 112, imgHeight: 688 },
  { firstgid: 1930, src: imgShed,       cols: 6,  imgWidth: 96,  imgHeight: 128 },
  { firstgid: 1978, src: imgTorch,      cols: 8,  imgWidth: 128, imgHeight: 48  },
  { firstgid: 2002, src: imgTree,       cols: 2,  imgWidth: 32,  imgHeight: 64  },
]


// ============================================================
// FONCTION UTILITAIRE : RÉCUPÉRER UN LAYER PAR SON NOM
// ============================================================

// Cette fonction répond à la question :
// "Donne-moi le layer qui s'appelle 'ground' (ou 'decoration', 'shed'...)"
//
// POURQUOI en a-t-on besoin ?
// Dans le template, on appelle TileLayer plusieurs fois, une fois par layer :
// <TileLayer :layer="getLayer('ground')" ... />
// <TileLayer :layer="getLayer('shed')" ... />
// <TileLayer :layer="getLayer('decoration')" ... />
//
// Sans cette fonction, on devrait écrire :
// :layer="(mapData.layers as any[]).find(l => l.name === 'ground')"
// → beaucoup trop long et répétitif dans le template !
// getLayer('ground') est beaucoup plus lisible.
//
// Paramètre :
// - name : le nom du layer qu'on cherche (ex: 'ground', 'decoration', 'shed')
function getLayer(name: string) {

  // mapData.layers : tableau de TOUS les layers du JSON Tiled.
  // Il contient ground, cropArea, shed, decoration, animationBee, etc.
  //
  // as any[] : le JSON importé depuis Tiled n'est pas typé automatiquement
  // par TypeScript → il ne sait pas que c'est un tableau.
  // On lui dit "traite ça comme un tableau quelconque" pour éviter une erreur.
  //
  // .find(l => l.name === name) :
  // Parcourt le tableau et retourne le PREMIER layer dont le nom correspond.
  // Exemple : getLayer('ground') → retourne l'objet layer 'ground'
  // qui contient toutes ses tiles sous forme de tableau de GIDs (layer.data)
  //
  // Si le layer n'est pas trouvé → retourne undefined
  // (ne devrait pas arriver si le nom est correct)
  return (mapData.layers as any[]).find(l => l.name === name)
}


// ============================================================
// PROPS COMMUNES DES TILELAYERS
// ============================================================

// Dans le template, on appelle TileLayer plusieurs fois (ground, shed, decoration...).
// Chaque TileLayer a besoin des MÊMES 4 props :
//
// SANS tlProps, on devrait écrire ça pour CHAQUE TileLayer :
// <TileLayer
//   :layer="getLayer('ground')"
//   :tilesets="tilesets"
//   :map-width="mapData.width"
//   :map-height="mapData.height"
//   :scale="scaleRef"
// />
// <TileLayer
//   :layer="getLayer('shed')"
//   :tilesets="tilesets"          ← répété !
//   :map-width="mapData.width"    ← répété !
//   :map-height="mapData.height"  ← répété !
//   :scale="scaleRef"             ← répété !
// />
// ... etc pour chaque layer
//
// AVEC tlProps, on écrit simplement :
// <TileLayer :layer="getLayer('ground')" v-bind="tlProps" />
// <TileLayer :layer="getLayer('shed')"   v-bind="tlProps" />
//
// v-bind="tlProps" = Vue "décompresse" l'objet et passe chaque
// propriété comme une prop séparée automatiquement.
// C'est exactement pareil qu'écrire les 4 props à la main,
// mais en beaucoup plus court !
const tlProps = {

  // Liste de tous les tilesets (PNG + firstgid + cols + dimensions).
  // TileLayer en a besoin pour savoir quel PNG afficher pour chaque GID.
  tilesets,

  // Largeur de la map en nombre de tiles (50).
  // TileLayer en a besoin pour calculer :
  // col = index % mapWidth
  mapWidth : mapData.width,

  // Hauteur de la map en nombre de tiles (35).
  mapHeight: mapData.height,

  // Zoom actuel réactif.
  // Quand scaleRef change (resize de la fenêtre) → TileLayer recalcule
  // automatiquement les positions et tailles de toutes ses tiles.
  scale    : scaleRef,
}


// ============================================================
// DIMENSIONS DE LA MAP (réactives)
// ============================================================

// computed() : se recalcule quand scaleRef change (resize de la fenêtre).
// mapData.width  = 50 tiles × 16px × scale = largeur en pixels
// mapData.height = 35 tiles × 16px × scale = hauteur en pixels
// Exemple scale=2.5 : 50×16×2.5=2000px × 35×16×2.5=1400px
const mapWidth  = computed(() => mapData.width  * 16 * scaleRef.value)
const mapHeight = computed(() => mapData.height * 16 * scaleRef.value)
</script>


<template>
  <!--
    Conteneur principal de la map.
    Sa taille est mise à jour automatiquement quand mapWidth/mapHeight changent.
    position: relative (CSS) : INDISPENSABLE — tous les TileLayers et animations
    en position: absolute se positionnent par rapport à CE div.
  -->
  <div
    class="map"
    :style="{
      width : mapWidth  + 'px',
      height: mapHeight + 'px',
    }"
  >

    <!--
      ORDRE D'AFFICHAGE : respecte exactement l'ordre des layers dans Tiled
      (de bas en haut). C'est crucial pour que les éléments se superposent
      correctement — par exemple la décoration doit apparaître AU-DESSUS
      de l'eau, et les canards AU-DESSUS de l'eau mais EN-DESSOUS
      de la décoration.

      NOUVEAUTÉ vs l'ancienne version :
      Avant : tous les TileLayers statiques s'affichaient EN PREMIER,
      puis toutes les animations PAR-DESSUS → ordre incorrect.
      Maintenant : layers statiques et animations sont intercalés
      dans le bon ordre → rendu fidèle à Tiled.

      v-bind="tlProps" : transmet les 4 props communes en une seule fois
      (tilesets, mapWidth, mapHeight, scale).
      :layer="getLayer('nom')" : récupère le bon layer depuis le JSON Tiled.
    --> 

    <!-- 1. Sol (dalles, gazon, chemins...) -->
    <TileLayer :layer="getLayer('ground')" v-bind="tlProps" />

    <!-- 2. Zone de culture (parcelles de terre) -->
    <TileLayer :layer="getLayer('cropArea')" v-bind="tlProps" />

    <!-- 3. Herbe animée — layer le plus bas -->
    <AnimationGrass />

    <!-- 4. Champignons animés — au-dessus du sol -->
    <AnimationMushroom />

    <!-- 5. Eau animée — s'affiche par-dessus le sol -->
    <AnimationWater />

    <!-- 6. Abeilles animées — au-dessus de l'eau -->
    <AnimationBee />

    <!-- 7. Grenouilles animées — au-dessus de l'eau -->
    <AnimationFrog />

    <!-- 8. Canards animés — au-dessus de l'eau -->
    <AnimationDuck />

    <!-- 9. Hangar (bâtiment statique) -->
    <TileLayer :layer="getLayer('shed')" v-bind="tlProps" />

    <!-- 10. Fumée animée — au-dessus du hangar -->
    <AnimationSmoke />

    <!-- 11. Décoration (arbres, fleurs, rochers...) — au-dessus de l'eau -->
    <TileLayer :layer="getLayer('decoration')" v-bind="tlProps" />

    <!-- 12. Torches animées — layer le plus haut -->
    <AnimationTorch />

  </div>
</template>


<style scoped>
.map {
  /* position: relative : INDISPENSABLE.
     Sans ça, tous les TileLayers et animations en position: absolute
     se positionneraient par rapport à la page entière → décalage incorrect. */
  position: relative;

  /* flex-shrink: 0 : empêche la map de rétrécir si elle est dans
     un conteneur flex. Garantit que la map garde toujours sa taille calculée. */
  flex-shrink: 0;
}
</style>