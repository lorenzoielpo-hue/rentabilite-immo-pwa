# Immo Clair

Application web installable pour comparer trois scénarios de location meublée ou de colocation en France. Aucun compte n'est nécessaire pour l'utiliser. Un projet actif et plusieurs sauvegardes nommées sont enregistrés localement, chacun avec ses trois scénarios.

## Cadrage de la première version mobile

Ce cadrage est une proposition à valider avant réalisation et lancement, pas une déclaration de compatibilité déjà vérifiée. La première version vise la **PWA existante**, accessible en HTTPS et ajoutable à l'écran d'accueil sur iOS et Android ; la publication dans les magasins d'applications n'est pas comprise. Les dates de réalisation et de lancement restent à estimer.

### Public et parcours indispensables

Le public cible est constitué de particuliers francophones qui étudient un investissement locatif en France, en location meublée ou en colocation, et souhaitent comparer leurs hypothèses depuis leur téléphone. L'outil fournit des estimations, pas un conseil financier, fiscal ou immobilier.

Parcours à couvrir sur les deux plateformes :

1. Ouvrir la PWA en ligne, l'ajouter à l'écran d'accueil et comprendre où les données sont conservées.
2. Saisir un bien et les hypothèses, puis comparer les trois scénarios et leurs résultats. La saisie manuelle reste possible si la lecture d'annonce échoue ; vérifier les données détectées avant application.
3. Consulter les détails, l'objectif de rendement et la simulation avancée à l'IS, en comprenant leurs limites.
4. Retrouver le projet actif après fermeture, sauvegarder une copie nommée, la recharger ou la supprimer après confirmation.
5. Après le premier chargement et le message « Mode hors ligne prêt », rouvrir l'application sans réseau, modifier une simulation et retrouver les données sur le même appareil.

### Périmètre

| Inclus dans la première version | Reporté ou exclu du lancement |
| --- | --- |
| PWA responsive, installation sur l'écran d'accueil, saisie et calculs hors ligne après chargement initial | Applications natives, publication App Store ou Google Play et fonctionnalités propres aux magasins |
| Saisie manuelle, lecture d'annonce par URL au mieux et détection depuis un texte collé, avec vérification par l'utilisateur | Import garanti depuis tous les sites, contournement de leurs restrictions et récupération hors ligne par URL |
| Trois scénarios, projections simples, objectif de rendement, message de négociation et simulation IS existants | Nouveaux régimes fiscaux, calcul LMNP, prévisions de marché ou conseil personnalisé |
| Projet actif et sauvegardes nommées dans le stockage local, sans compte | Comptes, synchronisation entre appareils, sauvegarde cloud et import/export de projets |

Le stockage peut être séparé entre navigateur et application installée et peut être effacé avec les données du navigateur ou la suppression de l'application. L'installation et le premier chargement nécessitent une connexion ; la lecture d'une URL d'annonce en nécessite toujours une.

### Appareils et versions visés

La matrice minimale de qualification proposée est la suivante ; les versions plus anciennes et les tablettes ne sont pas couvertes par cet engagement initial. Tester les deux modes navigateur et application ajoutée à l'écran d'accueil sur chaque plateforme, avec les versions effectivement relevées dans le compte rendu :

| Plateforme | Minimum visé | Appareils à qualifier |
| --- | --- | --- |
| iOS | iOS 16.4, Safari ; ainsi que la dernière version stable d'iOS disponible à la qualification | Un iPhone SE de 2e génération ou équivalent à petit écran et un iPhone récent |
| Android | Android 10, Chrome à jour ; ainsi que la dernière version stable d'Android disponible à la qualification | Un téléphone Android d'entrée ou milieu de gamme et un téléphone récent, dont au moins un écran de 360 px CSS de large |

Les combinaisons exactes appareil / OS / navigateur, leur disponibilité et la faisabilité des minima sont à confirmer par la personne responsable des tests. Une version non testée n'est pas réputée compatible.

### Critères de lancement et responsabilités

Le lancement est autorisé lorsque les éléments ci-dessous sont vérifiés sur la matrice retenue et consignés avec les versions testées, les anomalies et les décisions. Toute anomalie bloquant un parcours indispensable ou risquant de perdre ou d'altérer silencieusement les données ou les résultats bloque le lancement jusqu'à correction et nouvelle vérification.

