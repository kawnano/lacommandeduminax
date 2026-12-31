import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Tes données" };

/** Ce que le site garde sur chacun. Google demande cette page, publique, pour l'import des playlists dans YouTube Music (Recos). */
export default function PageConfidentialite() {
  return (
    <article className="tes-donnees">
      <h1 className="titre-page">Tes données</h1>
      <p>La Commande du Minax est un site entre amis. Pas de publicité, pas de mesure d&apos;audience, rien n&apos;est vendu ni donné.</p>

      <h2>Ce que le site garde</h2>
      <ul>
        <li>Ton pseudo, ta figurine, et ton mot de passe sous une forme illisible (ou la clé de ton appareil).</li>
        <li>Ce que tu y fais : réponses, votes, recos, mots, photos, parties, jeux favoris et temps passé dessus.</li>
        <li>Un cookie pour rester connecté.</li>
      </ul>
      <p>Tout est sur notre serveur, au Royaume-Uni, chez OVHcloud.</p>

      <h2>Si tu lances une bande-annonce</h2>
      <p>Elle se lit avec le lecteur de YouTube, qui ne se charge qu&apos;à ce moment-là. YouTube voit alors ton adresse internet, comme sur son site.</p>
      <h2>Si tu connectes YouTube Music</h2>
      <p>
        L&apos;import de playlists utilise les services API de YouTube. En t&apos;en servant, tu acceptes les <a href="https://www.youtube.com/t/terms">conditions d&apos;utilisation de YouTube</a>, et les <a href="https://policies.google.com/privacy">règles de confidentialité de Google</a> s&apos;appliquent.
      </p>
      <ul>
        <li>Le site lit la playlist que tu choisis et en crée une copie privée dans ton compte. Il ne regarde rien d&apos;autre et ne modifie rien d&apos;autre.</li>
        <li>Il garde l&apos;autorisation de Google, chiffrée, et l&apos;adresse de la copie. Personne d&apos;autre n&apos;y a accès.</li>
        <li>
          Pour arrêter : dans Recos, ouvre Ma liste, puis « Mes applis » et « Déconnecter mon compte YouTube ». L&apos;autorisation est effacée tout de suite, chez nous et chez Google. Tu peux aussi la retirer depuis <a href="https://myaccount.google.com/connections">ton compte Google</a>.
        </li>
      </ul>

      <h2>Voir ou effacer tes données</h2>
      <p>
        Demande-le <Suspense fallback="à l'admin du site">
          <Contact />
        </Suspense>
        . C&apos;est fait sous sept jours.
      </p>
    </article>
  );
}

/** L'adresse vient du serveur (CONTACT_SITE) : elle n'est jamais écrite dans le dépôt, qui est public. */
async function Contact() {
  await connection();
  const adresse = process.env.CONTACT_SITE;
  return adresse ? <a href={`mailto:${adresse}`}>{adresse}</a> : "à l'admin du site";
}
