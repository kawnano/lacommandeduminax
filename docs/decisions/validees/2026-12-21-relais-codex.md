# Relais vers Codex quand Claude est à court

Le PO, 21/12/2026, 9 h (heure de Paris) : « n'oublie pas on arrive à la fin de notre limite il faut que je puisse continuer le travail sur codex naturellement ».

## Ce qui en découle
- Quand la limite de Claude est atteinte, Codex reprend les chantiers en cours, code du site compris (cela élargit, pour ce cas, la règle « Codex n'écrit que dans `docs/design/explorations/` »).
- Codex suit le même règlement (`AGENTS.md`) : rituel de début de session, tâche et journal à jour, une PR par tâche, aucun prénom, aucun emoji, mobile d'abord, pas de nouvelle dépendance externe sans le PO.
- Branches `codex/…`. Le PO fusionne lui-même tant que Claude n'est pas revenu ; la production reste lancée par le PO depuis son Mac.
- Point de départ : `docs/etat.md`, section « Reprendre sur Codex », puis la tâche du chantier (`docs/taches/`).
- Quand Claude revient, il relit les PR et journaux de Codex avant de reprendre.