- **Produit** : les parcours et le périmètre ci-dessus sont validés ; les limites des calculs, de l'import et du stockage local sont visibles et compréhensibles.
- **Développement** : le site est servi en HTTPS ; les calculs existants passent les tests automatisés (`node --test tests/*.test.mjs`) et les valeurs affichées sont cohérentes avec les hypothèses saisies.
- **Tests / recette** : sur chaque combinaison retenue, les cinq parcours indispensables réussissent, notamment installation, usage hors ligne après préparation, fermeture / réouverture et conservation des projets. Le retour en ligne et une mise à jour ne doivent pas effacer les données existantes. Vérifier également l'échec d'import URL et le repli manuel.
- **Tests / recette** : sur les petits écrans retenus, champs, boutons, résultats et messages d'erreur restent lisibles et utilisables au tactile, sans contenu indispensable inaccessible par défilement horizontal. Vérifier aussi la navigation au clavier et les libellés avec un lecteur d'écran sur chaque plateforme.
- **Exploitation** : l'hébergement HTTPS, la mise à jour de la PWA et un canal de signalement des problèmes sont prêts ; la procédure de retour à une version précédente préserve les données locales et a été vérifiée.

Le responsable **produit** valide le périmètre et décide du lancement ; le responsable **développement** livre et corrige ; le responsable **tests / recette** documente les résultats et les anomalies ; le responsable **exploitation** prépare l'hébergement, le suivi et le retour arrière. Ces rôles peuvent être cumulés ; leurs titulaires restent à désigner avant la recette. Les éventuelles dérogations sont documentées et approuvées par le responsable produit avant lancement, sans déroger au traitement des anomalies bloquantes.

## Utilisation sur iPhone et iPad

1. Une fois l'application publiée sur un site HTTPS, ouvrir son adresse dans **Safari**.
2. Toucher **Partager**, puis **Sur l'écran d'accueil**. Selon la version d'iOS ou d'iPadOS, vérifier que l'ouverture en application web est activée, puis toucher **Ajouter**.
3. Ouvrir Immo Clair depuis l'icône. Attendre le message « Mode hors ligne prêt » avant de couper Internet.

L'installation et le premier chargement demandent Internet. Les calculs et la saisie peuvent ensuite fonctionner hors ligne sur cet appareil, tant que le navigateur conserve les fichiers mis en cache. Lire une annonce par URL demande toujours une connexion.

Les données sont enregistrées dans le stockage local du navigateur : pas de synchronisation entre iPhone et iPad, ni de compte ou d'export. Le stockage de l'application ajoutée à l'écran d'accueil peut être séparé de celui de Safari. La suppression de l'application ou des données de navigation peut effacer les simulations ; conservez séparément les informations importantes.

## Analyser un bien

1. Dans **Le bien**, saisir le prix **net vendeur, hors frais d'agence**, et, si souhaité, le nom, la ville et la surface. Les annonces peuvent afficher un prix frais d'agence inclus : vérifier et saisir le montant net vendeur.
2. Le bouton **Lire** tente de récupérer les métadonnées publiques de l'URL directement depuis le navigateur, sans serveur intermédiaire. De nombreux sites, dont potentiellement Leboncoin, bloquent ce type de lecture ou chargent les données dynamiquement : l'import peut échouer ou être incomplet.
3. En cas d'échec, ouvrir l'annonce dans un autre onglet et copier son texte dans **Coller le texte d'une annonce**. Le détecteur cherche un prix et une surface uniques ; en cas d'ambiguïté, saisir la valeur manuellement. La lecture ou la saisie ne contourne pas les restrictions du site.
4. Vérifier les informations détectées avant de les appliquer : un prix importé exige une confirmation explicite qu'il est net vendeur. Dans **Les hypothèses**, compléter chaque scénario : le loyer est mensuel et **par chambre**. Pour une location meublée entière, choisir une chambre et saisir le loyer total. Saisir les frais d'agence en pourcentage du net vendeur.
5. Comparer les résultats et ouvrir les détails pour les projections sur 1, 5 et 10 ans.
6. Utiliser les curseurs ou saisir les valeurs précisément. Choisir un rendement cible brut ou net avant impôts dans le scénario actif : l'application calcule un prix maximal théorique et la négociation nécessaire. **Appliquer au scénario** remplace sa négociation uniquement, après vérification de l'apport.
7. Si une négociation est nécessaire, un message modifiable à copier est proposé à partir des hypothèses saisies. Il est généré localement, sans IA ni analyse du marché. Vérifier les montants et adapter le texte avant de l'envoyer.
8. Pour réutiliser toutes les hypothèses du scénario sélectionné, y compris les frais d'agence et l'objectif de rendement, choisir **Copier vers les deux autres scénarios** puis confirmer. Les données existantes des deux autres scénarios sont remplacées, mais leurs noms sont conservés. Vous pouvez ensuite les modifier indépendamment ; le bien reste commun aux trois scénarios.
9. Pour repartir de zéro, choisir **Réinitialiser tout le projet** puis confirmer. Les informations du bien sont effacées et les hypothèses initiales des trois scénarios rétablies. Les sauvegardes nommées sont conservées. Cette action est irréversible.
10. Dans **Simulation avancée**, compléter les hypothèses propres à chaque scénario et vérifier l'éligibilité au taux réduit d'IS. Les résultats portent sur une première année complète. Les hypothèses du bien et des scénarios sont partagées avec la simulation simple et enregistrées avec le projet.

