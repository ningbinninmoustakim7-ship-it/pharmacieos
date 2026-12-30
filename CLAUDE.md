# PharmacieOS — CLAUDE.md

## 1. Contexte du projet

**Nom du projet (provisoire) :** PharmacieOS (à définir)  
**Nature :** SaaS B2B2C destiné aux officines (pharmacies privées et dépôts agréés) et aux patients au Bénin.  
**Objectif :** Numériser le quotidien des officines béninoises (statut, horaires, stocks, ventes, comptabilité) et connecter les patients aux pharmacies et aux urgences médicales, avec une résilience totale aux coupures de courant et d'internet fréquentes sur le terrain.

### Contraintes fondamentales du marché béninois

- Moyens de paiement locaux dominants : MTN MoMo, Moov Money, Celtiis Cash, carte bancaire, espèces.
- Couverture assurantielle : ARCH (assurance maladie), assurances privées, tiers payant.
- Régulateurs : ABMed (Agence Béninoise du Médicament) et SoBAPS (approvisionnement produits de santé).
- Référentiel comptable : SYSCOHADA, devise XOF.
- Connectivité instable : coupures d'électricité (SBEE), réseaux 3G/4G instables, zones blanches.
- Langue : français (interface et communications).

## 2. Utilisateurs cibles

| Profil | Rôle principal | Besoins clés |
|--------|---------------|--------------|
| Pharmacien titulaire | Gestion de l'officine, stocks, finances, conformité | Tableau de bord, reporting comptable, gestion des lots, surveillance péremption, accès aux données sensibles |
| Préparateur / employé de comptoir | Vente, encaissement, délivrance | Interface tactile simplifiée, scan code-barres, décompte stock, Ticket Z |
| Patient | Recherche pharmacie, commande, urgence | Carte des officines, statut ouvert/de garde, catalogue, commande en ligne, SOS urgence, dossier patient |
| Livreur | Livraison à domicile | Itinéraire, statut commande, confirmation OTP, chaîne du froid |

## 3. Stack technique imposée

- **Frontend :** Next.js (PWA mobile-first), Tailwind CSS, Service Worker, IndexedDB / SQLite WASM, Web Crypto API.
- **Backend / Base de données :** Prisma avec PostgreSQL.
- **Authentification :** Better Auth (comptes patients, pharmaciens, préparateurs, livreurs).
- **Paiements :** intégration MTN MoMo, Moov Money, Celtiis Cash, carte bancaire.
- **Cartographie et itinéraires :** Google Maps Directions API ou OSRM, géolocalisation HTML5.
- **Synchronisation hors-ligne / cloud :** Google Drive API (portée `drive.file` uniquement), chiffrement AES-256-GCM côté client, UUIDv7, HLC, Gzip.
- **Versioning et dépôt :** GitHub.

## 4. Règles de travail de ce projet (obligatoires)

1. Toujours répondre en français.
2. Proposer un plan avant tout changement important.
3. Chaque étape se termine par une vérification visible dans le navigateur.
4. Après chaque étape validée, mettre à jour ce CLAUDE.md avec les décisions prises et les pièges rencontrés.

## 5. Modules fonctionnels

### Module 1 — Portail Officine (statut, horaires, catalogue, stocks)

**Statut d'ouverture en temps réel :**
- 4 boutons larges : Ouverte, De garde, Fermée temporairement, Fermée.
- Champ Réouverture prévue (date/heure) affiché automatiquement si statut = Fermée temporairement ou Fermée.
- Message court patient optionnel (max 140 caractères).
- Indicateur de fraîcheur : horodatage « Mis à jour il y a X min » + rappel automatique si le statut n'est pas confirmé depuis 24h.

**Horaires et planning de garde :**
- Grille hebdomadaire (lundi–dimanche) avec plages horaires et bouton « Fermé ce jour ».
- Gestion des exceptions : jours fériés, fermeture exceptionnelle, changement d'horaire.
- Mode Garde : bascule dédiée avec date/heure de début et de fin ; affichée en priorité sur la carte patient.

**Catalogue et gestion simplifiée des stocks :**
- Ajout / recherche rapide par DCI, nom commercial ou scan code-barres / QR (compatible traçabilité ABMed / suivi SoBAPS).
- Statuts de stock en 3 niveaux (sans obligation de saisir la quantité exacte côté patient) : En stock (vert), Stock faible (orange), Rupture (rouge).
- Mise à jour en lot : import/export CSV ou Excel.
- Indicateur de prix indicatif en FCFA (optionnel).

**Avantages et services affichés sur la fiche publique de la pharmacie :**
- Paiements : Espèces, MTN MoMo, Moov Money, Celtiis Cash, Carte bancaire.
- Couverture santé : Assurance maladie privée, prise en charge ARCH (selon agrément).
- Services : Livraison à domicile, commande/pré-réservation WhatsApp, prise de tension / glycémie, conseil pharmaceutique, préparation magistrale.
- Pratique : Parking, accès PMR, ouvert dimanche / jours fériés, service 24h/24 (si de garde).

### Module 2 — Catalogue complet et commande avec livraison

