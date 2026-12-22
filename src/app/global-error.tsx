"use client";

/** La page entière n'a pas pu s'afficher : ni styles ni polices du site ici, juste la phrase et le bouton. */
export default function SiteEnPanne({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="fr">
      <body style={{ display: "grid", placeContent: "center", justifyItems: "center", gap: 16, minHeight: "100vh", margin: 0, padding: 24, background: "#e9ecee", color: "#1d1708", fontFamily: "system-ui, sans-serif", textAlign: "center" }}>
        <title>La Commande du Minax</title>
        <h1 style={{ margin: 0, fontSize: 28 }}>Quelque chose a cassé.</h1>
        <p style={{ margin: 0 }}>Ce n&apos;est pas toi. Réessaie.</p>
        <button type="button" onClick={retry} style={{ minHeight: 52, padding: "0 28px", border: 0, borderRadius: 18, background: "#c62a1b", color: "#fff", font: "inherit", fontWeight: 700, cursor: "pointer" }}>
          Réessayer
        </button>
      </body>
    </html>
  );
}
