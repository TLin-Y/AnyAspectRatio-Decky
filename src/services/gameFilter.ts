import type { SupportedGame } from "./types";

// Without accents and signs, so "pokemon" finds "Pokémon" and "ori" finds "Ori™".
const plain = (text: string) => text.normalize("NFKD").replace(/[\u0300-\u036f™®©]/g, "").toLowerCase();
const words = (text: string) => plain(text).split(/[^\p{L}\p{N}.]+/u).filter(Boolean);
/** "METAL GEAR SOLID 4" -> "mgs4", "FINAL FANTASY VII REBIRTH" -> "ffviir": numbers count in full. */
const shortName = (name: string) => words(name).map((word) => (/^(\d.*|[ivx]+)$/.test(word) ? word : word[0])).join("");

/** Every word of the query must appear in one of the names or start a name's short form, ignoring case. */
export function matchesQuery(query: string, names: (string | undefined)[]): boolean {
  const wanted = plain(query).split(/\s+/).filter(Boolean);
  if (!wanted.length) return true;
  const known = names.filter((name): name is string => !!name);
  const haystack = plain(known.join(" "));
  const short = known.map(shortName);
  return wanted.every((word) => haystack.includes(word) || (word.length > 1 && short.some((name) => name.startsWith(word))));
}

export const gameMatchesFilter = (game: SupportedGame, query: string) =>
  matchesQuery(query, [game.app_name, game.steam_name, game.mod_name]);
