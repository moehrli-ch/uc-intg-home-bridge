# Home Bridge for Remote 3 – Installation

*Non officiel – pas réalisé par Unfolded Circle, non certifié HomeKit. Statut : bêta.*

> ℹ️ **Selon le firmware, les menus et boutons peuvent s'appeler un peu autrement ou manquer.** Vérifié avec le firmware 2.8.4 et plus récent. Connu : la case « Mise à jour de l'intégration installée » n'existe qu'à partir de 2.9.3 ; sur écran étroit, « + Ajouter nouveau » n'est qu'un « + » ; le bouton s'appelle « Installer une intégration personnalisée » ou, sur un firmware plus ancien, « Installer un custom ». Un nom introuvable ? Noter le firmware (configurateur web → **Paramètres → Général → Mise à jour logicielle**) et l'indiquer dans l'issue.

Amène les activités, macros et interrupteurs de votre télécommande dans **Apple Maison** – pilotables avec Siri, l'app Maison et des automatisations, dans les deux sens. Exemple : **pause → lumière allumée**, pour un chemin éclairé vers les toilettes.

## Prérequis
- Unfolded Circle Remote 3 (testée) ou Remote Two (pas encore testée)
- iPhone avec l'**app Maison** ; pour les automatisations un **concentrateur** (Apple TV ou HomePod)
- Le **PIN du configurateur web** de la télécommande

## Installation
1. Télécharger `remote_home_bridge-v<version>-aarch64.tar.gz` sous **Releases** : https://github.com/moehrli-ch/uc-intg-home-bridge/releases
2. Configurateur web → **Intégrations → + Ajouter nouveau → Installer une intégration personnalisée** (ou « Installer un custom ») → choisir le fichier.
3. Terminer la configuration avec **Suivant** – elle affiche le code d'appairage et l'adresse de la page de réglages Home Bridge.

## Associer à Apple Maison (une fois)
1. iPhone : app Maison → **+ → Ajouter un accessoire** → scanner le **code QR**. Il s'affiche dans la configuration sur la télécommande et sur la **page de réglages Home Bridge** (`http://<IP de votre télécommande>:9561` – la même adresse que le configurateur web de la télécommande, avec `:9561`), rubrique **Appairage**.
2. « Accessoire non certifié » → **Ajouter quand même** → choisir une pièce → Terminé.

## Choisir les fonctions
Page de réglages Home Bridge → **Réglages** → saisir le **PIN du configurateur web** (code chiffré, affiché sur la télécommande sous Réglages → Configurateur web) → **Connecter à la télécommande** (une fois, le PIN n'est pas enregistré). Puis cocher activités, macros et interrupteurs sous **Fonctions** → **Tout enregistrer**. Vos propres interrupteurs pour les touches se créent sous **Interrupteurs**.

## Mises à jour
**Firmware de la télécommande 2.9.3 ou plus récent** (actuellement firmware bêta – configurateur web → **Paramètres → Général → Mise à jour logicielle → Mises à jour beta**) : configurateur web → **Intégrations → + Ajouter nouveau → Installer une intégration personnalisée** (ou « Installer un custom ») → choisir le nouveau paquet → cocher **« Mise à jour de l'intégration installée »**. Les réglages et l'appairage sont conservés.

**Firmware plus ancien** (sans cette case) : soit mettre d'abord à jour le firmware de la télécommande, **soit** supprimer l'intégration et la réinstaller. Il faut alors tout refaire : supprimer le pont dans l'app Maison (pont → réglages → Supprimer le pont), appairer à nouveau avec le code QR, choisir à nouveau interrupteurs et fonctions sur la page de réglages et recréer les automatisations dans l'app Maison.

Les mises à jour automatiques viendront quand le projet sera public.

## Signaler un problème
Page de réglages Home Bridge → **Réglages** → enregistrer **Diagnostic pour rapport de bug** (sans données d'appairage, code, PIN, clé ni adresses IP), ouvrir une issue sur GitHub et joindre le fichier.
