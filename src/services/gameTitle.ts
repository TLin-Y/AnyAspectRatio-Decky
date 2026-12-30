// Publishers write some names in capitals, also within one series (Final Fantasy XIII, FINAL FANTASY XVI).
// Every name is shown, and written in the catalog and the README, in title case instead.
const ABBREVIATIONS = new Set(["AI", "DLC", "DX", "FOV", "GOTY", "HD", "LEGO", "PC", "SUWSF", "VR"]);
const ROMAN_NUMERAL = /^[IVX]+$/;
const SMALL_WORDS = new Set(["a", "an", "and", "at", "for", "from", "in", "of", "on", "or", "the", "to", "with"]);
const CAPITALS = /(?<![\p{L}\p{N}])\p{Lu}[\p{Lu}'’]*\p{Lu}(?![\p{L}\p{N}])/gu;

/** "METAL GEAR SOLID V: THE PHANTOM PAIN" -> "Metal Gear Solid V: The Phantom Pain". Words with a small letter stay as they are. */
export function gameTitle(name: string): string {
  return name.replace(CAPITALS, (word, offset: number) => {
    if (ABBREVIATIONS.has(word) || ROMAN_NUMERAL.test(word)) return word;
    const lower = word.toLowerCase();
    const startsPart = /(^|[:\-–—]\s*)$/.test(name.slice(0, offset));
    return SMALL_WORDS.has(lower) && !startsPart ? lower : lower[0].toUpperCase() + lower.slice(1);
  });
}

/** The game in a catalog name, which ends in the fix: "Nioh 2 - Nioh2Fix" -> "Nioh 2". */
export const catalogGame = (modName: string) => gameTitle(modName.replace(/ - (?!.* - ).*$/, ""));

const letters = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** Steam's name in title case; the catalog's spelling when only capitals and signs differ, as it knows where a subtitle starts. */
export function shownTitle(steamName: string, modName: string): string {
  const own = catalogGame(modName);
  return letters(own) === letters(steamName) ? own : gameTitle(steamName);
}
