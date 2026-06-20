// Permet au joueur de déplacer la map en glissant avec
// la souris ou le doigt. Il calcule le décalage à appliquer à la map,
// empêche de la faire sortir de l'écran, et distingue un simple clic
// d'un glissement pour ne pas déclencher une action de jeu pendant un drag.

// ============================================================
// IMPORTS
// ============================================================

// ref() : crée des variables réactives pour offsetX et offsetY.
// Quand ils changent → GameView.vue met à jour le transform CSS
// du .map-container → la map se déplace visuellement.
import { ref } from 'vue'

// scaleRef : zoom actuel de la map.
// Utilisé dans getMinX/getMinY pour calculer les limites du drag :
// plus le zoom est grand → plus la map est grande → plus on peut se déplacer.
import { scaleRef } from '@/data/mapConfig'


// ============================================================
// COMPOSABLE USEMAPDRAG
// ============================================================

export function useMapDrag() {

  // ============================================================
  // ÉTAT RÉACTIF
  // ============================================================

  // offsetX et offsetY = LE RÉSULTAT FINAL qu'on cherche à calculer.
  // C'est le décalage actuel de la map en pixels, affiché à l'écran.
  // Appliqués dans GameView.vue via :
  // transform: `translate(${offsetX}px, ${offsetY}px)`
  // → déplace visuellement TOUTE la map (tiles + cultures + overlays)
  //
  // Valeurs NÉGATIVES uniquement :
  // offsetX = 0   → map alignée à gauche (position initiale, AU DÉPART)
  // offsetX = -80 → map décalée de 80px vers la gauche
  // offsetX > 0   → IMPOSSIBLE (bloqué par clamp, voir plus bas)
  //
  // ON PART D'ICI : offsetX = 0 et offsetY = 0 (map non bougée).
  const offsetX = ref(0)
  const offsetY = ref(0)


  // ============================================================
  // VARIABLES INTERNES (non réactives)
  // ============================================================

  // Variables JavaScript classiques (pas des ref()).
  // Elles servent de MÉMOIRE TEMPORAIRE pendant le glissement,
  // mais ne sont jamais affichées directement à l'écran
  // → pas besoin d'être réactives.

  // true si le bouton souris/doigt est actuellement pressé.
  // Sert d'interrupteur : "est-ce qu'on doit écouter les mouvements ?"
  let isDragging = false

  // true si le joueur a bougé de plus de 10px depuis le clic initial.
  // Sert à savoir, À LA FIN, si c'était un CLIC ou un VRAI GLISSEMENT.
  let hasMoved = false

  // Position de la souris/doigt AU MOMENT OÙ LE CLIC A COMMENCÉ.
  // C'est le POINT DE DÉPART du calcul de déplacement.
  let startX = 0
  let startY = 0

  // Position de la map (offsetX/offsetY) AU MOMENT OÙ LE CLIC A COMMENCÉ.
  // INDISPENSABLE : sans cette mémoire, on ne saurait pas d'où repartir
  // pour calculer où la map doit aller pendant le glissement.
  let startOffsetX = 0
  let startOffsetY = 0


  // ============================================================
  // FONCTIONS UTILITAIRES
  // ============================================================

  // BUT : empêcher la map de sortir de l'écran (zone vide visible).
  //
  // clamp() prend 3 nombres :
  // - value : où le joueur VOUDRAIT amener la map (calcul brut, pas encore vérifié)
  // - min   : la position la plus à GAUCHE que la map peut atteindre
  // - max   : la position la plus à DROITE que la map peut atteindre (toujours 0 ici)
  //
  // ON PART de "value" (une position calculée librement, qui peut être
  // n'importe quel nombre, même hors limites) ET ON ARRIVE à une position
  // FORCÉMENT comprise entre min et max.
  //
  // Exemples concrets (map 2000px, écran 1920px → minX=-80px) :
  // clamp(150, -80, 0)  → 0   (value trop grand → on le ramène au max=0)
  // clamp(-200, -80, 0) → -80 (value trop petit → on le ramène au min=-80)
  // clamp(-40, -80, 0)  → -40 (value déjà dans la plage → on le garde tel quel)
  function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value))
  }

  // Calcule le décalage X MINIMUM autorisé (la valeur la plus négative possible).
  // C'est la position où le BORD DROIT de la map touche le BORD DROIT de l'écran
  // → la map ne peut pas aller plus loin vers la gauche après ça.
  //
  // window.innerWidth = largeur de la fenêtre du navigateur en pixels
  // 50 × 16 × scale  = largeur totale de la map en pixels
  //   50 = nombre de tiles en largeur sur la map
  //   16 = taille d'une tile en pixels
  //   scale = zoom actuel
  //
  // Exemple scale=2.5 : map = 50×16×2.5 = 2000px
  // Écran 1920px : minX = Math.min(0, 1920-2000) = Math.min(0, -80) = -80px
  function getMinX(): number { return Math.min(0, window.innerWidth  - 50 * 16 * scaleRef.value) }

  // Même principe pour l'axe vertical.
  // La map fait 35 tiles × 16px × scale de haut.
  function getMinY(): number { return Math.min(0, window.innerHeight - 35 * 16 * scaleRef.value) }


  // ============================================================
  // LOGIQUE COMMUNE DRAG (SOURIS ET TACTILE)
  // ============================================================

  // Ces 3 fonctions sont LE CŒUR du système de glissement.
  // Elles sont appelées À LA FOIS par les handlers souris ET tactile
  // → on évite d'écrire deux fois la même logique.

  // ÉTAPE 1 DU GLISSEMENT : appelée quand le joueur APPUIE sur le bouton
  // souris OU pose le doigt sur l'écran.
  // ON PART D'ICI : c'est le tout début d'un geste de glissement.
  function startDrag(clientX: number, clientY: number): void {
    isDragging   = true  // on commence à "écouter" les mouvements
    hasMoved     = false // on réinitialise : pas encore bougé

    // On prend une "photo" de la position du clic.
    // C'est notre POINT DE RÉFÉRENCE pour tous les calculs suivants.
    startX = clientX
    startY = clientY

    // On prend aussi une "photo" de la position ACTUELLE de la map.
    // Exemple : si la map était déjà décalée de -30px, on mémorise -30.
    startOffsetX = offsetX.value
    startOffsetY = offsetY.value
  }

  // ÉTAPE 2 DU GLISSEMENT : appelée à CHAQUE petit mouvement de la souris/doigt
  // PENDANT que le bouton est maintenu enfoncé.
  // ON ARRIVE ICI : c'est ici qu'on calcule le RÉSULTAT FINAL (offsetX/offsetY).
  function moveDrag(clientX: number, clientY: number): void {

    // Si le joueur n'a même pas cliqué → on ne fait rien.
    // (évite de réagir à un simple mouvement de souris sans clic)
    if (!isDragging) return

    // dx = de combien de pixels la souris a bougé HORIZONTALEMENT
    //      depuis le DÉBUT du clic (pas depuis le dernier mouvement).
    // dy = pareil mais VERTICALEMENT.
    //
    // Exemple : le clic a commencé à startX=500.
    // La souris est maintenant à clientX=550.
    // dx = 550 - 500 = 50 → la souris a bougé de 50px vers la droite
    //                        DEPUIS LE DÉBUT du clic.
    const dx = clientX - startX
    const dy = clientY - startY

    // On vérifie si ce mouvement dépasse 10px (dans n'importe quelle direction).
    // Math.abs() = valeur absolue → on ignore si c'est + ou -, on regarde
    // juste l'AMPLEUR du mouvement.
    //
    // POURQUOI ce seuil de 10px ?
    // Quand le joueur clique rapidement pour planter une graine, sa main
    // tremble légèrement → la souris bouge de 1, 2, 3 pixels SANS QUE
    // CE SOIT UN VRAI GLISSEMENT. Le seuil de 10px filtre ces faux positifs.
    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {

      // Le mouvement est suffisant → on confirme : c'est un VRAI glissement,
      // pas un simple clic. Cette info servira plus tard dans wasClick().
      hasMoved = true

      // C'EST ICI QU'ON CALCULE LE RÉSULTAT FINAL.
      //
      // Nouvel offset = position de départ de la map + déplacement effectué.
      //
      // Exemple : startOffsetX = -30 (map était déjà décalée de 30px)
      //           dx = 50 (souris a bougé de 50px vers la droite)
      //           → nouvel offset SOUHAITÉ = -30 + 50 = 20
      //
      // POURQUOI startOffsetX + dx et PAS offsetX.value + dx ?
      // dx est TOUJOURS calculé depuis startX (le tout début du clic).
      // Si on ajoutait dx à offsetX.value à chaque appel de moveDrag(),
      // on ajouterait le MÊME dx plusieurs fois → la map irait beaucoup
      // trop loin, beaucoup trop vite. En partant TOUJOURS de startOffsetX,
      // le calcul reste cohérent peu importe combien de fois moveDrag()
      // est appelée pendant le glissement.
      //
      // ENFIN, clamp() VÉRIFIE que ce résultat souhaité (-30+50=20 dans
      // l'exemple) ne dépasse pas les limites autorisées (getMinX() et 0).
      // Si 20 dépasse le maximum 0 → clamp() le ramène à 0.
      // C'est LE RÉSULTAT FINAL qui est stocké dans offsetX.value,
      // donc affiché à l'écran via le transform CSS dans GameView.vue.
      offsetX.value = clamp(startOffsetX + dx, getMinX(), 0)
      offsetY.value = clamp(startOffsetY + dy, getMinY(), 0)
    }
  }

  // ÉTAPE 3 DU GLISSEMENT : appelée quand le joueur RELÂCHE le bouton
  // souris ou lève le doigt. On arrête simplement d'écouter les mouvements.
  function stopDrag(): void { isDragging = false }


  // ============================================================
  // HANDLERS SOURIS
  // ============================================================

  // Ces 3 fonctions sont branchées sur les événements souris dans
  // le template de GameView.vue :
  // @mousedown="onMouseDown"  → quand le bouton est pressé
  // @mousemove="onMouseMove"  → quand la souris bouge
  // @mouseup="onMouseUp"      → quand le bouton est relâché
  // @mouseleave="onMouseUp"   → quand la souris quitte la fenêtre
  //
  // Leur SEUL rôle : extraire clientX/clientY depuis l'objet "event"
  // fourni automatiquement par le navigateur, et transmettre ces
  // coordonnées aux fonctions génériques startDrag/moveDrag/stopDrag.
  function onMouseDown(event: MouseEvent): void { startDrag(event.clientX, event.clientY) }
  function onMouseMove(event: MouseEvent): void { moveDrag(event.clientX, event.clientY) }
  function onMouseUp(): void { stopDrag() }


  // ============================================================
  // HANDLERS TACTILES (mobile/tablette)
  // ============================================================

  // Même rôle que les handlers souris, mais pour les écrans tactiles.
  // Branchés dans GameView.vue :
  // @touchstart.passive="onTouchStart"
  // @touchmove.passive="onTouchMove"
  // @touchend="onTouchEnd"
  //
  // DIFFÉRENCE avec la souris : un événement tactile peut contenir
  // PLUSIEURS doigts à la fois (event.touches). On ne s'intéresse
  // qu'au PREMIER doigt posé via .item(0).
  //
  // .item(0) retourne null s'il n'y a aucun doigt → on vérifie
  // "if (!touch) return" pour éviter une erreur si ça arrive.
  function onTouchStart(event: TouchEvent): void {
    const touch = event.touches.item(0)
    if (!touch) return
    startDrag(touch.clientX, touch.clientY)
  }

  function onTouchMove(event: TouchEvent): void {
    const touch = event.touches.item(0)
    if (!touch) return
    moveDrag(touch.clientX, touch.clientY)
  }

  function onTouchEnd(): void { stopDrag() }


  // ============================================================
  // DISTINCTION CLIC / DRAG
  // ============================================================

  // ON ARRIVE ICI APRÈS le glissement (ou le clic) terminé.
  // Cette fonction répond à la question : "était-ce un simple clic
  // (pour planter/récolter) ou un vrai glissement de la map ?"
  //
  // Utilisée dans GameView.vue → handleTileClick() :
  // if (!wasClick()) return → si c'était un drag, on NE PLANTE PAS,
  // on N'EXÉCUTE PAS l'action de jeu.
  //
  // hasMoved a été mis à jour dans moveDrag() :
  // - resté à false → le mouvement n'a jamais dépassé 10px → c'était un CLIC
  // - passé à true  → le mouvement a dépassé 10px au moins une fois → DRAG
  function wasClick(): boolean { return !hasMoved }


  // ============================================================
  // EXPOSITION
  // ============================================================

  // On retourne tout ce dont GameView.vue a besoin pour brancher
  // ce composable sur son template et utiliser le résultat final.
  return {
    offsetX,      // LE RÉSULTAT : décalage X de la map → utilisé dans le transform CSS
    offsetY,      // LE RÉSULTAT : décalage Y de la map → utilisé dans le transform CSS
    onMouseDown,  // à brancher sur @mousedown
    onMouseMove,  // à brancher sur @mousemove
    onMouseUp,    // à brancher sur @mouseup et @mouseleave
    onTouchStart, // à brancher sur @touchstart
    onTouchMove,  // à brancher sur @touchmove
    onTouchEnd,   // à brancher sur @touchend
    wasClick,     // à appeler dans handleTileClick pour savoir si on doit agir
  }
}