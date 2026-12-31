# 31/12, 14 h 55 · Claude (dev-back) · Plus ou moins : toutes les photos regardées

- Tâche : T-plus-ou-moins · suite des PR 240 à 242.

**Fait**
- Les 3 200 photos qui restaient (joueurs, nature, voitures, aliments, astres) ont été regardées telles que la préproduction les sert. 42 étaient mauvaises : 33 remplacées, 9 retirées (le dessin revient : bison rôti, entélodon, arthropleura, mer de Java, Nias, Seram, Duncan Edwards, Tanguy Ndombele, Stéphane Guivarc'h).
- Cas typiques : un animal vivant pour un plat, une plante pour un fruit, une carte de géographie, un joueur de dos ou trop loin.
- Défaut trouvé : les photos très hautes étaient coupées au milieu, donc sans la tête, pour environ 190 joueurs en pied et 28 monuments. On garde maintenant le haut (`HAUT` dans `src/server/catalogue/images.ts`, « h » dans `donnees/photos.ts`).
- L'adresse d'une photo porte l'empreinte de son fichier : une photo changée se voit tout de suite, alors que les téléphones gardent une image un mois.

**À savoir**
- Les 3 760 photos arrivent toutes, mais Wikimedia refuse parfois une demande : la carte garde alors son dessin et la photo vient la fois suivante.
- Une soixantaine de photos de joueurs sont petites (moins de 260 pixels) : un peu floues, gardées faute de mieux sous licence libre.
- Licence GFDL seule refusée (deux belles photos d'ananas et de pastèque écartées pour cela).
- Revu en préproduction après la fusion (PR 245) : les photos changées et les 259 photos très hautes sont bonnes ; les deux derniers joueurs ci-dessus, flou et de dos, retirés ensuite.
