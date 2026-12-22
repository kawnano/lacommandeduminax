const format = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" });

/** Le jour à Paris, AAAA-MM-JJ. */
export const jourParis = (d: Date) => format.format(d);