## Mettre un projet de côté

Dans **Mes projets sauvegardés**, saisir un nom puis toucher **Sauvegarder le projet actuel**. Le bien et ses trois scénarios sont enregistrés ensemble. Sélectionner une sauvegarde la charge immédiatement ; choisir **Nouveau projet** réinitialise le bien et les scénarios avec leurs hypothèses initiales. Une confirmation protège les modifications non sauvegardées dans un projet nommé. Sauvegarder le projet actuel avant de le remplacer pour le conserver. Le bouton **Réinitialiser tout le projet** permet également de repartir de zéro.

Le projet affiché est enregistré automatiquement, mais une sauvegarde nommée est une copie : pour y conserver les modifications ultérieures, la sauvegarder à nouveau sous le même nom et confirmer son remplacement. Après un rechargement, le projet actif est restauré sous « Projet actuel », sans sélectionner automatiquement une sauvegarde nommée. Le bouton **Supprimer** efface uniquement la sauvegarde sélectionnée, après confirmation. La réinitialisation du projet affiché ne supprime pas les sauvegardes nommées.

Les sauvegardes restent sur le même appareil et dans le même espace de stockage (Safari ou application ajoutée à l'écran d'accueil). Elles ne sont ni synchronisées ni exportées : les supprimer, effacer les données de navigation ou supprimer l'application peut les faire disparaître. Conserver séparément les informations importantes.

Pour une ancienne simulation, confirmer que le prix enregistré est bien net vendeur. Les anciens frais d'agence non nuls, saisis en euros, restent affichés pour référence : renseigner leur taux dans chaque scénario avant de calculer. Ils ne sont pas convertis automatiquement.

Les champs numériques vides valent zéro, sans modifier la saisie affichée. Certains calculs exigent néanmoins une valeur positive : prix pour les rendements, durée pour un emprunt ou une base amortissable, et rendement cible pour calculer le prix maximum. Une valeur non numérique ou incohérente reste signalée. Pour un ancien montant d'agence non converti, saisir explicitement le taux, y compris zéro si souhaité.

## Hypothèses et limites

- Prix net vendeur négocié = prix net vendeur saisi × (1 − négociation). La négociation est une hypothèse saisie, pas une estimation du marché.
- Frais d'agence = prix net vendeur négocié × taux d'agence. Coût total = prix net vendeur négocié + frais d'acquisition estimés en pourcentage de ce prix + frais d'agence + travaux et ameublement. Le taux de frais d'acquisition s'applique ici au prix net vendeur négocié, hors frais d'agence. Les règles et la base réelles peuvent varier : vérifier le prix, les honoraires et leur prise en charge avec l'agence et demander une estimation au notaire.
- Emprunt = coût total − apport. Prêt amortissable à taux fixe et mensualités constantes. L'assurance annuelle est calculée sur le capital initial et reste constante jusqu'à l'échéance du prêt.
- Loyer potentiel = loyer par chambre × nombre de chambres × 12. Le rendement brut rapporte ce loyer au coût total, sans déduire la vacance ni les charges.
- Revenu net avant financement = loyer potentiel après vacance − charges annuelles saisies. Le rendement net avant impôts rapporte ce revenu au coût total.
- Cash-flow = revenu net avant financement − mensualités de prêt et assurance. Les flux cumulés supposent ces valeurs constantes ; le prêt et son assurance cessent à son échéance. Le capital restant dû est indiqué séparément.
- Prix net vendeur maximal pour un rendement cible = (revenu annuel retenu ÷ taux cible − travaux) ÷ (1 + taux de frais d'acquisition + taux de frais d'agence). Pour le brut, le revenu est le loyer potentiel ; pour le net, le revenu tient compte de la vacance et des charges saisies, mais pas des impôts ou du crédit. Le prix à viser est limité au prix net vendeur saisi et arrondi à l'euro inférieur si une négociation est nécessaire. Le taux de négociation appliqué est arrondi de manière à ne pas dépasser le prix cible. Ces résultats ne prédisent ni la valeur de marché ni l'acceptation d'une offre.

