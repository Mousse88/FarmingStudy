// Lance un timer qui s'exécute toutes les secondes. À chaque seconde, 
// il met à jour les frames de toutes les cultures en fonction du temps 
// écoulé depuis leur plantation. Il se nettoie automatiquement 
// quand le composant est détruit.

// ============================================================
// IMPORTS
// ============================================================

// ref()         : crée une variable réactive pour stocker l'identifiant du timer.
//                 On en a besoin pour pouvoir l'arrêter avec clearInterval().
// onUnmounted() : hook Vue appelé automatiquement quand le composant qui utilise
//                 ce composable (GameView.vue) est détruit.
//                 INDISPENSABLE pour nettoyer le timer et éviter les fuites mémoire.
import { ref, onUnmounted } from 'vue'

// Type Crop pour que TypeScript vérifie les paramètres de ce composable.
import type { Crop } from '@/types/Crop'


// ============================================================
// COMPOSABLE USEGAMETIMER
// ============================================================

// Gère le timer principal du jeu qui s'exécute toutes les secondes.
// À chaque "tick" (seconde), il :
// 1. Met à jour les frames visuelles de toutes les cultures (updateFrames)
// 2. Vérifie si des cultures sont prêtes à récolter (isReady)
//
// DESIGN PATTERN : ce composable reçoit des FONCTIONS en paramètres
// plutôt que d'importer useCrops directement.
// Avantage : couplage faible → useGameTimer ne dépend pas de useCrops.
// useGameTimer ne sait pas CE QU'IL FAUT FAIRE quand une culture est prête,
// il délègue cette décision à GameView.vue via le callback onReady.
//
// Paramètres :
// - crops        : référence réactive au tableau des cultures.
//                  Type { value: Crop[] } = structure d'un ref() Vue.
//                  On passe le ref directement (pas .value) pour avoir
//                  toujours la valeur la plus récente à chaque tick.
//
// - updateFrames : fonction de useCrops.ts qui recalcule currentFrame
//                  de chaque culture selon le temps écoulé depuis la plantation.
//                  () => void = prend aucun paramètre, ne retourne rien.
//
// - isReady      : fonction de useCrops.ts qui vérifie si une culture est prête.
//                  (crop: Crop) => boolean = prend un Crop, retourne un boolean.
//
// - onReady      : callback appelé quand une culture devient prête.
//                  Défini dans GameView.vue → peut afficher un message, jouer un son...
//                  Dans la version actuelle : () => {} (fonction vide, rien ne se passe)
export function useGameTimer(
  crops        : { value: Crop[] },
  updateFrames : () => void,
  isReady      : (crop: Crop) => boolean,
  onReady      : (crop: Crop) => void
) {

  // ============================================================
  // ÉTAT
  // ============================================================

  // Stocke l'identifiant retourné par setInterval().
  // number = timer actif | null = timer arrêté ou pas encore démarré.
  // On utilise ref() par convention Vue même si ce n'est pas
  // strictement nécessaire ici (timer n'est pas affiché dans le template).
  const timer = ref<number | null>(null)


  // ============================================================
  // DÉMARRER LE TIMER
  // ============================================================

  // Démarre le timer qui s'exécute toutes les 1000ms = 1 seconde.
  // Appelée dans GameView.vue → onMounted() APRÈS le chargement
  // des données LocalStorage pour éviter des conflits.
  function start() {

    // setInterval(fonction, délai) :
    // Exécute la fonction toutes les X millisecondes indéfiniment.
    // Retourne un identifiant numérique stocké dans timer.value
    // pour pouvoir arrêter le timer plus tard avec clearInterval().
    timer.value = setInterval(() => {

      // ÉTAPE 1 : recalcule currentFrame de toutes les cultures
      // selon le temps écoulé depuis leur plantation (plantedAt).
      // C'est ce qui fait "pousser" visuellement les cultures.
      updateFrames()

      // ÉTAPE 2 : vérifie chaque culture pour détecter les maturités.
      crops.value.forEach(crop => {

        // !crop.harvested : ignore les cultures déjà récoltées
        //                   (évite de notifier plusieurs fois)
        // isReady(crop)   : vérifie si currentFrame >= frameCount
        //                   (mis à jour par updateFrames() juste au-dessus)
        if (!crop.harvested && isReady(crop)) {

          // Appelle le callback fourni par GameView.vue.
          // GameView.vue décide quoi faire.
          // Actuellement : onReady = () => {} (rien ne se passe)
          onReady(crop)
        }
      })

    }, 1000) // s'exécute toutes les 1000ms = 1 seconde
  }


  // ============================================================
  // ARRÊTER LE TIMER
  // ============================================================

  function stop() {

    // On vérifie !== null (et non juste "if (timer.value)") car
    // l'identifiant 0 est un nombre valide en JavaScript.
    // "if (timer.value)" serait false si timer=0 → le timer
    // ne serait pas arrêté. "!== null" est plus rigoureux.
    if (timer.value !== null) {

      // clearInterval() arrête définitivement le setInterval.
      // Sans ça, le timer continuerait à s'exécuter indéfiniment
      // même après que le composant soit détruit → fuite mémoire.
      clearInterval(timer.value)

      // On remet à null pour indiquer que le timer est arrêté.
      timer.value = null
    }
  }


  // ============================================================
  // NETTOYAGE AUTOMATIQUE
  // ============================================================

  // onUnmounted() est appelé automatiquement par Vue quand GameView.vue
  // est détruit (navigation vers une autre page, fermeture de l'app...).
  //
  // POURQUOI c'est CRITIQUE :
  // Sans ce nettoyage, le setInterval continuerait de s'exécuter
  // toutes les secondes en arrière-plan même après la destruction
  // du composant. Cela causerait :
  // 1. Une FUITE MÉMOIRE (le composant ne peut pas être libéré)
  // 2. Des ERREURS JavaScript (on essaierait de mettre à jour
  //    des données d'un composant qui n'existe plus)
  onUnmounted(() => stop())


  // ============================================================
  // EXPOSITION
  // ============================================================

  // start() : appelé dans onMounted() de GameView.vue APRÈS
  //           le chargement des données LocalStorage
  // stop()  : peut être appelé manuellement si besoin
  //           (le nettoyage automatique via onUnmounted suffit généralement)
  return { start, stop }
}