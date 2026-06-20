// Contient le zoom actuel de la map (qui change selon la taille de l'écran) 
//   et les dimensions de la map en tiles. Le zoom est une variable réactive 
//   partagée dans tout le projet — quand la fenêtre est redimensionnée, 
//   tout se met à jour automatiquement.

// ============================================================
// IMPORTS
// ============================================================

// ref() : crée une variable réactive Vue.
// Quand scaleRef.value change, tous les composants qui l'utilisent
// se mettent à jour automatiquement (map, animations, tiles, cultures).
import { ref } from 'vue'


// ============================================================
// CALCUL DU SCALE
// ============================================================

// Calcule le zoom à appliquer sur la map selon la largeur de la fenêtre.
// Appelée au chargement ET à chaque resize via updateScale().
//
// window.innerWidth : largeur actuelle de la fenêtre en pixels.
//
// Paliers de zoom (du plus grand au plus petit) :
// >= 1920px (grands écrans 4K) → zoom ×3  → map : 50×16×3 = 2400px
// >= 1280px (écrans standards) → zoom ×2.5 → map : 2000px
// >= 768px  (tablettes)        → zoom ×2   → map : 1600px
// < 768px   (mobiles)          → zoom ×1.5 → map : 1200px
function calcScale(): number {
  const w = window.innerWidth
  if (w >= 1920) return 3
  if (w >= 1280) return 2.5
  if (w >= 768)  return 2
  return 1.5
}


// ============================================================
// SCALE RÉACTIF
// ============================================================

// scaleRef = SOURCE UNIQUE DE VÉRITÉ pour le zoom dans toute l'application.
// "export const" : importable depuis n'importe quel fichier.
//
// Importé par : GameMap.vue, TileLayer.vue, MapAnimation.vue,
// Crop.vue, Tiles.vue, useMapDrag.ts, et tous les composants
// d'animation via MAP_CONFIG.scale.
//
// ref(calcScale()) : initialisé avec le zoom correspondant à la
// taille de fenêtre au chargement de la page.
//
// Quand scaleRef.value change → Vue détecte le changement →
// tous les computed() qui le lisent se recalculent →
// toute la map se redimensionne automatiquement.
export const scaleRef = ref(calcScale())


// ============================================================
// MISE À JOUR DU SCALE
// ============================================================

// Appelée depuis GameView.vue lors du resize de la fenêtre :
// window.addEventListener('resize', updateScale)
//
// Recalcule scaleRef.value selon la nouvelle largeur →
// déclenche la réactivité Vue → toute la map s'adapte.
export function updateScale() {
  scaleRef.value = calcScale()
}


// ============================================================
// CONFIGURATION GÉNÉRALE DE LA MAP
// ============================================================

// Objet centralisé importé dans useMap.ts, useCrops.ts,
// Crop.vue, MapAnimation.vue, Tiles.vue, TileLayer.vue...
export const MAP_CONFIG = {

  // Taille d'une tile dans les PNG source : toujours 16×16px.
  // Défini ici pour éviter les "magic numbers" (16 éparpillés
  // dans le code sans explication).
  tileSize: 16,

  // Dimensions de la map en nombre de tiles.
  // mapWidth  : 50 colonnes → calcul de col = index % mapWidth
  // mapHeight : 35 lignes   → calcul de row = floor(index / mapWidth)
  // Aussi utilisés dans useMapDrag.ts pour calculer les limites du drag :
  // 50 × 16 × scale = largeur totale de la map en pixels
  mapWidth : 50,
  mapHeight: 35,

  // Getter JavaScript : exécute du code à chaque lecture de MAP_CONFIG.scale.
  // POURQUOI un getter plutôt qu'une valeur directe ?
  // Si on écrivait : scale: scaleRef.value
  // → valeur lue UNE SEULE FOIS à la déclaration → jamais mise à jour.
  // Avec "get scale() { return scaleRef.value }" :
  // → chaque lecture de MAP_CONFIG.scale retourne scaleRef.value ACTUEL
  // → toujours synchronisé avec le zoom courant.
  get scale() { return scaleRef.value },

  // Liste des GIDs Tiled correspondant à des parcelles cultivables.
  // GID 1030 = tile de terre brune où le joueur peut planter.
  // C'est un tableau (pas un seul nombre) pour permettre d'ajouter
  // d'autres types de tiles cultivables facilement dans le futur.
  // Utilisé dans useMap.ts :
  // MAP_CONFIG.cultivableGIDs.includes(gid) → true si cultivable
  cultivableGIDs: [1030],
}