# Ball Star (MesAppsEPS Élève)
Challenge XP pour les activités d'opposition : tennis de table, badminton, tennis, pickleball, padel, boxe française, lutte, judo.
L'élève enregistre ses matchs, gagne de l'expérience, monte de niveau (Bronze, Argent, Or, Platine, Diamant, Star) et débloque des avatars originaux avec les niveaux et des défis spéciaux.

Dépôt conseillé : `BallStar_Eleves` → https://vinztoc.github.io/BallStar_Eleves/

## Gain d'XP (réglable par le professeur dans Ball Star Prof)
| Source | Par défaut |
|---|---|
| Match joué | +10 XP |
| Victoire | +25 XP |
| Écart au score (victoire seulement) | ≥ 3 pts : +5 · ≥ 6 pts : +10 · ≥ 10 pts : +15 |
| Chaque bonus BallStar validé pendant le match (action motrice choisie avant le match) | +5 XP, 5 au maximum par match |

Niveaux : Bronze (0), Argent (500), Or (1000), Star (1500 XP), pensés pour un cycle d'au moins 16 séances. Chaque niveau débloque un avatar.

## Défis spéciaux : 3 étoiles chacun
La 1re étoile débloque l'avatar du défi, la 2e et la 3e s'affichent en haut à droite de l'avatar. Paliers par défaut (modifiables dans Ball Star Prof) :

| Défi (avatar) | ★ | ★★ | ★★★ |
|---|---|---|---|
| Série de feu (Combo) : victoires d'affilée | 4 | 7 | 10 |
| Tour du monde (Globe) : adversaires différents | 6 | 10 | 15 |
| Œil de lynx (Lynx) : bonus BallStar validés | 20 | 50 | 100 |
| Increvable (Turbo) : matchs joués | 15 | 35 | 60 |
| Rouleau compresseur (Titan) : victoires avec le plus gros bonus d'écart | 3 | 8 | 15 |
| Maîtrise totale (Zen) : matchs d'affilée avec au moins un bonus validé | 5 | 10 | 15 |

## Avatars légendaires (aura étoilée)
Débloqués avec le total d'étoiles de défis (sur 3 × nombre de défis ; 18 avec les 6 défis d'origine) : Comète (6), Éclipse (10), Galaxie (14), Supernova (18). 16 avatars d'origine (dont Givre — Platine — et Prisme — Diamant, v2.10), plus un avatar généré pour chaque défi ajouté par le professeur.

## Bonus BallStar
10 actions motrices par APSA (liste de référence « 50 actions motrices à valoriser en matchs-défis en EPS », complétée pour le tennis). Le professeur peut modifier les listes ou imposer un bonus dans Ball Star Prof.

## Installation
À l'ouverture, l'appli propose de s'installer si ce n'est pas déjà fait (bouton « Installer » sur Chrome, Edge et Android ; rappel « Partager → Sur l'écran d'accueil » sur iPhone et iPad). « Plus tard » la masque jusqu'à la prochaine ouverture.

