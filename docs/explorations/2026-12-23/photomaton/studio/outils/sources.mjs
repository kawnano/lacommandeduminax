// Où sont les modèles des autres équipes : à côté de ce dossier une fois les branches réunies, sinon dans le dossier commun de la session.
import fs from "node:fs";
import path from "node:path";
const voisin = (nom, temoin) => [path.join(import.meta.dirname, "../../..", nom), `/mnt/project-files/explorations-2026-12-23/${nom}`].find((d) => fs.existsSync(path.join(d, temoin)));
export const BAZAR = voisin("bazar", "ajustements.json"), LOGES = voisin("loges", "compagnons3d");
