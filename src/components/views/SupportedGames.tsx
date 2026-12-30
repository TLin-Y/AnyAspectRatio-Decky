import { PanelSectionRow } from "@decky/ui";
import { matchesQuery } from "../../services/gameFilter";
import { catalogGame } from "../../services/gameTitle";
import type { CreditsInfo } from "../../services/types";
import { ScrollText } from "./ScrollText";
import { AppliedCount, ModRow } from "./ui";

export type Mod = { id: string; game: string; version?: string; authors: string[]; applied: boolean };

/** The mods that match the query, each once: the applied ones first, then by game name. */
export function supportedGames(authors: CreditsInfo["authors"], query = ""): Mod[] {
  const entries = new Map<string, Mod>();
  for (const author of authors) {
    for (const { id, name, version, applied } of author.mods) {
      const entry = entries.get(id) ?? { id, game: catalogGame(name), version, authors: [], applied };
      entry.authors.push(author.name);
      entries.set(id, entry);
    }
  }
  return [...entries.values()]
    .filter(({ game, id }) => matchesQuery(query, [game, id.replace(/-/g, " ")]))
    .sort((a, b) => Number(b.applied) - Number(a.applied) || a.game.localeCompare(b.game));
}

export const ModCount = ({ mods }: { mods: { applied: boolean }[] }) => (
  <AppliedCount applied={mods.filter((mod) => mod.applied).length} total={mods.length} />
);

/** The one list of mods, for all of them, a search and an author's page. */
export const ModList = ({ mods, showAuthors = false }: { mods: Mod[]; showAuthors?: boolean }) => (
  <PanelSectionRow>
    <ScrollText>
      {mods.map(({ id, game, version, authors, applied }) => (
        <ModRow
          key={id} name={game} on={applied}
          details={[showAuthors && authors.join(", "), version && `v${version}`].filter(Boolean).join(" · ")}
        />
      ))}
    </ScrollText>
  </PanelSectionRow>
);
