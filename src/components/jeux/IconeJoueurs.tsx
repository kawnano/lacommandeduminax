/** Une personne ou deux : seul ou à plusieurs, comme sur la pastille. */
export function IconeJoueurs({ seul }: { seul: boolean }) {
  return seul ? (
    <svg className="cj-ic" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 21c1-4 4-6 7.5-6s6.5 2 7.5 6" />
    </svg>
  ) : (
    <svg className="cj-ic cj-ic-large" viewBox="0 0 28 24" aria-hidden="true">
      <circle cx="9" cy="8" r="3.6" />
      <circle cx="19.5" cy="8.5" r="3.2" />
      <path d="M2 21c.8-3.6 3.6-5.6 7-5.6s6.2 2 7 5.6M17 15.6c3.6-.4 7.2 1.4 8.4 5.4" />
    </svg>
  );
}
