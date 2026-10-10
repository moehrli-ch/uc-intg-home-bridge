# Home Bridge for Remote 3 – Installation

*Non officiel – pas réalisé par Unfolded Circle, non certifié HomeKit. Statut : bêta.*

Amène les activités, macros et interrupteurs de votre télécommande dans **Apple Maison** – pilotables avec Siri, l'app Maison et des automatisations, dans les deux sens. Exemple : **pause → lumière allumée**, pour un chemin éclairé vers les toilettes.

## Prérequis
- Unfolded Circle Remote 3 (testée) ou Remote Two (pas encore testée)
- iPhone avec l'**app Maison** ; pour les automatisations un **concentrateur** (Apple TV ou HomePod)
- Le **PIN du configurateur web** de la télécommande

## Installation
1. Télécharger `remote_home_bridge-v<version>-aarch64.tar.gz` sous **Releases** : https://github.com/moehrli-ch/uc-intg-home-bridge/releases
2. Configurateur web → **Intégrations → Ajouter → Installer une intégration personnalisée** → choisir le fichier.
3. Terminer la configuration avec **Suivant** – elle affiche le code d'appairage et l'adresse de la page de réglages Home Bridge. Les mises à jour viennent automatiquement de GitHub (préréglé).

## Associer à Apple Maison (une fois)
1. iPhone : app Maison → **+ → Ajouter un accessoire** → scanner le **code QR**. Il s'affiche dans la configuration sur la télécommande et sur la **page de réglages Home Bridge** (`http://<IP de votre télécommande>:9561` – la même adresse que le configurateur web de la télécommande, avec `:9561`), rubrique **Appairage**.
2. « Accessoire non certifié » → **Ajouter quand même** → choisir une pièce → Terminé.

## Choisir les fonctions
Page de réglages Home Bridge → **Réglages** → saisir le **PIN du configurateur web** (code chiffré, affiché sur la télécommande sous Réglages → Configurateur web) → **Connecter à la télécommande** (une fois, le PIN n'est pas enregistré). Puis cocher activités, macros et interrupteurs sous **Fonctions** → **Tout enregistrer**. Vos propres interrupteurs pour les touches se créent sous **Interrupteurs**.

## Mises à jour
Page de réglages Home Bridge → **Réglages** → **Installer la mise à jour** (ou sur la télécommande : intégration → lancer la configuration → cocher « Installer la mise à jour »). **Ne jamais réimporter** – sinon l'appairage avec Apple Maison est perdu.

## Signaler un problème
Page de réglages Home Bridge → **Réglages** → enregistrer **Diagnostic pour rapport de bug** (sans données d'appairage, code, PIN, clé ni adresses IP), ouvrir une issue sur GitHub et joindre le fichier.