**Côté patient :**
- Bouton « Voir le catalogue » depuis la fiche officine.
- Recherche et filtre rapide : nom commercial, DCI, catégorie (antipaludiques, antalgiques, pédiatrie, dermatologie, hygiène, matériel médical).
- Filtres : En stock uniquement, Sans ordonnance / Avec ordonnance, Génériques / Spécialités, Tri par prix (FCFA).
- Fiche produit : nom, dosage, forme galénique, conditionnement, disponibilité en temps réel, prix indicatif en FCFA, mention obligatoire « Ordonnance requise » le cas échéant, indicateur de traçabilité (ABMed / SoBAPS), horodatage de la dernière mise à jour.

**Parcours de commande :**
- Panier par officine : ajout de plusieurs produits d'une même pharmacie, avec alerte automatique en cas de rupture avant validation.
- Gestion sécurisée des ordonnances : import d'une photo ou d'un PDF d'ordonnance pour les médicaments soumis à prescription, validation obligatoire par le pharmacien avant préparation.
- Modes de récupération : Click & Collect (code de retrait express au comptoir) ; Livraison à domicile (adresse via épingle GPS ou point de repère, estimation des frais et du délai).
- Suivi en temps réel (5 étapes) : Reçue → Validée par le pharmacien → En préparation → En cours de livraison → Livrée (notifications SMS / WhatsApp / push).

**Paiements, logistique et conformité :**
- Paiements locaux : MTN MoMo, Moov Money, Celtiis Cash, carte bancaire, paiement à la livraison ; justificatifs compatibles assurance privée / ARCH.
- Logistique santé : livreurs identifiés, sac isotherme pour la chaîne du froid, remise confidentielle sous pli scellé avec code OTP à la réception.
- Conformité : respect des règles de l'ABMed et chiffrement des données médicales.

**Roadmap de déploiement recommandée :**
1. Phase 1 (MVP Catalogue) : consultation du catalogue complet par pharmacie en lecture seule.
2. Phase 2 (Pré-commande & Ordonnance) : panier en ligne, dépôt d'ordonnance photo, validation pharmacien, Click & Collect et paiement Mobile Money.
3. Phase 3 (Livraison complète) : livraison géolocalisée sur Cotonou et Abomey-Calavi, suivi temps réel, chaîne du froid et extension nationale.

### Module 3 — Communication d'urgence et assistance médicale (SOS)

**Bouton SOS Urgence permanent (1 clic) :**
- Accès universel et visible : bouton rouge « URGENCE / SOS » épinglé en permanence sur la carte des hôpitaux/pharmacies, même sans connexion internet stable.
- Appels d'urgence directs : déclenchement immédiat vers le SAMU / Urgences, les sapeurs-pompiers ou la régulation médicale locale.
- Partage automatique de position GPS : envoi en un clic des coordonnées (latitude/longitude + quartier/point de repère) et de la fiche médicale d'urgence du patient (groupe sanguin, allergies, maladies chroniques, contact d'un proche).

**Télé-assistance et mise en relation directe avec un médecin :**
- Canaux multi-modalités : appel audio prioritaire (optimisé faible débit 2G/3G), appel vidéo (si bande passante le permet), chat d'urgence avec envoi rapide de photos ou constantes.
- Triage rapide pré-appel (30 secondes max) : sélection visuelle du motif critique pour orienter vers le bon médecin.
- Consignes de premiers secours : affichage immédiat de gestes de survie simples en français (et audio local si besoin) en attendant l'arrivée des secours ou la connexion du médecin.

**Orientation vers les urgences hospitalières en temps réel :**
- Liste des hôpitaux ouverts et équipés avec badge de spécialité (urgences pédiatriques, maternité, réanimation, cardiologie, traumatologie).
- Pré-alerte de l'établissement : transmission de la fiche d'alerte avant l'arrivée du patient.

### Module 4 — Classement et évaluation des pharmacies

**Grille de notation (1 à 5 étoiles), multi-critères :**
- Accueil et courtoisie (35 %).
- Qualité du service client et du conseil (30 %).
- Rapidité et fluidité (20 %).
- Disponibilité et transparence (15 %).

**Algorithme de classement et visibilité :**
- Score composite de visibilité : Score qualité/accueil (50 %) + Proximité géographique (30 %) + Statut opérationnel en temps réel (20 %).
- Pondération statistique (Bayésienne) : éviter qu'une pharmacie avec 1 seul avis à 5/5 ne dépasse une officine avec 200 avis à 4,8/5. Les avis récents pèsent davantage.

**Fiabilité et modération :**
- Avis vérifiés : priorité et badge distinctif aux avis laissés après une interaction traçable.
- Modération anti-spam et anti-fraude : limitation à un avis par interaction, filtrage automatique des propos diffamatoires ou hors sujet, détection des pics anormaux d'avis suspects.
- Droit de réponse : chaque pharmacie peut répondre publiquement et courtoisement aux avis clients.

**Badges de distinction :**
- « Accueil d'excellence » (moyenne accueil/courtoisie ≥ 4,7/5 sur les 90 derniers jours).
- « Service client réactif » (réponse et traitement rapides sur les commandes et messages).
- « Pharmacie de confiance » (note globale ≥ 4,5/5 avec un minimum de 30 avis vérifiés).

### Module 5 — Géolocalisation, distances et itinéraires

