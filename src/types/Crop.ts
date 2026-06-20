// Définit la structure d'une culture en cours : sa position sur la map, 
// la graine plantée, le moment de plantation et la frame actuelle. 
// TypeScript l'utilise partout où on manipule des cultures.

// ============================================================
// INTERFACE CROP
// ============================================================

// Définit la structure TypeScript d'UNE CULTURE EN COURS sur la map.
// Représente l'ÉTAT DYNAMIQUE d'une culture : ses données changent
// pendant le jeu (currentFrame augmente, harvested peut passer à true...).
//
// DIFFÉRENCE avec CropCatalogItem (dans data/cropCatalog.ts) :
// - Crop           = état d'une culture EN COURS → données dynamiques
//                    (position, frame actuelle, timestamp de plantation...)
// - CropCatalogItem = données STATIQUES d'un type de culture → ne change jamais
//                    (frames du spritesheet, tileHeight, growthTime...)
//
// Cette interface est utilisée dans :
// - useCrops.ts      : plant() crée des Crop, harvest() les supprime,
//                      updateFrames() modifie currentFrame toutes les secondes
// - useGameTimer.ts  : parcourt crops pour détecter les cultures mûres
// - useLocalStorage.ts: saveCrops/loadCrops persistent le tableau en JSON
// - Crop.vue         : reçoit un Crop en prop et l'affiche sur la map
// - CropField.vue    : itère sur le tableau de Crop via v-for
// - GameView.vue     : orchestre tout, passe les crops aux composants enfants
// - Tiles.vue        : reçoit la culture d'une case en prop (crop: Crop | undefined)
//
// "export interface" : exportée pour être importable depuis d'autres fichiers :
// import type { Crop } from '@/types/Crop'
export interface Crop {

  // Identifiant UNIQUE de cette culture.
  // Format : `${col}-${row}` → exemple : "12-8"
  // Construit dans useCrops.ts → plant().
  // Garantit l'unicité car deux cultures ne peuvent pas être sur la même case
  // (vérification avec .some() dans plant() avant de créer la culture).
  // Utilisé comme :key dans CropField.vue (v-for) pour que Vue
  // identifie chaque culture individuellement → mises à jour optimisées.
  id: string

  // Référence à la graine plantée.
  // Correspond à l'id d'un CropCatalogItem dans cropCatalog.ts.
  // Exemple : 'corn', 'tomato', 'carrot', 'salad', 'pepper'
  //
  // Utilisé dans :
  // - useCrops.ts : getCropById(crop.seedId) → pour récupérer growthTime et growthFrames
  // - Crop.vue    : getCropById(crop.seedId) → pour le rendu visuel
  // - GameView.vue: addResource(harvested.seedId) → pour ajouter les graines récoltées
  seedId: string

  // Position HORIZONTALE de la culture sur la map (numéro de colonne).
  // col 0 = première colonne à gauche, col 49 = dernière (map de 50 tiles).
  //
  // Utilisé dans :
  // - useCrops.ts : vérification de case occupée + recherche de culture
  //                 crops.some(c => c.col === col && c.row === row)
  // - Crop.vue    : left = crop.col × tileSize × scale + 'px'
  col: number

  // Position VERTICALE de la culture sur la map (numéro de ligne).
  // row 0 = première ligne en haut, row 34 = dernière (map de 35 tiles).
  //
  // Dans Crop.vue :
  // top = (crop.row × tileSize - extraHeight) × scale + 'px'
  // (avec correction extraHeight pour les sprites de 32px comme le maïs)
  row: number

  // Timestamp JavaScript du moment où la graine a été plantée.
  // Obtenu via Date.now() dans useCrops.ts → plant().
  // Date.now() = nombre de MILLISECONDES écoulées depuis le 01/01/1970.
  // Exemple : 1717000000000 (valeur typique en 2024)
  //
  // Utilisé dans updateFrames() pour calculer le temps écoulé :
  // elapsed = (Date.now() - crop.plantedAt) / 1000
  // → division par 1000 pour convertir millisecondes en secondes
  // → comparé à cropInfo.growthTime pour calculer la progression
  //
  // Sauvegardé dans le LocalStorage → au rechargement, le temps
  // écoulé PENDANT LA FERMETURE du jeu est automatiquement pris en compte.
  plantedAt: number

  // Étape visuelle actuelle de la croissance.
  // Mis à jour TOUTES LES SECONDES par updateFrames() dans useCrops.ts.
  //
  // Valeurs possibles :
  // 0 à growthFrames.length-1 → frames normales de croissance
  // growthFrames.length        → VALEUR SPÉCIALE "prêt à récolter"
  //
  // POURQUOI une valeur spéciale plutôt qu'un boolean "isReady" ?
  // currentFrame est dans crops (ref réactif) → quand il passe à frameCount,
  // Vue DÉTECTE le changement → isReady() retourne true → Crop.vue affiche
  // le harvestSprite AUTOMATIQUEMENT sans déclencher manuellement une mise à jour.
  // C'est le cœur du système de réactivité Vue dans ce projet.
  currentFrame: number

  // Indique si cette culture a déjà été récoltée.
  // En pratique les cultures sont SUPPRIMÉES du tableau lors de la récolte
  // (.splice() dans harvest()) → harvested reste toujours false dans le tableau.
  //
  // Ce champ est conservé pour :
  // 1. Cohérence de l'interface (prévu dès la conception)
  // 2. Sécurité dans useGameTimer.ts :
  //    if (!crop.harvested && isReady(crop)) → évite de notifier plusieurs fois
  // 3. Extension future (ex: historique des récoltes)
  harvested: boolean
}