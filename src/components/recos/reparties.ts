/** Ce que répond, un instant, la figurine de celui à qui on réagit (Recos, Tierlist). */
export const REPARTIES: Record<"aime" | "nul", Record<string, string>> = {
  aime: { nain: "Je te l'avais dit.", ours: "Je le savais !", gorille: "Voilà.", parrain: "Tu as du goût, petit.", chat: "Enfin quelqu'un.", durag: "De rien.", coureur: "Bonne recrue.", randonneur: "Ravi.", gobelin: "Le roi a toujours raison." },
  nul: { nain: "Tu n'es plus invité.", ours: "Tu me fais de la peine.", gorille: "Refais une série.", parrain: "On en reparlera.", chat: "Tu n'as rien compris.", durag: "Pas remboursé.", coureur: "Je te vends.", randonneur: "Dommage.", gobelin: "Au cachot." },
};
