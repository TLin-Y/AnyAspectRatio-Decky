import { Navigation, PanelSectionRow, ToggleField } from "@decky/ui";
import { openAuthorPage } from "../../services/modals";
import { shortPath } from "../../services/formatters";
import { DESKTOP_ACTIONS } from "../../services/platform";
import { applyBlocked, gameKey, modApplied, needsWindowsBuild, type SupportedGame } from "../../services/types";
import { Card, Button, ButtonRow, Info, SmallButton } from "./ui";
import { GameName, GameTitle, gameTags } from "./GameDetails";
import { t } from "../../i18n";

const fileName = (path: string) => path.split(/[\\/]/).pop() ?? path;

type Props = {
  first: SupportedGame;
  game: SupportedGame | undefined;
  groupId: string | null | undefined;
  toggleRevision: number;
  updating: boolean;
  /** The step this game's mod change is on, while it runs. */
  progress: string | null;
  readmeLoading: boolean;
  /** Another card has the same game (a second install): show where this one is. */
  showFolder: boolean;
  onSelect: () => void;
  onApply: (game: SupportedGame, applied: boolean) => void;
  onClear: (game: SupportedGame) => void;
  onEdit: (game: SupportedGame) => void;
  onReadme: (game: SupportedGame) => void;
  onLog: (game: SupportedGame) => void;
  onChooseDownload: (game: SupportedGame) => void;
};