## Deux façons d'enregistrer un match
- **📝 Match terminé** : on saisit le score et le nombre de bonus BallStar après le match.
- **👀 Observer en direct** : l'élève est **observateur** d'un match entre deux camarades (il ne peut pas être l'un des joueurs). Il saisit les deux joueurs et le bonus BallStar de chacun, puis touche « +1 point » et « Bonus ! » pour chaque joueur. L'XP des joueurs et la sienne s'affichent en direct avec les animations. L'écran reste allumé, et un direct interrompu reprend à la réouverture.
- Le match observé **ne compte pas** dans les matchs de l'observateur : il apparaît dans son historique avec la mention « Observateur » et lui rapporte de l'XP d'observateur (+20 XP par match observé, +2 XP par bonus noté, 5 bonus maximum comptés par joueur ; réglable dans Ball Star Prof).
- **QR code** : à la fin du match, l'observateur affiche un QR code signé (réaffichable depuis son Bilan). Depuis la v1.9, le code est compact (environ 85 caractères, 37×37 modules au lieu de 77×77, marge blanche réglementaire) pour être lu par les appareils anciens ; les anciens codes restent acceptés. Chaque joueur le scanne dans son appli (Arène → 📷 Scanner un match observé, ou avec une photo du QR code) et le match s'ajoute à son historique avec son XP. Un QR code modifié ou déjà scanné est refusé.
- Si un joueur n'a pas scanné, Ball Star Prof lui attribue quand même le match en important le fichier de l'observateur.

## Arène
Boutons « 📜 Règles du jeu » (pop-up avec le barème, les niveaux et les paliers des défis) et « 📥 Importer les règles du prof ».

## Réglages : uniquement dans Ball Star Prof
- L'élève **ne peut pas modifier** le barème ni les observables : le bouton « Règles du jeu » de l'Arène les affiche en lecture seule.
- Le professeur règle le jeu dans **Ball Star Prof** (https://vinztoc.github.io/BallStar_Prof/) et exporte `BallStar_Reglages_<code>.xlsx`.
- L'élève l'importe depuis l'Arène. Un fichier modifié à la main est refusé (code de contrôle).
- Chaque match enregistre le code des réglages utilisés (colonne « Réglages »).
- De toute façon, Ball Star Prof recalcule l'XP avec les réglages du professeur.

## Envoi au professeur par l'ENT
Le Bilan (carte Sauvegarde) propose, sous le bouton d'export, un lien « Télécharger l'application NEO Pocket » (logo de l'ENT NEO, vers https://edifice.io/nos-produits/neo/neo-pocket/) pour envoyer le fichier de sauvegarde au professeur. L'envoi direct vers Nuage (v2.0 à v2.2) a été retiré en v2.3.

## Données (consignes du portail)
- Identification par `eleve-core.js` (nom, prénom, classe issus du portail MesAppsEPS Élève, sinon saisis par l'élève).
- Une ligne par match dans la feuille **ballstar** de la base locale « EPSEleves » : récupérée automatiquement par le portail.
- « Exporter mes données » : `NOM_Prenom_Classe_BallStar.xlsx` (colonnes Nom, Prénom, Classe + détail du match), importable dans MesAppsEPS Prof.
- « Effacer mes données » : avertissement avec proposition d'exporter d'abord.
- Toute la progression est recalculée à partir des matchs : réimporter une sauvegarde dans le portail restaure XP, niveau et avatars.

## Mise à jour
`APP_VERSION` dans `version.js` et `VERSION` dans `sw.js`. Fonctionne hors ligne (PWA).
`eps-core.js` et `eleve-core.js` sont des copies de celles du portail : les recopier si le portail évolue. `bs-rules.js` doit rester identique à celui de BallStar_Prof.

## Ajout au portail
Dans `apps.json` du dépôt `MesAppsEPS_Eleve`, ajouter (et copier `icons/icon-192-BallStar.png` dans `icons/` du portail) :
```json
{"id":"ballstar","nom":"Ball Star","desc":"Challenge XP en raquettes et combat : gagne des niveaux et débloque des avatars","url":"https://vinztoc.github.io/BallStar_Eleves/","icon":"icons/icon-192-BallStar.png","emoji":"⭐","couleur":"#ffe14a,#8f5bff","categorie":"Performances"}
```

## Bibliothèques incluses (dossier `lib/`)
- `qrcode.js` : QR Code Generator for JavaScript, Kazuhiko Arase, licence MIT.
- `jsQR.js` : lecture de QR codes, Cosmo Wolfe, licence Apache-2.0.

## Compatibilité des fichiers de réglages (v2.2 élève / v1.7 prof)
- Le code de contrôle « R2 » est calculé sur le contenu du fichier : un fichier de réglages reste valable d'une version à l'autre.
- Le fichier contient aussi l'ancien code, pour les applis élèves pas encore mises à jour.
- Les deux applis utilisent désormais la dernière version dès qu'il y a du réseau (service worker « réseau d'abord »).

## Échanges par QR code avec Ball Star Prof (v2.4, comme les autres applis)
- **Réglages du prof → élève** : Arène → « 📥 Importer les règles du prof » → « 📷 Scanner le QR du prof » (caméra, photo ou code collé). QR « EPS-BS1 » : seules les différences avec les réglages par défaut voyagent. Le fichier .xlsx reste possible.
- **Bilan de séance → prof** : Bilan → « 📱 Envoyer mon bilan au prof (QR code) ». QR « EPS-BB1 » : matchs et matchs observés de la date choisie, découpés en plusieurs QR peu denses (≈ 57×57 modules au plus) si la séance est chargée ; code texte à copier si le prof n'a pas de caméra. L'XP n'est pas transmise : le prof la recalcule.
- Fichiers : `bs-qr.js` (identique dans BallStar_Prof), `lib/qr-tools.js` (outil QR commun aux applis EPS).

## Corriger un match terminé (v2.5)
- Match joué (saisi après coup ou reçu par QR) : « ✏️ Modifier » (Arène ou Bilan) → adversaire, score, bonus validés ; l'XP est recalculée, la ligne est marquée « corrigé » (colonne « Modifié »).
- Match observé : « 🔴 Rouvrir » remet l'écran du direct avec le score et les bonus enregistrés ; « Fin du match » enregistre la correction (même identifiant de match) et réaffiche le QR. « 📱 QR code » le repropose sans rien changer.
- Un joueur qui rescanne le QR d'un match corrigé voit « avant / maintenant » et met à jour son match.

## Importer une sauvegarde (v2.6)
Bilan → « 📂 Importer une sauvegarde (.xlsx ou .json) » :
- `.xlsx` : fichier exporté par Ball Star (`NOM_Prenom_Classe_BallStar.xlsx`) ou fichier complet de MesAppsEPS Élève (feuille « ballstar ») ;
- `.json` : sauvegarde complète du portail MesAppsEPS Élève (format `EPSEleves-sauvegarde-complete`).
Seuls les matchs Ball Star sont repris, ajoutés à l'historique sans doublon (la version corrigée la plus récente l'emporte). Si personne n'est identifié, l'élève de la sauvegarde l'est ; si c'est un autre élève, l'appli demande : importer dans ma fiche ou passer sur cet élève.

## Sauvegarde de la progression (v2.7)
- « 💾 Sauvegarder ma progression » remplace l'export .xlsx : fichier `NOM_Prenom_Classe_BallStar_AAAA-MM-JJ.json` (format `BallStar-progression` : matchs et matchs observés, règles du prof signées, avatar choisi). Sur iPhone / iPad (appli installée), passe par la feuille de partage.
- « 📂 Restaurer une sauvegarde » : relit ce fichier (reconnu par son contenu, même si son nom a changé), la sauvegarde complète du portail (.json) ou un ancien fichier .xlsx ; ajout sans doublon ; les règles du prof sont reprises si l'appareil est encore sur les règles par défaut.
- Pour le professeur : bilan par QR code. Les matchs restent aussi enregistrés dans la base du portail MesAppsEPS Élève (son export .xlsx est inchangé).

## Match au temps (v2.8)
Nouveau match → « Format du match » : 🎯 Au score ou ⏱️ Au temps (v2.9). Au score : score à atteindre réglable (− / + ou saisie ; vide = libre) ; en direct, dès qu'un joueur l'atteint, l'appli sonne et propose « 🏁 Fin du match ». Au temps : ⏳ minuteur programmable (minutes + secondes, 10 s à 90 min ; il sonne, vibre et affiche « Temps écoulé ! ») — plus de chronomètre. Durée et score à atteindre sont mémorisés pour le match suivant. Le minuteur s'affiche dans « Après le match » (saisie) et sur l'écran du direct (observateur), avec Démarrer / Pause / Remettre à zéro ; il continue après un rechargement. Colonnes enregistrées : Format, Chrono, Durée prévue (min), Temps joué, Score à atteindre.