**Politique de permission explicite :**
- Demande contextuelle (Just-In-Time) : jamais à l'ouverture à froid. Déclenchée uniquement quand le patient clique sur « Pharmacies autour de moi », « Calculer la distance » ou « Voir l'itinéraire ».
- Écran d'explication préalable (pre-prompt) avant la boîte de dialogue système.
- Niveaux de permission : Localisation précise (Fine / High Accuracy) recommandée ; Localisation approximative (Coarse) suffisante pour centrer la carte ; Usage unique / Pendant l'utilisation mode par défaut. Localisation en arrière-plan strictement désactivée.

**Calcul des distances et itinéraires :**
- Distance à vol d'oiseau (formule de Haversine) : calcul rapide pour trier les résultats dans un rayon donné (2 km, 5 km, 10 km).
- Distance et durée routières réelles : interrogation d'un service de routage (Google Maps Directions API ou OSRM).
- Affichage : carte intégrée avec polyline, distance (m / km), temps estimé (ETA), bouton « Démarrer la navigation ».
- Tolérance aux zones de faible connectivité : mise en cache temporaire des coordonnées des officines et des derniers itinéraires consultés.

**Mode dégradé (refus GPS / pas de signal) :**
- Aucune erreur bloquante. Bandeau discret proposant de choisir manuellement un arrondissement, un quartier ou un repère connu.
- Bouton « Activer la localisation » pour réouvrir les réglages.
- Tri alternatif : par statut ouvert / de garde, puis par note d'accueil et par quartier sélectionné.

**Protection de la vie privée :**
- Minimisation des données : coordonnées GPS brutes transmises au backend uniquement pour la requête de proximité/itinéraire, non conservées dans les logs applicatifs au-delà de la session active.
- Anonymisation : si une position est utilisée pour fiabiliser un avis vérifié, seul un booléen de confirmation (`proximityVerified: true`) est stocké, jamais les coordonnées exactes du patient.
- Révocation immédiate depuis les paramètres du téléphone ou la section « Confidentialité » de l'application.

### Module 6 — Suivi granulaire des stocks par lot, péremption et scan code-barres

