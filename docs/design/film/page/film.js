// Le film, plan par plan. `d` : durée en secondes ; `r` : répliques [qui, texte] ; `m` : mouvement joué dans l'aperçu ; `img` absent : écran noir.
const FILM = [
  { titre: "La livraison", ou: "Une montagne, la nuit, sous l'orage", plans: [
    { img: "01", d: 3, cadre: "Très gros plan", action: "Des chaussures dans la boue. Un pas. Puis un autre, plus lourd.", r: [["Voix off", "Une commande."]], cam: "Au ras du sol, fixe. La boue gicle vers nous.", son: "Pluie, souffle court. Un tambour à chaque pas.", m: "avance" },
    { img: "02", d: 4, cadre: "Plan très large", action: "Le Randonneur gravit la montagne avec un colis deux fois plus gros que lui. L'IA, sur son épaule, le guide.", r: [["L'IA", "Dans quatre mille mètres, vous êtes arrivé."]], cam: "On recule lentement : la montagne n'en finit pas. Un éclair la découpe.", son: "Tonnerre. Un chœur grave, très sérieux.", m: "recule" },
    { img: "03", d: 2.5, cadre: "Insert", action: "La pluie ruisselle sur l'étiquette. L'IA se penche pour lire.", r: [["Voix off", "Un seul nom."]], cam: "Avancée lente sur le nom.", son: "La pluie seule.", m: "avance" },
    { img: "04", d: 3, cadre: "Contre-plongée", action: "La porte est immense. Le Randonneur pose le colis et frappe trois coups.", r: [], cam: "Fixe, tout en bas, pour l'écraser.", son: "Trois coups qui résonnent. L'orchestre monte.", m: "recule" },
    { img: "05", d: 4, cadre: "Plan moyen", action: "La porte s'ouvre. C'est le Nain, en bonnet de nuit. Il commence déjà à refermer.", r: [["Le Randonneur", "Une commande pour le Minax."], ["Le Nain", "Y a pas de Minax ici."]], cam: "Par-dessus l'épaule du Randonneur.", son: "La musique s'arrête net. On n'entend plus que la pluie.", m: "avance" },
    { img: "06", d: 3.5, cadre: "Gros plan", action: "Le colis s'entrouvre. Une lumière dorée lui monte au visage. La porte s'arrête.", r: [["Le Nain", "… C'est moi, le Minax."]], cam: "On avance jusqu'à ses yeux.", son: "Une seule note, comme un miracle.", m: "avance" },
  ] },
  { titre: "Tout le monde est le Minax", ou: "Dans l'entrée", plans: [
    { img: "07", d: 4, cadre: "Vu depuis le colis", action: "Les autres surgissent derrière lui, un par un. Même le livreur. Seul le Dealer ne dit rien : il nous fait un clin d'œil.", r: [["Le Gorille", "Non, c'est moi."], ["Le Parrain", "C'est moi. Depuis toujours."], ["Le Randonneur", "… Moi aussi."]], cam: "Fixe, du fond du carton. Chaque tête entre dans le cadre.", son: "Un petit choc à chaque tête.", m: "fixe" },
    { img: "08", d: 2, cadre: "Grand angle", action: "Le Gorille règle la question. Le Nain traverse la pièce, joue en avant.", r: [], cam: "Ralenti extrême, puis vitesse réelle.", son: "Silence. CLAC.", m: "secoue" },
    { img: "09", d: 3, cadre: "Le titre", action: "Il s'encastre entre deux mots. Les lettres tremblent, il reste accroché.", r: [["Voix off", "La Commande du Minax."]], cam: "Les lettres nous arrivent dessus.", son: "L'orchestre explose.", m: "recule" },
  ] },
  { titre: "La poursuite", ou: "D'un jeu du site à l'autre, sans s'arrêter", plans: [
    { img: "10", d: 3, jeu: "La course du rat", cadre: "Travelling arrière", action: "Le Roi du mercato détale avec le colis. Le Contrôleur du fisc est sur ses talons.", r: [["Le Contrôleur", "Vous l'avez déclaré, ce colis ?"], ["Le Roi du mercato", "Touche pas à mon colis !"]], cam: "On recule devant eux, à toute vitesse.", son: "Percussions. Des factures qui claquent au vent.", m: "secoue" },
    { img: "11", d: 3, jeu: "La course du rat", cadre: "Contre-plongée", action: "Le Chat tombe d'un balcon et cueille le colis en plein vol.", r: [["Le Chat", "Habiboo."]], cam: "Ralenti. Le ciel bascule.", son: "Tout se coupe, sauf sa voix.", m: "avance" },
    { img: "12", d: 3, jeu: "La lucarne", cadre: "Plan large", action: "Le colis se pose sur le point de penalty. Le Gorille fume. Dans les cages, le Nain regarde ses petites mains.", r: [], cam: "De dos, derrière le gardien.", son: "Le stade se tait. Un cœur qui bat.", m: "avance" },
    { img: "13", d: 3, jeu: "La lucarne", cadre: "Plan taille", action: "Il quitte le terrain, tranquille. Derrière lui, les cages explosent. Il ne se retourne pas.", r: [["Le Nain", "Non."]], cam: "On recule avec lui.", son: "L'explosion, puis la foule.", m: "recule" },
    { img: "14", d: 3, jeu: "Le contrat", cadre: "Plan poitrine", action: "Le colis atterrit sur le bureau du Parrain. Personne ne l'a accusé de rien.", r: [["Le Parrain", "Mon fils, il a jamais volé."]], cam: "Avancée très lente, à la parrain.", son: "Une mandoline. Un ventilateur.", m: "avance" },
    { img: "15", d: 3, cadre: "Plan moyen", action: "Une ruelle. Le Dealer ouvre son manteau.", r: [["Le Dealer", "Le Minax ? J'en ai trois."]], cam: "Caméra à l'épaule, un peu louche.", son: "Une basse, un néon qui grésille.", m: "gauche" },
    { img: "16", d: 3, jeu: "La Tierlist", cadre: "Plan large", action: "L'Ours tombe du ciel, en plein rang D. Il lève les yeux : tout le monde est au-dessus.", r: [], cam: "Fixe. On lui laisse le temps de comprendre.", son: "Le choc, puis un long silence gêné.", m: "fixe" },
    { img: "17", d: 3, jeu: "La Tierlist", cadre: "Contre-plongée", action: "Il attrape le tableau et le retourne.", r: [["L'Ours", "Voilà."]], cam: "Elle pivote avec le tableau.", son: "Un énorme grincement de bois.", m: "recule" },
  ] },
  { titre: "Le Roi gobelin", ou: "Au pied de sa tour, puis tout en haut", plans: [
    { img: "18", d: 3, jeu: "La tour du Roi gobelin", cadre: "Contre-plongée totale", action: "Le tableau bascule et devient une tour sans fin. Ils sont sept, minuscules, en bas.", r: [["Voix off", "Mais tout en haut…"]], cam: "Elle grimpe les étages à toute vitesse.", son: "Le chœur revient, plus fort.", m: "haut" },
    { img: "19", d: 4, jeu: "La tour du Roi gobelin", cadre: "Plan moyen", action: "Le Roi gobelin est assis sur sa fortune. Il les regarde se battre pour un carton.", r: [["Le Roi gobelin", "Est-ce que t'as une tour ?"], ["Le Roi gobelin", "Non ? Les pauvres."]], cam: "Fixe. Il prend son temps.", son: "Une pièce roule et tombe.", m: "avance" },
  ] },
  { titre: "La bataille", ou: "Une plaine, au coucher du soleil", plans: [
    { img: "20", d: 3, cadre: "Plan héroïque", action: "Ils s'alignent, couverts de poussière. L'Ours filme tout pour son direct.", r: [["L'Ours", "Un petit streaaam ?"]], cam: "Très basse, elle glisse de gauche à droite.", son: "Guitare électrique et tambours.", m: "droite" },
    { img: "21", d: 3, cadre: "Plan rapproché", action: "Chacun sort son arme. Le Nain sort une petite cuillère. Tout le monde le regarde.", r: [["Le Nain", "Bah quoi ?"]], cam: "Avancée sur la cuillère, comme sur une épée.", son: "Un tintement ridicule.", m: "avance" },
    { img: "22", d: 4.5, cadre: "Plan large", action: "Les deux armées chargent au ralenti. Entre elles, le Randonneur ramasse son colis et traverse.", r: [["Le Randonneur", "Pardon. Pardon. Excusez-moi."]], cam: "Ralenti extrême. Lui seul marche à vitesse normale.", son: "L'orchestre à fond. Lui, on l'entend très bien.", m: "avance" },
    { d: 1.5, cadre: "Écran noir", action: "Juste avant le choc, tout se coupe. La bataille, on ne la verra jamais.", r: [], cam: "", son: "BOUM. Puis, au loin, des applaudissements.", m: "fixe" },
  ] },
  { titre: "The Jungles", ou: "La cérémonie, le même soir", plans: [
    { img: "23", d: 3, cadre: "Plan de groupe", action: "Les mêmes, au premier rang, en pansements. Ils applaudissent comme si de rien n'était.", r: [], cam: "Elle passe d'un visage à l'autre.", son: "Applaudissements polis.", m: "droite" },
    { img: "24", d: 3, cadre: "Plan taille", action: "Le Roi gobelin ouvre l'enveloppe. Dans la salle, le Nain est déjà debout.", r: [["Le Roi gobelin", "Et la personne la plus inutile de l'année est…"]], cam: "Avancée lente sur l'enveloppe.", son: "Roulement de tambour.", m: "avance" },
    { img: "25", d: 4, cadre: "Plan moyen", action: "Le Nain, en larmes, avec un trophée plus grand que lui.", r: [["Le Nain", "Je voudrais remercier le Minax."], ["Toute la salle", "C'EST QUI ?"]], cam: "Depuis le public.", son: "Violons. Puis la salle entière.", m: "avance" },
  ] },
  { titre: "La fin", ou: "Le logo, puis une scène après le générique", plans: [
    { img: "26", d: 3.5, cadre: "Photo de groupe", action: "Tout le monde prend la pose. Flash. Le logo tombe derrière eux.", r: [["À l'écran", "Les amis passent. Les dossiers restent."], ["À l'écran", "lacommandeduminax.com"]], cam: "Fixe, comme une vraie photo.", son: "Le flash. Dernier accord.", m: "fixe" },
    { img: "27", d: 3.5, cadre: "Après le générique", action: "Retour devant la porte. Le Randonneur attend toujours, sous la pluie.", r: [["Le Randonneur", "Il me faudrait juste une signature…"]], cam: "Fixe. Trop longtemps.", son: "La pluie. Un soupir.", m: "avance" },
    { img: "28", d: 4, cadre: "Contre-plongée", action: "Une ombre immense le recouvre. On ne voit que ses yeux.", r: [["Une voix", "C'est pour moi."]], cam: "On lève la tête en même temps que lui.", son: "Une note très grave.", m: "haut" },
    { img: "29", d: 3.5, cadre: "Dernier plan", action: "Un éclair. L'ombre, c'était le Dealer. Il ouvre son manteau : le Minax, c'est lui, depuis le début.", r: [["Le Randonneur", "C'est vous, le Minax ?"], ["Le Dealer", "Depuis le début."], ["L'IA", "Vous êtes arrivé."]], cam: "Fixe. Le tonnerre, puis plus rien.", son: "Un clin d'œil qui tinte. Noir.", m: "avance" },
  ] },
];
const ROLES = [
  ["randonneur", "Le Randonneur", "Le livreur. Le seul qui travaille."],
  ["fee", "L'IA", "Son GPS. Elle a toujours raison, un peu tard."],
  ["nain", "Le Nain", "Le premier à mentir, le premier à payer."],
  ["gorille", "Le Gorille", "La claque et le penalty."],
  ["chat", "Le Chat", "Tombe du ciel, dit un mot, repart."],
  ["coureur", "Le Roi du mercato", "Court plus vite que le fisc."],
  ["parrain", "Le Parrain", "Se défend avant qu'on l'accuse."],
  ["durag", "Le Dealer", "Ne dit rien. C'est lui, le Minax."],
  ["ours", "L'Ours", "Refuse le rang D. Filme la guerre."],
  ["gobelin", "Le Roi gobelin", "A une tour. Pas toi."],
];
