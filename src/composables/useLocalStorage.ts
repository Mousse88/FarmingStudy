// S'occupe de sauvegarder et recharger la progression du joueur dans 
// le navigateur. Les cultures en cours, les quantités de graines 
// et les ressources récoltées sont sauvegardées en JSON. 
// Elles sont rechargées au prochain lancement du jeu.

// ============================================================
// IMPORTS
// ============================================================

// Types uniquement pour la vérification TypeScript.
// "import type" = effacé à la compilation, aucun impact sur le bundle.
// Crop             : structure d'une culture en cours
// InventorySlot    : structure d'un slot d'inventaire
// HarvestedResource: structure d'une ressource récoltée
import type { Crop } from '@/types/Crop'
import type { InventorySlot, HarvestedResource } from '@/types/Inventory'


// ============================================================
// CLÉS DE STOCKAGE LOCALSTORAGE
// ============================================================

// On centralise les noms des clés dans un objet constant.
// Avantages :
// 1. Si on veut changer un nom de clé → une seule modification ici
//    → répercutée automatiquement partout dans le code
// 2. Évite les fautes de frappe : écrire KEYS.crops est plus sûr
//    que réécrire 'farming_crops' à chaque fois
//
// Le préfixe 'farming_' est important car le LocalStorage est partagé
// par tous les sites sur le même domaine. Sans préfixe, une clé 'crops'
// pourrait entrer en conflit avec une autre application sur le même serveur.
const KEYS = {
  crops    : 'farming_crops',     // clé pour les cultures en cours
  inventory: 'farming_inventory', // clé pour les slots de l'inventaire
  resources: 'farming_resources', // clé pour les ressources récoltées
}


// ============================================================
// COMPOSABLE USELOCALSTORAGE
// ============================================================

// Gère la PERSISTANCE des données du jeu dans le LocalStorage.
//
// QU'EST-CE QUE LE LOCALSTORAGE ?
// C'est un stockage clé-valeur intégré dans le navigateur.
// Les données persistent même après fermeture de l'onglet/navigateur.
// Accessible via l'objet global "localStorage".
//
// LIMITATION IMPORTANTE : le LocalStorage ne stocke que des STRINGS.
// On ne peut pas y stocker directement des objets JavaScript.
// Solution :
// → JSON.stringify() pour convertir objet → string avant de sauvegarder
// → JSON.parse()     pour reconvertir string → objet lors du chargement
//
// Exemple :
// Objet  : [{ id: "5-10", seedId: "corn", col: 5, row: 10, ... }]
// String : '[{"id":"5-10","seedId":"corn","col":5,"row":10,...}]'
export function useLocalStorage() {

  // ============================================================
  // CULTURES
  // ============================================================

  // Sauvegarde le tableau des cultures dans le LocalStorage.
  // Appelée depuis GameView.vue via saveGame() quand le joueur
  // clique sur "Sauvegarder" dans GameMenu.vue.
  function saveCrops(crops: Crop[]) {

    // localStorage.setItem(clé, valeur) :
    // Stocke une paire clé-valeur dans le LocalStorage.
    // Si la clé existe déjà, la valeur est ÉCRASÉE.
    // JSON.stringify(crops) : convertit le tableau d'objets Crop en string JSON.
    localStorage.setItem(KEYS.crops, JSON.stringify(crops))
  }

  // Charge les cultures depuis le LocalStorage.
  // Appelée dans GameView.vue → onMounted() au démarrage du jeu.
  // Retourne le tableau chargé, ou [] si aucune donnée sauvegardée.
  function loadCrops(): Crop[] {

    // localStorage.getItem(clé) :
    // Retourne la valeur associée à la clé, ou NULL si la clé n'existe pas
    // (première visite ou après clearAll()).
    const data = localStorage.getItem(KEYS.crops)

    // Opérateur ternaire : condition ? valeurSiVrai : valeurSiFaux
    // Si data est non-null → JSON.parse() reconvertit la string en tableau
    // Si data est null     → on retourne un tableau vide []
    return data ? JSON.parse(data) : []
  }


  // ============================================================
  // INVENTAIRE
  // ============================================================

  // Sauvegarde les slots d'inventaire (quantités de graines actuelles).
  function saveInventory(slots: InventorySlot[]) {
    localStorage.setItem(KEYS.inventory, JSON.stringify(slots))
  }

  // Charge l'inventaire. Retourne [] si aucune donnée.
  // GameView.vue vérifie si le tableau est non-vide avant d'appliquer :
  // if (savedInventory.length) slots.value = savedInventory
  function loadInventory(): InventorySlot[] {
    const data = localStorage.getItem(KEYS.inventory)
    return data ? JSON.parse(data) : []
  }


  // ============================================================
  // RESSOURCES RÉCOLTÉES
  // ============================================================

  // Sauvegarde le tableau des ressources récoltées par le joueur.
  function saveResources(resources: HarvestedResource[]) {
    localStorage.setItem(KEYS.resources, JSON.stringify(resources))
  }

  // Charge les ressources récoltées. Retourne [] si aucune donnée.
  function loadResources(): HarvestedResource[] {
    const data = localStorage.getItem(KEYS.resources)
    return data ? JSON.parse(data) : []
  }


  // ============================================================
  // RÉINITIALISATION
  // ============================================================

  // Supprime TOUTES les données sauvegardées du LocalStorage.
  // Appelée dans GameView.vue → resetGame() :
  // resetInventory() → remet l'état Vue à zéro
  // clearAll()       → supprime les données persistées
  //
  // Si on ne faisait que resetInventory() sans clearAll(),
  // les anciennes données seraient rechargées au prochain démarrage.
  function clearAll() {

    // localStorage.removeItem() : supprime UNE clé spécifique.
    // On préfère removeItem() à localStorage.clear() qui supprimerait
    // TOUTES les clés du LocalStorage, y compris celles d'autres
    // applications sur le même domaine → plus sûr.
    localStorage.removeItem(KEYS.crops)
    localStorage.removeItem(KEYS.inventory)
    localStorage.removeItem(KEYS.resources)
  }


  // ============================================================
  // EXPOSITION
  // ============================================================

  // On retourne toutes les fonctions pour que GameView.vue puisse les utiliser.
  // GameView.vue destructure ce retour :
  // const { saveCrops, loadCrops, ..., clearAll } = useLocalStorage()
  return {
    saveCrops,      // sauvegarde les cultures
    loadCrops,      // charge les cultures
    saveInventory,  // sauvegarde les slots d'inventaire
    loadInventory,  // charge les slots d'inventaire
    saveResources,  // sauvegarde les ressources récoltées
    loadResources,  // charge les ressources récoltées
    clearAll,       // supprime toutes les données sauvegardées
  }
}