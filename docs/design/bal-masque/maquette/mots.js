// Les cartons du bal : deux mots proches, puis les indices que l'ordinateur sait donner.
// `deux` va avec les deux mots (il ne trahit personne) ; `a` ne va qu'avec le premier, `b` qu'avec le second.
"use strict";
(function () {
  const liste = (t) => t.split(",").map((x) => x.trim());
  const P = (a, b, deux, ia, ib) => ({ mots: [a, b], deux: liste(deux), a: liste(ia), b: liste(ib) });
  const PAIRES = [
    P("Kebab", "Tacos", "Sauce, Viande, Frites, Gras, Alu, Samouraï, Minuit, Barquette, Serviette, Faim", "Broche, Oignon, Salade, Pain, Berlin, Crudités, Tourner, Turquie", "Fromage, Gratiné, Lyon, Galette, Carré, Cordon bleu, Fondu, Plié"),
    P("Vampire", "Zombie", "Mordre, Nuit, Mort, Pâle, Peur, Halloween, Sang, Contagieux, Film, Immortel", "Ail, Cape, Cercueil, Château, Crocs, Miroir, Soleil, Comte", "Cerveau, Lent, Horde, Apocalypse, Cimetière, Virus, Pourri, Grogner"),
    P("Plage", "Piscine", "Maillot, Serviette, Eau, Été, Bronzer, Nager, Bouée, Crème, Tongs, Enfants", "Sable, Vagues, Coquillage, Parasol, Mouette, Château, Marée, Sel", "Chlore, Carrelage, Plongeoir, Bonnet, Longueurs, Vestiaire, Toboggan, Bassin"),
    P("Train", "Avion", "Valise, Retard, Billet, Hublot, Voyage, Siège, Annonce, Quai, Contrôle, Sandwich", "Rails, Gare, Tunnel, Wagon, Grève, Tchou, Locomotive, Composter", "Ailes, Nuages, Turbulences, Décoller, Pilote, Passeport, Oreilles, Altitude"),
    P("Football", "Basket", "Ballon, Équipe, Maillot, Arbitre, Terrain, Match, Dribble, Capitaine, Mercato, Finale", "But, Gardien, Penalty, Pelouse, Hors-jeu, Crampons, Tacle, Corner", "Panier, Dunk, Parquet, Grand, Rebond, Trois points, Jordan, NBA"),
    P("Mariage", "Anniversaire", "Gâteau, Fête, Invités, Cadeaux, Musique, Photos, Danser, Discours, Tenue, Famille", "Alliance, Robe, Mairie, Oui, Bouquet, Voile, Témoin, Lune de miel", "Bougies, Âge, Souffler, Chaque année, Surprise, Vieillir, Ballons, Chanson"),
    P("Dentiste", "Coiffeur", "Fauteuil, Rendez-vous, Miroir, Tête, Attente, Blouse, Magazine, Régulier, Discuter, Peur", "Carie, Douleur, Fraise, Bouche, Anesthésie, Dents, Appareil, Détartrage", "Ciseaux, Shampoing, Dégradé, Tondeuse, Cheveux, Frange, Brushing, Couleur"),
    P("Pizza", "Burger", "Livraison, Fromage, Tomate, Carton, Gras, Soirée, Viande, Partager, Rapide, Dimanche", "Four, Part, Ronde, Italie, Pâte, Ananas, Croûte, Naples", "Steak, Pain, Frites, Cornichon, Étages, Amérique, Drive, Sésame"),
    P("Guitare", "Violon", "Cordes, Bois, Concert, Accorder, Étui, Solo, Doigts, Notes, Manche, Leçons", "Feu de camp, Médiator, Rock, Électrique, Accords, Ampli, Flamenco, Gratter", "Archet, Orchestre, Menton, Classique, Grincer, Stradivarius, Aigu, Chef"),
    P("Chat", "Tigre", "Griffes, Moustaches, Félin, Rayures, Queue, Chasser, Bondir, Pattes, Dormir, Poils", "Litière, Ronronner, Canapé, Croquettes, Souris, Maison, Miauler, Vidéos", "Jungle, Rugir, Dangereux, Cirque, Asie, Sauvage, Orange, Énorme"),
    P("Naruto", "Dragon Ball", "Manga, Japon, Combat, Orange, Entraînement, Anime, Cheveux, Rival, Pouvoir, Enfance", "Ninja, Ramen, Renard, Village, Bandeau, Clones, Hokage, Courir", "Saiyan, Boules, Kamehameha, Nuage, Capsule, Blond, Namek, Crier"),
    P("Mario", "Sonic", "Jeu vidéo, Sauter, Courir, Console, Niveau, Vies, Mascotte, Années 90, Film, Boss", "Plombier, Champignon, Moustache, Princesse, Tuyau, Nintendo, Karting, Casquette", "Bleu, Vitesse, Hérisson, Anneaux, Sega, Boule, Baskets, Loopings"),
    P("Netflix", "YouTube", "Vidéo, Écran, Soirée, Rouge, Lit, Autoplay, Compte, Télé, Trop tard, Recommandé", "Série, Abonnement, Saison, Épisode, Partage, Film, Payer, Doublage", "Pub, Chaîne, Pouce, Commentaires, Gratuit, Tuto, Miniature, Abonnés"),
    P("Harry Potter", "Le Seigneur des anneaux", "Magie, Livre, Saga, Film, Sorcier, Barbe, Fantastique, Quête, Baguette, Long", "École, Cicatrice, Lunettes, Balai, Hibou, Potion, Maisons, Quai", "Hobbit, Bague, Elfe, Volcan, Précieux, Nain, Orques, Marcher"),
    P("Titanic", "Pirates des Caraïbes", "Bateau, Océan, Film, Capitaine, Naufrage, Aventure, Culte, Couler, Trésor, Pont", "Iceberg, Froid, Porte, Amour, Orchestre, Pleurer, 1912, Luxe", "Rhum, Boussole, Épée, Malédiction, Chapeau, Perle, Canon, Drapeau"),
    P("Police", "Pompier", "Sirène, Uniforme, Urgence, Gyrophare, Caserne, Courage, Numéro, Camion, Casque, Métier", "Menottes, Amende, Enquête, Garde à vue, Radar, Voleur, Contrôle, Badge", "Feu, Échelle, Lance, Calendrier, Fumée, Eau, Bal, Rouge"),
    P("Café", "Thé", "Chaud, Tasse, Matin, Sucre, Pause, Boire, Brûlant, Cuillère, Bureau, Petit-déjeuner", "Expresso, Noir, Machine, Grains, Amer, Capsule, Italie, Mousse", "Menthe, Sachet, Infuser, Anglais, Feuilles, Théière, Vert, Maroc"),
    P("Camping", "Randonnée", "Nature, Sac à dos, Dehors, Moustiques, Montagne, Gourde, Été, Vacances, Pluie, Lampe", "Tente, Piquets, Duvet, Réchaud, Feu, Matelas, Caravane, Douches", "Marcher, Chaussures, Sentier, Sommet, Ampoules, Carte, Bâtons, Dénivelé"),
    P("Casino", "Loto", "Argent, Chance, Perdre, Gagner, Hasard, Addiction, Rêver, Numéros, Mise, Jackpot", "Roulette, Jetons, Vegas, Cartes, Croupier, Machine, Tapis, Costume", "Grille, Ticket, Tirage, Boules, Tabac, Samedi, Cocher, Millions"),
    P("Batman", "Spider-Man", "Masque, Héros, Ville, Nuit, Costume, Orphelin, Méchant, Secret, Film, Toit", "Chauve-souris, Riche, Cape, Voiture, Joker, Majordome, Grave, Grotte", "Toile, Araignée, Rouge, Mur, Tante, Lycée, Marvel, Photographe"),
    P("Noël", "Nouvel An", "Décembre, Fête, Repas, Froid, Champagne, Minuit, Famille, Lumières, Vacances, Trop mangé", "Sapin, Cadeaux, Barbe, Cheminée, Rennes, Bûche, Lutins, Chaussettes", "Résolutions, Compte à rebours, Feux, Année, Bonne santé, Confettis, Décompte, Janvier"),
    P("Sieste", "Grasse matinée", "Dormir, Lit, Dimanche, Couette, Repos, Réveil, Flemme, Oreiller, Volets, Bonheur", "Après-midi, Canapé, Vingt minutes, Espagne, Digestion, Hamac, Courte, Crèche", "Matin, Midi, Week-end, Soirée, Brunch, Se lever, Pyjama, Longue"),
  ];
  // Ce que dit quelqu'un qui n'a pas de mot, ou plus d'idée.
  const VAGUES = liste("Classique, Souvenir, Partout, Pratique, Ça dépend, Célèbre, Utile, Ensemble, Plaisir, Sérieux, Habitude, Bruit, Connu, Souvent, Simple, Quotidien, Rare, Cher, Populaire, Ancien, Moderne, Dehors, Maison, Week-end, Enfance, Détente, Passion, Tradition, Mode, Couleur, Grand, Petit, Rapide, Lent, Magique, Naturel, Public, Privé, Matin, Soir");
  const M = { PAIRES, VAGUES };
  globalThis.Mots = M;
})();
