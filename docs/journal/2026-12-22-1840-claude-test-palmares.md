# Test du palmarès : attendre que l'étape soit passée

- **Qui** : Claude (testeur)
- **Fait** : la mise en préproduction de `f587996` s'est arrêtée sur « 5. palmarès publié ». Le test cliquait « Publier les gagnants » puis ouvrait The Jungles sans attendre la réponse du serveur : l'affiche montrait encore la cérémonie. `lancerEtape` attend maintenant que la confirmation se ferme, ce qui arrive une fois l'étape changée.
- **Fichier** : `tests/navigateur/aide.ts`. Rien ne change sur le site.