export function GameCard({
  first, game, groupId, toggleRevision, updating, progress, readmeLoading, showFolder,
  onSelect, onApply, onClear, onEdit, onReadme, onLog, onChooseDownload,
}: Props) {
  if (!game) {
    return (
      <Card>
        <PanelSectionRow>
          <ToggleField
            key={`${groupId}-${toggleRevision}`}
            label={<GameName game={first} />}
            description={gameTags(first)}
            checked={false}
            disabled={updating}
            onChange={(checked) => { if (checked) onSelect(); }}
          />
        </PanelSectionRow>
      </Card>
    );
  }

  const authorPage = game.download_page;
  const needsZip = !!authorPage && !game.download_file && game.file_status !== "complete";
  const partial = game.file_status === "partial";
  const canApply = !!game.game_path && !needsZip && !applyBlocked(game);

  return (
    <Card on={modApplied(game)}>
      <PanelSectionRow>
        {game.manual ? <GameTitle game={game} /> : (
          <ToggleField
            key={`${game.steam_app_id}-${toggleRevision}`}
            label={<GameName game={game} />}
            description={gameTags(game)}
            bottomSeparator="none"
            checked={modApplied(game)}
            disabled={updating || !game.game_path || needsZip || (applyBlocked(game) && game.file_status !== "complete")}
            onChange={(checked) => onApply(game, checked)}
          />
        )}
      </PanelSectionRow>
      {showFolder && game.game_path && (
        <PanelSectionRow>
          <Info>{shortPath(game.game_path)}</Info>
        </PanelSectionRow>
      )}
      {game.resolution_mismatch?.emulator && (
        <PanelSectionRow>
          <Info role="alert" level="critical">
            {t("{emulator} runs this game at {resolution}, not this screen's shape. Open the game's settings in {emulator} and pick a resolution under “This screen's shape”.", {
              emulator: game.resolution_mismatch.emulator,
              resolution: game.resolution_mismatch.resolution ?? "",
            })}
          </Info>
        </PanelSectionRow>
      )}
      {game.needs_first_start && (
        <PanelSectionRow>
          <Info role="alert" level="warning">
            {t("Start this game once in Steam, then open the Games tab again.")}
          </Info>
        </PanelSectionRow>
      )}
      {game.native_build && !game.launch_wrapper && (
        <PanelSectionRow>
          <Info role="alert" level="warning">
            {needsWindowsBuild(game)
              ? t("Native {system} build detected — this fix requires the Windows build via Proton/Wine. After choosing Proton in the game's Steam Properties > Compatibility, open the Games tab again.", { system: game.native_build === "macos" ? "macOS" : "Linux" })
              : t("Could not tell which build of this game runs. This fix only works with the Windows build via Proton/Wine. After choosing Proton in the game's Steam Properties > Compatibility, open the Games tab again.")}
          </Info>
        </PanelSectionRow>
      )}
      {groupId && <PanelSectionRow><Info role="status">{t("Selected fix: {mod}", { mod: game.mod_name })}</Info></PanelSectionRow>}
      {groupId && (game.manual || game.file_status === "not_detected") && (
        <PanelSectionRow>
          <Button disabled={updating} onClick={() => onClear(game)}>
            {t("Clear game choice")}
          </Button>
        </PanelSectionRow>
      )}
      <PanelSectionRow>
        <ButtonRow>
          {DESKTOP_ACTIONS && (
            <SmallButton
              onClick={() => DESKTOP_ACTIONS?.openFolder(game)}
              disabled={!game.game_path}
            >
              {t("Open")}
            </SmallButton>
          )}
          {needsZip ? (
            <>
              <SmallButton onClick={() => openAuthorPage(authorPage)}>
                {t("Get")}
              </SmallButton>
              <SmallButton
                disabled={updating}
                onClick={() => onChooseDownload(game)}
              >
                {t("Choose zip")}
              </SmallButton>
            </>
          ) : (
            <>
              {!game.manual && (
                <SmallButton
                  opens={`${gameKey(game)} edit`}
                  onClick={() => onEdit(game)}
                  disabled={updating || !game.game_path}
                >
                  {t("Edit")}
                </SmallButton>
              )}
              <SmallButton
                opens={`${gameKey(game)} readme`}
                onClick={() => authorPage ? Navigation.NavigateToExternalWeb(authorPage) : onReadme(game)}
                disabled={readmeLoading}
              >
                {t("Readme")}
              </SmallButton>
            </>
          )}
          {DESKTOP_ACTIONS?.showArgs && (game.launch_wrapper || game.wine_dll_overrides.length > 0) && (
            <SmallButton
              onClick={() => DESKTOP_ACTIONS?.showArgs?.(game)}
              disabled={!game.game_path}
            >
              {t("Args")}
            </SmallButton>
          )}
          {!!game.log_files?.length && (
            <SmallButton opens={`${gameKey(game)} log`} disabled={updating} onClick={() => onLog(game)}>
              {t("Log")}
            </SmallButton>
          )}
        </ButtonRow>
      </PanelSectionRow>
      {!game.manual && (
        <>
          {(needsZip || game.download_file) && (
            <PanelSectionRow>
              <Info role="status" level={needsZip ? "warning" : "info"}>
                {needsZip
                  ? t("Not hosted here. Get the zip from the author's page, then Scan.")
                  : t("Zip: {file}", { file: fileName(game.download_file ?? "") })}
              </Info>
            </PanelSectionRow>
          )}
          {(game.update_available || partial) && (
            <PanelSectionRow>
              {partial && !canApply ? (
                <Button disabled={updating || !game.game_path} onClick={() => onApply(game, false)}>{t("Remove partial mod files")}</Button>
              ) : (
                <Button kind="main" disabled={updating || !canApply} onClick={() => onApply(game, true)}>
                  {game.mod_version ? t("Update to {version}", { version: `v${game.mod_version}` }) : t("Update")}
                </Button>
              )}
            </PanelSectionRow>
          )}
          {(progress || partial) && (
            <PanelSectionRow>
              <Info role="status" level="warning">
                {progress
                  ? `${progress}...`
                  : t("* Incomplete — {present}/{total} mod files present", {
                    present: game.files_present.length,
                    total: game.files_present.length + game.files_missing.length,
                  })}
              </Info>
            </PanelSectionRow>
          )}
        </>
      )}
    </Card>
  );
}
