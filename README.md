# Immo Clair

Application web installable pour comparer trois scénarios de location meublée ou de colocation en France. Aucun compte n'est nécessaire pour l'utiliser. Un seul bien est enregistré localement, avec ses trois scénarios.

## Utilisation sur iPhone et iPad

1. Une fois l'application publiée sur un site HTTPS, ouvrir son adresse dans **Safari**.
2. Toucher **Partager**, puis **Sur l'écran d'accueil**. Selon la version d'iOS ou d'iPadOS, vérifier que l'ouverture en application web est activée, puis toucher **Ajouter**.
3. Ouvrir Immo Clair depuis l'icône. Attendre le message « Mode hors ligne prêt » avant de couper Internet.

L'installation et le premier chargement demandent Internet. Les calculs et la saisie peuvent ensuite fonctionner hors ligne sur cet appareil, tant que le navigateur conserve les fichiers mis en cache. Lire une annonce par URL demande toujours une connexion.

Les données sont enregistrées dans le stockage local du navigateur : pas de synchronisation entre iPhone et iPad, ni de compte ou d'export. Le stockage de l'application ajoutée à l'écran d'accueil peut être séparé de celui de Safari. La suppression de l'application ou des données de navigation peut effacer les simulations ; conservez séparément les informations importantes.

## Analyser un bien

1. Dans **Le bien**, saisir le prix affiché et, si souhaité, le nom, la ville et la surface.
2. Le bouton **Lire** tente de récupérer les métadonnées publiques de l'URL directement depuis le navigateur, sans serveur intermédiaire. De nombreux sites, dont potentiellement Leboncoin, bloquent ce type de lecture ou chargent les données dynamiquement : l'import peut échouer ou être incomplet.
3. En cas d'échec, ouvrir l'annonce dans un autre onglet et copier son texte dans **Coller le texte d'une annonce**. Le détecteur cherche un prix et une surface uniques ; en cas d'ambiguïté, saisir la valeur manuellement. La lecture ou la saisie ne contourne pas les restrictions du site.
4. Vérifier les informations détectées avant de les appliquer. Dans **Les hypothèses**, compléter chaque scénario : le loyer est mensuel et **par chambre**. Pour une location meublée entière, choisir une chambre et saisir le loyer total. Les frais d'agence sont un montant fixe **en supplément** du prix affiché : saisir 0 € si ce prix les inclut déjà.
5. Comparer les résultats et ouvrir les détails pour les projections sur 1, 5 et 10 ans.
6. Utiliser les curseurs ou saisir les valeurs précisément. Choisir un rendement cible brut ou net avant impôts dans le scénario actif : l'application calcule un prix maximal théorique et la négociation nécessaire. **Appliquer au scénario** remplace sa négociation uniquement, après vérification de l'apport.
7. Si une négociation est nécessaire, un message modifiable à copier est proposé à partir des hypothèses saisies. Il est généré localement, sans IA ni analyse du marché. Vérifier les montants et adapter le texte avant de l'envoyer.
8. Pour réutiliser toutes les hypothèses du scénario sélectionné, y compris les frais d'agence et l'objectif de rendement, choisir **Copier vers les deux autres scénarios** puis confirmer. Les données existantes des deux autres scénarios sont remplacées, mais leurs noms sont conservés. Vous pouvez ensuite les modifier indépendamment ; le bien reste commun aux trois scénarios.

## Hypothèses et limites

- Prix négocié = prix affiché × (1 − négociation). La négociation est une hypothèse saisie, pas une estimation du marché.
- Coût total = prix négocié + frais d'acquisition estimés en pourcentage du prix négocié + frais d'agence en supplément + travaux et ameublement. Les frais d'agence saisis sont un montant fixe non négocié ajouté au prix ; ne pas les ajouter s'ils sont déjà compris dans le prix affiché. Le taux de frais d'acquisition s'applique ici au prix négocié, hors frais d'agence supplémentaires. Les règles et la base réelles peuvent varier : vérifier le prix, les honoraires et leur prise en charge avec l'agence et demander une estimation au notaire.
- Emprunt = coût total − apport. Prêt amortissable à taux fixe et mensualités constantes. L'assurance annuelle est calculée sur le capital initial et reste constante jusqu'à l'échéance du prêt.
- Loyer potentiel = loyer par chambre × nombre de chambres × 12. Le rendement brut rapporte ce loyer au coût total, sans déduire la vacance ni les charges.
- Revenu net avant financement = loyer potentiel après vacance − charges annuelles saisies. Le rendement net avant impôts rapporte ce revenu au coût total.
- Cash-flow = revenu net avant financement − mensualités de prêt et assurance. Les flux cumulés supposent ces valeurs constantes ; le prêt et son assurance cessent à son échéance. Le capital restant dû est indiqué séparément.
- Prix maximal pour un rendement cible = (revenu annuel retenu ÷ taux cible − travaux − frais d'agence supplémentaires) ÷ (1 + taux de frais d'acquisition). Pour le brut, le revenu est le loyer potentiel ; pour le net, le revenu tient compte de la vacance et des charges saisies, mais pas des impôts ou du crédit. Le prix à viser est limité au prix affiché et arrondi à l'euro inférieur si une négociation est nécessaire. Le taux de négociation appliqué est arrondi de manière à ne pas dépasser le prix cible. Ces résultats ne prédisent ni la valeur de marché ni l'acceptation d'une offre.

Les résultats sont **avant impôts** : aucun régime LMNP, amortissement fiscal, prélèvement social ou plus-value n'est calculé. Ils excluent notamment revente, fiscalité, revalorisation, impayés, coûts de financement non saisis et toute charge omise. Les valeurs initiales ne sont pas des recommandations ; les adapter au projet. Faire vérifier tout projet par les professionnels compétents.

## Publication et développement

Le site est statique : publier tous les fichiers à la racine d'un hébergement HTTPS, par exemple GitHub Pages. Pour GitHub Pages, activer **Settings → Pages → Deploy from a branch**, puis choisir la branche et le dossier `/ (root)`. Attendre la fin du déploiement et utiliser l'URL HTTPS fournie. L'application n'a pas besoin de serveur applicatif.

Pour tester localement, servir le dossier avec `python3 -m http.server 8000`, puis ouvrir `http://localhost:8000/`. Les modules et le mode hors ligne ne fonctionnent pas correctement en ouvrant simplement `index.html` par une URL `file://`.

Avec Node.js : `node --test tests/*.test.mjs`. Pour régénérer les icônes : `node scripts/generate-icons.mjs`. Après toute modification d'un fichier mis en cache, incrémenter le nom du cache dans `service-worker.js` afin que les appareils récupèrent la nouvelle version.

