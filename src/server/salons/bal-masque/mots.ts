import "server-only";
import type { Lexique, Paire } from "@/lib/bal-masque/regles";
import { CARTONS } from "./cartons";

/**
 * Les cartons du Bal masqué, avec ceux qui sont illustrés (cartons.ts) : deux mots proches, puis les indices que l'ordinateur sait donner. Le premier groupe va avec les
 * deux mots (il ne trahit personne), le deuxième seulement avec le premier mot, le troisième seulement avec le second.
 * Gardés sur le serveur : le navigateur ne reçoit jamais que le mot du joueur.
 */
const liste = (t: string) => t.split(",").map((x) => x.trim());
const P = (a: string, b: string, deux: string, ia: string, ib: string): Paire => ({ genre: "mot", mots: [a, b], deux: liste(deux), a: liste(ia), b: liste(ib) });

export const LEXIQUE: Lexique = {
  paires: [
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
    P("Karaoké", "Concert", "Chanter, Micro, Public, Scène, Crier, Soirée, Ambiance, Paroles, Refrain, Amis", "Faux, Écran, Bar, Timide, Années 80, Duo, Ivre, Honte", "Billet, Festival, Fosse, Rappel, Guitare, Vigile, Tournée, Tympans"),
    P("Fromage", "Beurre", "Lait, Vache, Pain, Frigo, Fondre, Gras, Normandie, Couteau, Jaune, Tartine", "Raclette, Puer, Trous, Plateau, Moisi, Vin, Brebis, Croûte", "Croissant, Doux, Salé, Bretagne, Gâteau, Poêle, Radis, Baratte"),
    P("Ascenseur", "Escalier", "Monter, Étage, Immeuble, Descendre, Voisin, Hall, Palier, Appartement, Courses, Poussette", "Bouton, Panne, Miroir, Silence, Porte, Câble, Coincé, Musique", "Marches, Rampe, Essoufflé, Colimaçon, Tomber, Mollets, Quatre à quatre, Cave"),
    P("Moustique", "Guêpe", "Insecte, Piquer, Été, Voler, Bruit, Pénible, Terrasse, Tuer, Ailes, Bouton", "Nuit, Sang, Oreille, Gratter, Moustiquaire, Citronnelle, Tapette, Lampe", "Rayures, Jaune, Abeille, Nid, Allergie, Sirop, Dard, Pique-nique"),
    P("Barbecue", "Raclette", "Fromage, Amis, Repas, Partager, Charcuterie, Odeur, Chaud, Viande, Trop, Dimanche", "Merguez, Charbon, Jardin, Fumée, Braise, Tablier, Été, Brochette", "Hiver, Pommes de terre, Cornichons, Poêlon, Fondu, Ski, Électrique, Montagne"),
    P("Pirate", "Viking", "Bateau, Barbe, Pillage, Trésor, Mer, Capitaine, Hache, Équipage, Attaque, Série", "Perroquet, Jambe de bois, Rhum, Crochet, Bandeau, Caraïbes, Drapeau, Île", "Casque, Cornes, Nord, Drakkar, Odin, Froid, Bouclier, Norvège"),
    P("Ikea", "Leroy Merlin", "Magasin, Samedi, Meuble, Couple, Parking, Chariot, Perdu, Monter, Étagère, Carton", "Suède, Boulettes, Notice, Clé, Bougies, Flèches, Billy, Canapé", "Bricolage, Perceuse, Peinture, Vert, Vis, Carrelage, Planche, Travaux"),
    P("Tatouage", "Piercing", "Aiguille, Peau, Douleur, Regret, Parents, Salon, Ado, Bras, Cicatriser, Rebelle", "Encre, Dessin, Dragon, Définitif, Prénom, Tribal, Laser, Phrase", "Nombril, Oreille, Trou, Bijou, Langue, Nez, Anneau, Métal"),
    P("Fantôme", "Sorcière", "Halloween, Peur, Nuit, Maison hantée, Magie, Déguisement, Voler, Légende, Rire, Forêt", "Drap, Invisible, Traverser, Blanc, Chaînes, Esprit, Mort, Mur", "Balai, Chaudron, Chapeau, Verrue, Chat noir, Potion, Crapaud, Sort"),
    P("Autoroute", "Rond-point", "Voiture, Route, Priorité, Panneau, Conduire, Permis, Bouchon, Clignotant, Sortie, Klaxon", "Péage, Vitesse, Aire, Vacances, 130, Doubler, Radar, Camion", "Tourner, Gauche, Fleurs, Village, Gilet, Carrousel, Giratoire, Statue"),
    P("Boxe", "Judo", "Combat, Sport, Arbitre, Tomber, Salle, Poids, Champion, Adversaire, Olympique, Entraînement", "Gants, Ring, K.-O., Crochet, Rounds, Mâchoire, Corde, Protège-dents", "Kimono, Ceinture, Tatami, Japon, Prise, Ippon, Saluer, Dojo"),
    P("Instagram", "Snapchat", "Photo, Filtre, Story, Téléphone, Amis, Selfie, Application, Jeunes, Vues, Addictif", "Influenceur, Abonnés, Réels, J'aime, Vacances, Profil, Hashtag, Carré", "Fantôme, Flamme, Jaune, Éphémère, Oreilles de chien, Capture, Dix secondes, Score"),
    P("Bowling", "Pétanque", "Boule, Lancer, Équipe, Viser, Points, Amis, Lourd, Concours, Partie, Rouler", "Quilles, Chaussures, Strike, Piste, Gouttière, Trois trous, Néons, Allée", "Cochonnet, Marseille, Pastis, Sable, Retraités, Tirer, Soleil, Fanny"),
    P("Croissant", "Pain au chocolat", "Boulangerie, Matin, Beurre, Dimanche, Feuilleté, Miettes, Café, Chaud, Tremper, Paris", "Lune, Amandes, Courbé, Jambon, Cornes, Nature, Autriche, Pointe", "Chocolatine, Débat, Barres, Goûter, Toulouse, Rectangle, Enfant, Fondant"),
    P("Google", "Wikipédia", "Internet, Chercher, Savoir, Page, Réponse, Exposé, Gratuit, Site, Tout, Question", "Maps, Moteur, Publicité, Milliards, Traduire, Lettres colorées, Images, Navigateur", "Encyclopédie, Articles, Sources, Dons, Biographie, Copier, Bénévoles, Bleu"),
    P("Prison", "École", "Cour, Sonnerie, Punition, Cantine, Surveillant, Heures, Mur, S'évader, Sortie, Directeur", "Barreaux, Cellule, Juge, Peine, Parloir, Menottes, Voleur, Tunnel", "Cartable, Maîtresse, Récré, Tableau, Devoirs, Notes, Enfants, Trousse"),
    P("Bague", "Montre", "Bijou, Main, Cadeau, Or, Luxe, Porter, Perdre, Vitrine, Brillant, Héritage", "Doigt, Diamant, Fiançailles, Genou, Alliance, Anneau, Rubis, Serment", "Heure, Aiguilles, Poignet, Retard, Suisse, Bracelet, Pile, Rolex"),
    P("Clown", "Magicien", "Spectacle, Cirque, Enfants, Costume, Applaudir, Anniversaire, Tour, Ballons, Scène, Étoiles", "Nez rouge, Maquillage, Peur, Rire, Grandes chaussures, Perruque, Tarte, Triste", "Lapin, Chapeau, Cartes, Baguette, Colombe, Scier, Truc, Disparaître"),
    ...CARTONS,
  ],
  // Ce que dit quelqu'un qui n'a pas de mot, ou plus d'idée.
  vagues: liste("Classique, Souvenir, Partout, Pratique, Ça dépend, Célèbre, Utile, Ensemble, Plaisir, Sérieux, Habitude, Bruit, Connu, Souvent, Simple, Quotidien, Rare, Cher, Populaire, Ancien, Moderne, Dehors, Maison, Week-end, Enfance, Détente, Passion, Tradition, Mode, Couleur, Grand, Petit, Rapide, Lent, Magique, Naturel, Public, Privé, Matin, Soir"),
};