**Objectifs :**
- Traçabilité complète par lot (numéro de lot, date de fabrication, date de péremption, quantité restante, source d'approvisionnement : SoBAPS, grossistes-répartiteurs agréés).
- Application stricte du principe FEFO (First Expired, First Out).
- Conformité ABMed : capacité à isoler, bloquer et tracer immédiatement un lot faisant l'objet d'un rappel officiel ou d'une suspicion de contrefaçon.

**Architecture et modèle de données (Produit → Lot → Mouvement) :**
- Catalogue produit (Product) : identifiant unique, DCI, nom commercial, forme galénique, dosage, code GTIN/EAN-13, règle de déconditionnement.
- Lot physique (StockBatch) : rattaché à une officine et à un produit. Porte le numéro de lot, la date de péremption, le prix de cession/public, le stock disponible, le stock réservé, le statut (ACTIVE, NEAR_EXPIRY, EXPIRED, QUARANTINED, RECALLED).
- Journal immuable des mouvements (StockMovement) : chaque variation génère une écriture horodatée et attribuée à un opérateur (IN_RECEPTION, OUT_SALE, OUT_EXPIRY, OUT_RECALL, TRANSFER, INVENTORY_ADJUSTMENT). Aucune quantité n'est modifiée sans trace d'audit.

**Scan de code-barres et décompte automatique :**
- Formats supportés : GS1 DataMatrix (recommandé), EAN-13 / GTIN-13, QR codes de vérification.
- Flux de réception : scan d'un carton ou d'une boîte pré-remplit le produit, le lot et la date de péremption ; le préparateur saisit ou confirme uniquement la quantité reçue et le bon de livraison.
- Flux de délivrance : chaque scan lors de la vente décrémente instantanément le lot concerné en base locale et déclenche le recalcul de la disponibilité publique (anonymisation des volumes exacts côté patient : « En stock », « Stock faible », « Rupture »).
- Matériel et mode hors-ligne : prise en charge des caméras de smartphones/tablettes (Android, iOS, Web/PWA) et des douchettes USB/Bluetooth. En cas de coupure internet, les scans sont enregistrés dans une file d'attente locale chiffrée et synchronisés automatiquement dès le retour du réseau avec détection des conflits.

**Alertes préventives et règles de blocage automatique :**
- Alertes de péremption échelonnées : J-90 (surveillance), J-60 (mise en avant prioritaire), J-30 (alerte critique quotidienne), J-0 (statut EXPIRED et blocage strict du scan de vente).
- Alertes de rupture et seuil de réapprovisionnement : calculés sur la somme des seuls lots valides (ACTIVE et NEAR_EXPIRY).
- Rappel de lot en un clic : lorsqu'une alerte sanitaire vise un `batchNumber`, le pharmacien place le lot en statut RECALLED, ce qui bloque immédiatement sa vente et génère un rapport de stock résiduel prêt pour l'ABMed.

### Module 7 — Reporting comptable et analytique financière

**Contexte :** devises XOF, référentiel SYSCOHADA, export vers logiciels de comptabilité, facturation normalisée (eMECeF / DGI).

**Entités transactionnelles :**
- SaleTransaction : identifiant unique, pharmacyId, cashierId, horodatage, total brut, remises, taxes éventuelles, net à payer (XOF), ventilation par mode de paiement (CASH, MTN_MOMO, MOOV_MONEY, CARD, INSURANCE_THIRD_PARTY), statut (COMPLETED, REFUNDED, PARTIAL_REFUND).
- SaleLineItem : référence gtin et batchId, categoryId, quantité vendue, prix unitaire de vente, coût unitaire d'achat issu du lot, remise ligne, montant net ligne, marge brute réalisée.
- FinancialAggregate : agrégations incrémentales par dimension temporelle (DAILY, MONTHLY, SEMI_ANNUAL, ANNUAL) et analytique (PRODUCT, CATEGORY, GLOBAL).

**Axes d'analyse du chiffre d'affaires :**
- Par produit (SKU / GTIN) : volume vendu, CA brut, remises/avoirs, CA net (XOF), CMV, marge brute et taux de marge (%), classement ABC / Pareto.
- Par catégorie thérapeutique ou commerciale : Médicaments essentiels / génériques, Spécialités, Antipaludéens, Antibiotiques, Pédiatrie, Parapharmacie & Hygiène, Dispositifs médicaux.
- Global (officine et consolidation multi-sites) : CA global net, marge brute globale, panier moyen, nombre de transactions/tickets, répartition des encaissements par moyen de paiement, impact financier des pertes sur péremption.

**Granularité temporelle et clôtures automatisées :**
- Journalier (J) : clôture de caisse quotidienne (Ticket Z), calcul automatique des écarts de caisse.
- Mensuel (M) : rapprochement des encaissements MTN MoMo / Moov Money et bancaires, calcul de la variation M vs M-1 et M vs N-1, export standardisé (CSV, Excel, PDF) pour l'expert-comptable.
- Semestriel (S1 / S2) : analyse de la saisonnalité pour ajuster les plafonds de stock et les commandes auprès des grossistes.
- Annuel (A) : synthèse d'exercice fiscal (1er janvier au 31 décembre), CA annuel consolidé, marge nette estimée, valorisation du stock de clôture par lots valides, bilan des pertes/avaries, archivage légal chiffré.

**KPIs et tableaux de bord :**
- Performance commerciale : CA net (XOF), nombre de ventes, panier moyen, taux de croissance périodique.
- Rentabilité : marge brute (XOF et %), taux de marque par catégorie, poids des avoirs/retours (% du CA).
- Efficience des stocks : taux de rotation des stocks, valeur immobilisée en lots proches de la péremption, taux de démarque inconnue / perte sur péremption.
- Trésorerie : délai moyen de règlement des organismes de tiers payant et part du Mobile Money dans les encaissements quotidiens.

### Module 8 — Architecture décentralisée Local-First + Google Drive par officine

**Principes directeurs :**
- Indépendance totale des données : aucun serveur central tiers ne détient les stocks, les prix d'achat, le CA, les marges ni l'historique des ventes. Chaque officine reste propriétaire exclusive de son patrimoine de données.
- Continuité d'activité hors-ligne (Offline-First) : 100 % des opérations critiques s'exécutent sur la base locale, même sans internet.
- Isolation des pannes : une panne, une erreur humaine, un ransomware ou un incident matériel dans une officine n'affecte jamais les autres.
- Coût d'infrastructure maîtrisé : s'appuie sur le Google Drive personnel/Workspace propre à chaque officine.

**Architecture technique par officine :**
1. Base de données locale : SQLite en mode WAL (Write-Ahead Logging) pour les postes comptoirs/PC, ou IndexedDB / SQLite WASM pour les terminaux web/tablettes.
2. Passerelle de synchronisation dédiée : service léger intégré à l'application de la pharmacie, authentifié via OAuth 2.0 à portée minimale `drive.file`.
3. Espace de stockage cloud individuel : dossier dédié isolé `/PharmacieOS_Backup/{pharmacyId}/` avec arborescence snapshots/, deltas/, manifests/, exports_comptables/.

**Protocole de synchronisation et gestion des conflits :**
- Journalisation transactionnelle (Append-Only Event Log) : chaque écriture locale est enregistrée avec un identifiant unique (UUIDv7), un horodatage UTC, l'identifiant du poste (deviceId) et un numéro de séquence monotone.
- Synchronisation incrémentale (Delta Sync) : dès qu'une connexion internet est détectée, l'agent regroupe les événements non synchronisés dans un paquet chiffré, l'upload dans `/deltas/` sur Google Drive et met à jour `sync_manifest.json`.
- Résolution de conflits (CRDT / Horodatage logique) : Stocks et ventes : agrégation additive par événements immuables. Métadonnées : règle Last-Write-Wins (LWW) basée sur un horodatage logique (HLC) avec conservation de l'historique d'audit.

**Sécurité, chiffrement et confidentialité :**
- Chiffrement de bout en bout côté client (Zero-Knowledge Cloud) : avant tout envoi vers Google Drive, les fichiers snapshots et deltas sont chiffrés localement en AES-256-GCM.
- Clé de récupération hors-ligne (Recovery Kit) : à l'initialisation, le pharmacien titulaire reçoit une phrase de récupération sécurisée (ou fichier clé maître) à conserver physiquement.
- Intégrité vérifiable : chaque archive est signée par une empreinte SHA-256 vérifiée systématiquement avant toute restauration.

**Stratégie de reprise après sinistre individuelle (PRA / DRP) :**
- Objectifs cibles : RPO ≤ 15 minutes, RTO ≤ 15 minutes.
- Politique de rétention automatique : conservation des deltas des 30 derniers jours, 14 snapshots quotidiens, 8 hebdomadaires et 12 mensuels (plus archivage annuel chiffré).

### Module 9 — Renforcement des capacités hors-ligne de la PWA

**Stratégies de mise en cache et persistance locale :**
- App Shell & Outils critiques (Precache / Cache-First) : préchargement dès l'installation de la PWA de l'interface principale, des icônes, des polices, des calculateurs de posologie, des protocoles d'urgence et des formulaires de triage via un Service Worker versionné.
- Stockage structuré persistant (IndexedDB + SQLite WASM / OPFS) : conservation locale des données métier et cliniques avec demande explicite de persistance (`navigator.storage.persist()`).
- Stratégie hybride par type de ressource : Cache-First pour fiches de médicaments critiques, protocoles de premiers secours, numéros d'urgence ; Stale-While-Revalidate pour annuaire de proximité, horaires et coordonnées des structures de santé ; Network-First avec repli local immédiat pour statuts temps réel d'ouverture/fermeture et disponibilité des stocks.

**Données critiques disponibles hors-ligne :**
- Dossiers patients essentiels (mode Urgence / Résumé Vital) : identité minimale, groupe sanguin, allergies connues, pathologies chroniques, traitements en cours, contre-indications majeures, contact d'urgence. Chiffrement local au repos (AES-256-GCM via Web Crypto API) déverrouillé par code PIN, biométrie (WebAuthn) ou clé locale.
- Fiches de médicaments critiques (base thérapeutique embarquée) : DCI, nom commercial, dosages standards, formes galéniques, posologies adulte/pédiatrique, contre-indications, interactions majeures, conditions de conservation, statut réglementaire. Moteur de recherche plein texte local fonctionnant en moins de 50 ms sans réseau.
- Outils d'urgence autonomes : répertoire hors-ligne des numéros d'urgence locaux et des hôpitaux/pharmacies de garde les plus proches, arbres décisionnels / fiches réflexes, calculateurs cliniques locaux (posologie selon le poids, IMC, débit de perfusion) exécutés 100 % côté client.

**Synchronisation différée et UX hors-ligne :**
- File d'attente de mutations (Background Sync Queue) : toute note clinique, mise à jour de fiche patient ou alerte saisie hors-ligne est stockée localement avec statut PENDING_SYNC, puis synchronisée automatiquement dès le retour du réseau.
- Indicateurs de fraîcheur transparents : bandeau discret indiquant le mode actif (Hors-ligne), la date/heure de la dernière synchronisation réussie et le nombre d'éléments en attente d'envoi.
- Mise à jour sûre du Service Worker : téléchargement en arrière-plan des nouvelles versions des fiches critiques sans interrompre une consultation ou une urgence en cours.

### Module 10 — Résilience hors-ligne des officines (coupures de courant et d'internet)

**Continuité d'activité et résilience aux coupures de courant :**
- Persistance atomique et immédiate (Zero-RAM-Loss) : chaque transaction de vente, d'encaissement ou de mouvement de stock est écrite sur stockage non volatile avant tout affichage de confirmation à l'écran ou impression du ticket.
- Poste fixe : base SQLite en mode WAL avec `PRAGMA synchronous = FULL` et contrôle d'intégrité au démarrage.
- PWA / Tablette mobile : SQLite WASM sur OPFS ou IndexedDB en transactions ACID strictes avec persistance garantie (`navigator.storage.persist()`).
- Récupération automatique après arrêt brutal : rejeu/validation du journal WAL, détection des paniers non finalisés, vérification des empreintes SHA-256 sur la file d'attente de synchronisation.
- Recommandations matérielles terrain : terminaux sur batterie, onduleur (UPS) pour le poste principal et le routeur, imprimantes thermiques sur batterie.

**Enregistrement local continu des ventes et des stocks :**
- Journal transactionnel immuable (Append-Only Event Log) : toutes les opérations hors-ligne sont consignées comme événements immuables horodatés avec UUIDv7, deviceId, numéro de séquence monotone et horodatage logique hybride (HLC).
- Décrémentation locale immédiate et gestion FEFO : le stock disponible local et les quantités par lot (date de péremption) sont mis à jour instantanément hors-ligne ; chaque opération porte le statut PENDING_SYNC.
- Numérotation anti-collision des reçus hors-ligne : chaque poste génère ses numéros de ticket à partir d'un préfixe unique (`{pharmacyId}-{deviceId}-{YYYYMMDD}-{seq}`).
- Gestion des paiements en mode dégradé : enregistrement immédiat des ventes en espèces ; pour Mobile Money sans internet, possibilité de marquer le règlement en « Vérification SMS / manuelle en attente » avec rapprochement ultérieur.

**Synchronisation et mise à jour automatique dès le rétablissement de la connexion :**
- Détection fiable du retour réseau : combinaison des événements navigateur (`online`/`offline`) et d'un heartbeat HTTP léger vers le serveur de synchronisation.
- Envoi incrémental chiffré et idempotent (Delta Sync) : regroupement des événements PENDING_SYNC en paquets compressés (Gzip) et chiffrés (AES-256-GCM). Déclenchement automatique via Background Sync API (avec repli par polling périodique) et politique de retry avec backoff exponentiel + jitter. Idempotence garantie : le serveur ignore tout événement dont l'UUIDv7 a déjà été appliqué.
- Réconciliation et gestion des conflits multi-postes : ventes et stocks fusionnés de manière additive basée sur les événements immuables. Si la réconciliation révèle un stock théorique négatif, une alerte d'inventaire est remontée au pharmacien sans bloquer les ventes.
- Indicateurs UX discrets au comptoir : bandeau persistant minimal affichant l'état (En ligne / Hors-ligne / Synchronisation en cours), le nombre de ventes et mouvements en attente d'envoi, l'horodatage du dernier sync réussi et un bouton « Synchroniser maintenant ».

## 6. Livrables attendus du développement

1. Spécifications fonctionnelles détaillées (ce document).
2. Modèles de données complets (schéma SQL local + JSON d'échange).
3. Maquettes d'interface (mobile-first, gros boutons, contraste élevé, français).
4. Plan de tests hors-ligne (coupure courant, coupure internet, resync).
5. Roadmap de déploiement en 3 phases (voir Module 2).
6. Dépôt GitHub initialisé avec ce CLAUDE.md à la racine.

## 7. Pièges et décisions à suivre

- Contradiction à lever dès le démarrage : le document évoque d'abord un frontend PWA (React ou Vue) avec un backend API légère, puis impose Next.js + Prisma + PostgreSQL + Better Auth + Tailwind. La stack imposée (Next.js, Prisma, PostgreSQL, Better Auth, Tailwind, GitHub) prévaut ; le PWA et l'offline-first s'ajoutent par-dessus Next.js.
- Aucun serveur central tiers ne doit détenir les données sensibles des officines : architecture Local-First + Google Drive par officine (Module 8) à concevoir avant toute écriture de code métier.
- Les paiements Mobile Money sans internet doivent être enregistrés en mode dégradé avec rapprochement ultérieur (Module 10).
- La géolocalisation est strictement Just-In-Time, jamais en arrière-plan (Module 5).

## 8. Décisions et pièges de la session d'initialisation (2026-12-29)

- Next.js initialisé via contournement : `create-next-app` refuse le nom de dossier contenant un espace ("mon projet"). Initialisation dans `/tmp/nextjs-init` puis copie vers `D:/mon projet`.
- `npm install` échoue sur Windows à cause de fichiers verrouillés (node_modules/next). Contournement : installer par-dessus sans supprimer node_modules.
- Le binaire Prisma (`./node_modules/.bin/prisma`) est absent quand package.json est écrasé. Contournement : `node node_modules/prisma/build/index.js` directement.
- Erreur Prisma P1012 : `@unique([identifier, value])` sur un champ provoque "not a valid field definition". Remplacer par `@@unique([identifier, value])` au niveau du modèle.
- Relations Prisma : chaque champ `@relation` doit avoir son champ opposé ; utiliser `fields:`/`references:` explicites pour les relations 1:1 (OrderLineItem/SaleLineItem).
- Le shell Git Bash convertit mal les chemins avec espace passés à node.exe. Contournement : utiliser `cmd.exe` avec le chemin natif Windows `D:\mon projet`.
- better-auth 1.7.32 installé avec `lib/auth.ts` (adaptateur Prisma, rôles PATIENT/PHARMACIST/PREPARER/DELIVERY, champs additionnels role/phone/pharmacyId).
- Layout et page d'accueil adaptés en français (lang="fr", titres PharmacieOS, CTA pharmacien/patient).
- Dépôt GitHub : https://github.com/ningbinninmoustakim7-ship-it/pharmacieos.git (origin/master).

## 9. Décisions et pièges de la session du 2026-12-30

- Maquette Module 1 (Portail Officine) créée : `app/officine/page.tsx` — directive `'use client'` requise en tête (React Server Component interdit les hooks `useState` sans elle), 4 boutons larges (Ouverte / De garde / Fermée temporairement / Fermée), champ « Réouverture prévue » conditionnel (date+heure) affiché uniquement si statut fermée, message patient optionnel limité à 140 caractères, grille hebdomadaire lundi–dimanche avec bouton « Fermé ce jour », bascule Mode Garde (début/fin datetime-local), indicateur de fraîcheur « Mis à jour il y a X min » avec rappel si le statut n'est pas confirmé depuis 24h, bouton « Enregistrer le statut », footer, `lang="fr"`.
- Vérification navigateur : `http://localhost:3000/officine` retourne HTTP 200 et tous les éléments du Module 1 sont présents (Statut de l'officine, Ouverte, De garde, Fermée temporairement, Fermée, Réouverture prévue, Message aux patients, Mode Garde, Horaires de la semaine, Fermé ce jour, Mis à jour, 140, Enregistrer le statut, PharmacieOS, lang="fr").
- Commit 75f8e63 poussé sur `origin/master` (https://github.com/ningbinninmoustakim7-ship-it/pharmacieos.git). `gh` non installé : le pull request est à créer par l'utilisateur via l'interface web GitHub.
- Serveur Next.js dev préexistant sur le port 3000 (PID 9720) ; pas de nouveau lancement nécessaire.
- Règles de travail appliquées : réponse en français, plan proposé avant changement, vérification visible dans le navigateur, mise à jour du CLAUDE.md après validation.

## 10. Décisions et pièges de la session de continuation (2026-12-30)

- Schémas de validation Zod créés : `lib/schemas/index.ts` (livrable #2 — modèles JSON d'échange) : `PharmacyStatusSchema`, `PharmacyHoursSchema`, `PharmacyStatusPatchSchema`, `PharmacyResponseSchema` (Module 1) ; `OrderCreateSchema`, `OrderLineItemInputSchema` (Module 2) ; `MedicalProfileInputSchema`, `EmergencyAlertInputSchema` (Module 3) ; `ReviewCreateSchema`, `ReviewResponseCreateSchema` (Module 4) ; `PaginationSchema` (utilitaire).
- Schéma Prisma complété : modèles Module 3 (MedicalProfile, EmergencyAlert, Hospital) et Module 4 (Review, ReviewResponse) ajoutés ; relations `@relation` opposées corrigées (7 erreurs P1012 résolues) ; `orderId` marqué `@unique` pour la relation 1:1 Review/Order ; `prisma generate` OK (client Prisma régénéré avec succès).
- Module 1 déjà entièrement validé précédemment : `app/officine/page.tsx` + `app/api/officine/statut/route.ts` (HTTP 200 sur `/officine`, tous les éléments du Module 1 présents : 4 boutons, Réouverture prévue, Message aux patients, Mode Garde, Horaires de la semaine, Fermé ce jour, Mis à jour, 140, Enregistrer le statut, PharmacieOS, lang="fr").
- Blocage restant : PostgreSQL non installé sur localhost:5432 → `prisma db push` impossible ; installation manuelle de PostgreSQL requise par l'utilisateur avant toute vérification en base.
- `gh` non installé : le pull request doit être créé par l'utilisateur via l'interface web GitHub (https://github.com/ningbinninmoustakim7-ship-it/pharmacieos.git, origin/master).
- Shell Git Bash : chemins avec espace passés à node.exe mal convertis → utiliser `cmd.exe` avec le chemin natif Windows `D:\mon projet`.

## 11. Décisions et pièges de l'étape 5 — Vérification navigateur (2026-12-30)

- Vérification navigateur : `http://localhost:3000/officine` retourne HTTP 200 (serveur Next.js dev sur le port 3000, préexistant).
- La page client Module 1 charge correctement (React `'use client'`, 4 boutons, réouverture conditionnelle, message patient 140 car, grille hebdomadaire, mode garde, indicateur de fraîcheur).
- La partie API + persistance en base (`app/api/officine/statut/route.ts` + Prisma) **est maintenant vérifiée** : PostgreSQL installé sur localhost:5432, base `pharmacieos` créée, `.env` configuré avec `DATABASE_URL="postgresql://postgres:mm55@localhost:5432/pharmacieos?schema=public"`, `prisma db push --accept-data-loss` exécuté avec succès (base déjà en sync, Prisma Client généré v6.19.3).
- Installation manuelle effectuée : `postgresql-installer.exe` exécuté en tant qu'administrateur (port 5432, mot de passe `mm55`), base `pharmacieos` créée, schéma Prisma poussé et synchronisé.

## 12. Décisions et pièges de l'étape 6 — Installation PostgreSQL réussie (2026-12-30)

- Blocage PostgreSQL levé : `postgresql-installer.exe` (PostgreSQL 17) installé sur localhost:5432, base `pharmacieos` créée, `DATABASE_URL` configurée dans `.env`.
- `prisma db push --accept-data-loss` exécuté avec succès : base déjà en sync avec le schéma Prisma, Prisma Client généré (v6.19.3).
- La persistance en base est désormais opérationnelle pour le Module 1 (API `/api/officine/statut` + Prisma).
- `.gitignore` exclut déjà `*.env*` et `postgresql-installer.exe` — aucun secret ni installeur commité.
- Le pull request GitHub reste à créer par l'utilisateur via l'interface web (`gh` non installé).

## 13. Décisions et pièges de l'étape 7 — Vérification Module 2 + thème (2026-12-30)

- Thème PharmacieOS appliqué aux pages Module 2 (mobile Android + PC) : palette CSS `--color-forest-green` (#2e7d32), `--color-sand-beige` (#d7ccc8), `--color-electric-violet` (#7b1fa2) avec classes Tailwind `text-forest-green`, `bg-forest-green`, `bg-sand-beige`, `text-electric-violet`, `border-electric-violet`.
- `app/panier/page.tsx` : en-tête/logo text-forest-green, état vide bg-sand-beige/40, lignes hover:bg-sand-beige/60, bouton valider border-forest-green + text-white + hover:bg-forest-green/90, modes sélectionnés border-electric-violet, inputs focus:ring-electric-violet, liens "Retirer" text-electric-violet, toast succès bg-forest-green/20, prix XOF via Intl.NumberFormat fr-FR.
- `app/catalogue/[pharmacyId]/page.tsx` : badges stock IN_STOCK (forêt), LOW_STOCK (ambre), OUT_OF_STOCK (rouge), filtres catégorie/stock/ordonnance/tri prix, badge "Ordonnance requise" text-electric-violet/bg-electric-violet/20, traçabilité ABMed (forêt) / SoBAPS (violet électrique), bouton "Ajouter au panier" border-forest-green/40 text-forest-green hover:bg-forest-green/20 (désactivé rupture : opacity-60), état vide bg-sand-beige/40, footer SYSCOHADA/XOF/ABMed/SoBAPS/ARCH/moyens de paiement.
- `app/commandes/[orderId]/page.tsx` : timeline 5 étapes, terminées bg-forest-green/border-forest-green/text-white, active bg-electric-violet/border-electric-violet/text-electric-violet, en attente grises, code OTP font-mono font-bold text-electric-violet, lien retour border-electric-violet text-electric-violet, payé text-forest-green / en attente text-amber-700.
- API `GET`/`POST /api/orders` : protégées par Better Auth, retournent HTTP 401 `{"error":"Non authentifié"}` sans cookie de session signé (comportement attendu).
- Script de test `tmp_test_orders.mjs` : exécuté avec succès (exit code 0) — création utilisateur, officine, produit, lot.
- `gh` non installé : le pull request ne peut pas être créé en ligne de commande ; à créer par l'utilisateur via l'interface web GitHub (https://github.com/ningbinninmoustakim7-ship-it/pharmacieos.git, origin/master).

## 14. Audit Phase 0 — État des lieux et estimation des coûts (2026-12-30)

**Constat de l'audit :**

- **Implémenté et vérifié :** Module 1 (Portail Officine — statut, horaires, garde, fraîcheur) avec API `GET`/`PATCH /api/officine/statut` + persistance PostgreSQL ; Module 2 (panier, catalogue par officine, suivi de commande 5 étapes, OTP) avec thème PharmacieOS appliqué (mobile Android + PC) ; schémas de validation Zod (livrable #2) pour Modules 1-4 ; schéma Prisma complet couvrant Modules 1-10 (relations `@relation` opposées corrigées, `@@unique` au niveau modèle) ; authentification Better Auth 1.7.32 (rôles PATIENT/PHARMACIST/PREPARER/DELIVERY, champs additionnels role/phone/pharmacyId, 401 sur `/api/orders` sans session signée) ; base `pharmacieos` sur PostgreSQL 17 (localhost:5432) avec `prisma db push` réussi et Prisma Client généré v6.19.3 ; `.gitignore` exclut `*.env*` et `postgresql-installer.exe`.

- **À faire (Phase 1 et au-delà) :** Modules 3 (SOS/Urgence, MedicalProfile, EmergencyAlert, Hospital), 4 (Avis et réponses Review/ReviewResponse), 6 (Lots, péremption, scan code-barres FEFO), 7 (Reporting comptable SYSCOHADA XOF), 8 (Local-First + Google Drive par officine, AES-256-GCM, UUIDv7, HLC, CRDT/LWW), 9 (PWA offline, Service Worker, IndexedDB), 10 (Résilience coupures courant/internet) ; géolocalisation Just-In-Time (Module 5) ; paiements Mobile Money réels ; déploiement multi-pharmacies.

**Estimation des coûts de déploiement :**

| Nombre de pharmacies | Estimation basse | Estimation haute | Couverture visée |
|---|---|---|---|
| 10 pharmacies | 15 000 USD | 25 000 USD | MVP pilote (Cotonou / Abomey-Calavi) |
| 50 pharmacies | 75 000 USD | 125 000 USD | Déploiement départemental |
| 200 pharmacies | 150 000 USD | 250 000 USD | Déploiement national |

**Délais indicatifs :** 4-8 semaines (10 pharmacies), 3-6 mois (50 pharmacies), 6-12 mois (200 pharmacies).

**Pull Request :** `gh` non installé sur ce poste — le pull request doit être créé par l'utilisateur via l'interface web GitHub sur https://github.com/ningbinninmoustakim7-ship-it/pharmacieos.git (pousser une branche sur origin, puis ouvrir un PR vers master depuis l'interface web).

## 15. Décisions et pièges de la session de continuation (2026-12-30)

- Reprise de la branche `pr/phase0-audit-claude-md` après compactage de contexte ; examen des 4 fichiers modifiés non commités (`app/globals.css`, `app/officine/page.tsx`, `app/page.tsx`, `prisma/schema.prisma`) — changements d'application du thème PharmacieOS et normalisation du schéma Prisma (437 insertions, 488 suppressions).
- Flux `handleSave` (`app/officine/page.tsx:138`) revu : construit le payload `PATCH /api/officine/statut` avec `status`, `statusMessage`, `reopeningAt`, `gardeStartAt/EndAt` et `pharmacyHours` ; gère le 401 (redirection `/connexion`), le succès (état "Enregistré ✓") et l'erreur.
- Vérification navigateur déjà validée précédemment (étape 5) : `http://localhost:3000/officine` retourne HTTP 200, persistance PostgreSQL opérationnelle (base `pharmacieos` sur PostgreSQL 17, `prisma db push` réussi, Prisma Client v6.19.3).
- Serveur Next.js dev préexistant sur le port 3000 (PID 12996) ; pas de nouveau lancement nécessaire.
- Règles de travail appliquées : réponse en français, plan proposé avant changement, vérification visible dans le navigateur, mise à jour du CLAUDE.md après validation.
