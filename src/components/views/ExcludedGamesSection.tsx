import { PanelSectionRow, showModal } from "@decky/ui";
import { useEffect, useState } from "react";
import { excludeGame, getCachedScan, includeGame } from "../../services/callables";
import { withSteamNames } from "../../services/steamNames";
import { gameName, type SupportedGame } from "../../services/types";
import { ExcludedGamesPicker, hideableGames } from "./ExcludedGamesPicker";
import { Button, ItemRow, Section } from "./ui";
import { t } from "../../i18n";

/** The excluded games of the last scan, and those saved as excluded that are not on this device now. */
export function ExcludedGamesSection({ saved, disabled, onChanged, onError }: {
  saved?: [key: string, name: string][];
  disabled: boolean;
  onChanged: () => Promise<void>;
  onError: (title: string, error: unknown) => void;
}) {
  const [games, setGames] = useState<SupportedGame[]>([]);
  useEffect(() => {
    let open = true;
    getCachedScan().then(
      (scan) => { if (open && scan) setGames(withSteamNames(scan.report).supported_games); },
      (error) => console.error("Could not read the last scan:", error),
    );
    return () => {
      open = false;
    };
  }, [saved]);

  const present = hideableGames(games);
  const known = new Set(present.map(([key]) => key));
  const excluded = [
    ...present.filter(([, game]) => game.excluded).map(([key, game]) => [key, gameName(game)]),
    ...(saved ?? []).filter(([key]) => !known.has(key)),
  ];

  const change = async (request: () => Promise<unknown>): Promise<boolean> => {
    try {
      await request();
      await onChanged();
      return true;
    } catch (error) {
      onError(t("Could not change the excluded games"), error);
      return false;
    }
  };
  const choose = () => {
    const modal = showModal(
      <ExcludedGamesPicker
        games={games}
        onChange={(key, game, on) => change(() => on ? excludeGame(game.steam_app_id, game.game_path ?? "", gameName(game)) : includeGame(key))}
        closeModal={() => modal.Close()}
      />,
    );
  };

  return (
    <Section title={t("Excluded games")} count={excluded.length || undefined} help={t("This plugin won't touch or apply mods for excluded games.")}>
      {excluded.map(([key, name]) => (
        <ItemRow key={key} action={t("Include")} disabled={disabled} onClick={() => void change(() => includeGame(key))}>{name}</ItemRow>
      ))}
      <PanelSectionRow>
        <Button disabled={disabled || !games.length} onClick={choose}>{t("Choose games")}</Button>
      </PanelSectionRow>
    </Section>
  );
}