### Valeurs indicatives

À l'ouverture d'un nouveau projet et à sa réinitialisation, les frais d'acquisition sont estimés à 8 % pour l'ancien et, en sélectionnant « neuf », à 2,5 %. Le changement de type réinitialise ce taux, qui reste modifiable. Ce sont des approximations, non un calcul des droits réels : voir les [Notaires de France](https://www.notaires.fr/en/housing-tax-system/financing/cost-buying-house-conveyancing-fees).

Le taux nominal hors assurance est prérempli à 3,55 % jusqu'à 15 ans, 3,80 % de 16 à 20 ans et 3,90 % au-delà, d'après le [baromètre Meilleurtaux de décembre 2026](https://www.meilleurtaux.com/credit-immobilier/barometre-des-taux.html). Pour les durées hors 15, 20 et 25 ans, il s'agit d'une approximation par palier, pas d'un taux de marché mesuré. Le taux est réinitialisé lorsqu'on change la durée, puis modifiable manuellement. Aucun taux n'est actualisé automatiquement par Internet ; ces valeurs peuvent devenir obsolètes et dépendent du dossier. Les projets déjà enregistrés conservent leurs valeurs. Les autres hypothèses (dont assurance, vacance, frais de comptable, PNO et amortissement) sont des exemples à adapter, pas des données connues du bien.

### Simulation avancée à l'IS

Elle estime la **première année complète**, avec mise en location et début du prêt en début d'année et un exercice de 12 mois. Loyers après vacance − charges non récupérables (incluant PNO et comptable) − intérêts et assurance emprunteur − amortissements donnent le résultat fiscal estimé. Le remboursement du capital n'est pas déductible, mais est inclus dans le cash-flow. Ne pas saisir la PNO ou le comptable une seconde fois dans les autres charges.

L'amortissement est linéaire : prix net vendeur négocié hors part du terrain, divisé par la durée du bâtiment, plus la base amortissable saisie des travaux et meubles divisée par sa durée. Les frais d'acquisition et d'agence ne sont ni amortis ni déduits ; les travaux non inclus dans la base amortissable ne sont pas déduits. La ventilation et les durées sont des hypothèses simplifiées à valider avec un expert-comptable, non un plan comptable par composants.

Si l'éligibilité est sélectionnée, l'IS estimé est de 15 % sur les premiers 42 500 € de bénéfice et 25 % au-delà ; sinon, 25 % dès le premier euro. Le taux réduit suppose notamment un chiffre d'affaires HT ≤ 10 M€, un capital entièrement libéré et détenu à au moins 75 % par des personnes physiques (directement ou sous conditions via une société) : voir [Service Public Entreprendre](https://entreprendre.service-public.gouv.fr/vosdroits/F23575). L'application ne vérifie pas ces critères, n'intègre pas les autres activités de la société, les déficits antérieurs ni leur report, d'autres impôts, la distribution aux associés ou la revente. Un déficit de première année ne crée pas de crédit d'IS dans cette estimation.

La simulation simple reste **avant impôts** ; aucun régime LMNP ni prélèvement social n'est calculé. Les simulations excluent notamment revalorisation, impayés, coûts de financement non saisis et charges omises. Les valeurs initiales ne sont pas des recommandations ; les adapter au projet. Faire vérifier tout projet par les professionnels compétents.

## Publication et développement

Le site est statique : publier tous les fichiers à la racine d'un hébergement HTTPS, par exemple GitHub Pages. Pour GitHub Pages, activer **Settings → Pages → Deploy from a branch**, puis choisir la branche et le dossier `/ (root)`. Attendre la fin du déploiement et utiliser l'URL HTTPS fournie. L'application n'a pas besoin de serveur applicatif.

Pour tester localement, servir le dossier avec `python3 -m http.server 8000`, puis ouvrir `http://localhost:8000/`. Les modules et le mode hors ligne ne fonctionnent pas correctement en ouvrant simplement `index.html` par une URL `file://`.

Avec Node.js : `node --test tests/*.test.mjs`. Pour régénérer les icônes : `node scripts/generate-icons.mjs`. Après toute modification d'un fichier mis en cache, incrémenter le nom du cache dans `service-worker.js` afin que les appareils récupèrent la nouvelle version.

