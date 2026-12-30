import { PanelSectionRow } from "@decky/ui";
import { Fragment, useState } from "react";
import ReactMarkdown from "react-markdown";
import { isEditableIniLine, splitIniLine } from "../../services/iniLine";
import { ON_WINDOWS } from "../../services/platform";
import { gameName, isFolderGame, modApplied, type ModLogResult, type SupportedGame } from "../../services/types";
import { Button, Heading, Info, LEVEL_COLORS, Name, SubPage, type Level } from "./ui";
import { EditableValue } from "./EditableValue";
import { LogText } from "./LogText";
import { ScrollText } from "./ScrollText";
import { t } from "../../i18n";

/** A setting's name may break between its words, "Anisotropic|Filtering", and not inside one. */
const breakable = (name: string) => name.replace(/([a-z\d])(?=[A-Z])|([_.])(?=.)/g, "$&\u200b");
/** A longer value, such as a path, gets the full width below its name. */
const MAX_INLINE_VALUE = 20;

/** One setting: only its value can be edited. */
function IniSetting({ line, id, disabled, onCommit }: { line: string; id: string; disabled: boolean; onCommit: (line: string) => void }) {
  const { name, value, comment, before, after } = splitIniLine(line);
  return (
    <>
      <EditableValue inline={!!name && value.length <= MAX_INLINE_VALUE} label={name ? breakable(name) : undefined} name={id} value={value} disabled={disabled} onCommit={(next) => onCommit(before + next + after)} />
      {comment && <Info>{comment}</Info>}
    </>
  );
}

function IniText({ line }: { line: string }) {
  const text = line.trim();
  if (!text) return <div style={{ height: "0.5em" }} />;
  if (text.startsWith("[")) return <Heading>{text}</Heading>;
  return <Info>{text.replace(/^[;#]\s?/, "")}</Info>;
}

// Tags hold only letters, digits, - and _, so "4x3-to-16x9" stands for "4:3 -> 16:9", "for-16x10" for "for 16:10" and "v1-2-2" for "v1.2.2".
function tagLabel(tag: string): string {
  return tag
    .replace(/\bv(\d+)-(\d+)-(\d+)\b/g, "v$1.$2.$3")
    .replace(/[-_]/g, " ")
    .replace(/\b(\d{1,2})x(\d{1,2})\b/g, "$1:$2")
    .replace(/(:\d+) to (\d+:)/g, "$1 -> $2")
    .replace(/\b(fov|wip|f9)\b/g, (word) => word.toUpperCase())
    .replace(/\breadme\b/g, "Readme")
    .replace(/^\w/, (letter) => letter.toUpperCase());
}

/** The tags with words of their own; the others are names and numbers. */
const tagText = (tag: string): string => ({
  "read-readme": t("Read Readme"), "back-up-save": t("Back up save"), "may-be-outdated": t("May be outdated"), "set-windowed": t("Set windowed"),
  "set-fullscreen": t("Set fullscreen"), "stretch": t("Stretch"), "text-size": t("Text size"), "proton-only": t("Proton only"),
}[tag] ?? tagLabel(tag));

const LEVEL_ORDER = Object.keys(LEVEL_COLORS);
// A catalog tag is a warning when it starts with one of these words.
const WARNING_TAG = /^(read|back-up|may-be|set|proton-only|game|launcher|stretch)\b/;

export const GameName = ({ game, title }: { game: SupportedGame; title?: boolean }) => <Name on={title || modApplied(game)} title={title}>{gameName(game)}</Name>;

/** The small line under a game's name, the most important first; undefined when there is nothing to say. */
export function gameTags(game: SupportedGame) {
  const tags: { text: string; level: Level }[] = [];
  const add = (level: Level, text: string | false | undefined) => { if (text) tags.push({ text, level }); };
  add("critical", game.offline_only && t("Offline only"));
  add("critical", game.manual && t("Manual install"));
  add("warning", game.update_available && t("New version"));
  for (const tag of game.display_tags ?? []) if (!ON_WINDOWS || tag !== "proton-only") add(WARNING_TAG.test(tag) ? "warning" : "info", tagText(tag));
  add("info", game.source_kind === "local_archive" && t("Custom"));
  add("info", isFolderGame(game) ? t("Folder") : game.matched_by_executable && ".exe");
  add("info", game.runtime);
  if (!tags.length) return undefined;
  tags.sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level));
  return (
    <Info>
      {tags.map(({ text, level }, index) => (
        <Fragment key={text}>{index > 0 && " · "}<span style={{ color: LEVEL_COLORS[level] }}>{text}</span></Fragment>
      ))}
    </Info>
  );
}

export const GameTitle = ({ game, title }: { game: SupportedGame; title?: boolean }) => (
  <div>
    <GameName game={game} title={title} />
    <div>{gameTags(game)}</div>
  </div>
);

/** Below the name on every page of a game: "v1.0.7 · TLin-Y" and its folder. "v? → v1.1.0" when the files there are not from this version. */
function GameFacts({ game }: { game: SupportedGame }) {
  const other = game.files_present.length > 0 && game.installed_version !== game.mod_version;
  const authors = game.mod_authors?.join(", ");
  return (
    <>
      <Info>
        {game.mod_version && (
          <span style={{ color: LEVEL_COLORS[other ? "warning" : "info"] }}>{other && `v${game.installed_version || "?"} → `}v{game.mod_version}</span>
        )}
        {game.mod_version && authors && " · "}
        {authors}
      </Info>
      {game.game_path && <Info>{t("Game folder: {path}", { path: game.game_path })}</Info>}
    </>
  );
}

// img.shields.io/badge/<label>-<message>-<color>: "--" is a dash, "__" an underscore, "_" a space.
const SHIELDS_BADGE = /^https:\/\/img\.shields\.io\/badge\/([^?]+)/;

// The desktop app loads remote images only from raw.githubusercontent.com, so shields.io badges are drawn from their URL text.
function ReadmeImage({ src, alt }: { src?: string; alt?: string }) {
  const parts = SHIELDS_BADGE.exec(src ?? "")?.[1].split(/(?<!-)-(?!-)/).map((part) =>
    decodeURIComponent(part.replace(/--/g, "-").replace(/__?/g, (s) => (s.length === 2 ? "_" : " "))));
  if (parts?.length !== 3) return <img src={src} alt={alt} style={{ maxWidth: "100%", height: "auto" }} />;
  const [label, message, color] = parts;
  const cell = { padding: "4px 8px" };
  return (
    <span title={alt} style={{
      display: "inline-flex", borderRadius: 3, overflow: "hidden", verticalAlign: "middle", margin: "2px 0",
      color: "#fff", fontSize: "0.75em", fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase",
    }}>
      <span style={{ ...cell, background: "#555" }}>{label}</span>
      <span style={{ ...cell, background: /^[0-9a-f]{3,8}$/i.test(color) ? `#${color}` : color }}>{message}</span>
    </span>
  );
}

type Props = {
  game: SupportedGame;
  view: "manage" | "readme" | "log";
  readme: { content: string; loading: boolean };
  logs: ModLogResult[] | null;
  ini: { lines: string[]; loaded: boolean; exists: boolean; saving: boolean; status: string };
  onBack: () => void;
  onIniCommit: (index: number, value: string) => void;
};

export function GameDetails({ game, view, readme, logs, ini, onBack, onIniCommit }: Props) {
  const [showFiles, setShowFiles] = useState(false);
  return (
    <SubPage onBack={onBack}>
      <PanelSectionRow>
        <Button onClick={onBack}>{t("Back to games")}</Button>
      </PanelSectionRow>
      <PanelSectionRow>
        <GameTitle game={game} title />
        <GameFacts game={game} />
      </PanelSectionRow>
      {view === "readme" ? (
        <PanelSectionRow>
          <ScrollText>
            <div className="aar-scroll-pane aar-readme">
              {readme.loading ? t("Loading Readme...") : (
                <ReactMarkdown components={{ img: ({ src, alt }) => <ReadmeImage src={typeof src === "string" ? src : undefined} alt={alt} /> }}>
                  {readme.content}
                </ReactMarkdown>
              )}
            </div>
          </ScrollText>
        </PanelSectionRow>
      ) : view === "log" ? (
        <PanelSectionRow>
          <ScrollText>
            <div className="aar-scroll-pane">
              {logs ? logs.map((entry) => (
                <div key={entry.name}>
                  <Name title>{entry.name}</Name>
                  {"error" in entry ? (
                    <Info role="status" level="warning">{t("Could not load log: {error}", { error: entry.error })}</Info>
                  ) : (
                    <>
                      {entry.truncated && <Info>{t("Showing the last 256 KiB of this log.")}</Info>}
                      <LogText text={entry.content} />
                    </>
                  )}
                </div>
              )) : t("Loading mod log...")}
            </div>
          </ScrollText>
        </PanelSectionRow>
      ) : (
        <>
          {game.mod_files.length > 0 && (
            <PanelSectionRow>
              <Button onClick={() => setShowFiles((shown) => !shown)}>
                {t("Mod files ({count})", { count: game.mod_files.length })}
              </Button>
            </PanelSectionRow>
          )}
          {showFiles && game.mod_files.map((file) => (
            <PanelSectionRow key={file}><Info>{file}</Info></PanelSectionRow>
          ))}
          {game.ini_file ? (
            <>
              <PanelSectionRow><Name title>{t("Configuration: {file}", { file: game.ini_file })}</Name></PanelSectionRow>
              {(!ini.loaded || !ini.exists || ini.saving) && (
                <PanelSectionRow>
                  <Info>
                    {!ini.loaded ? t("Loading INI configuration...") : !ini.exists ? t("INI file is not installed yet.") : t("Saving configuration...")}
                  </Info>
                </PanelSectionRow>
              )}
              {ini.lines.map((line, index) => (
                <PanelSectionRow key={`${game.mod_id}-ini-line-${index}`}>
                  {isEditableIniLine(line) ? (
                    <IniSetting
                      id={`ini ${index}`}
                      line={line}
                      disabled={!ini.loaded}
                      onCommit={(value) => onIniCommit(index, value)}
                    />
                  ) : (
                    <IniText line={line} />
                  )}
                </PanelSectionRow>
              ))}
              {ini.status && <PanelSectionRow><Info role="status" level="text">{ini.status}</Info></PanelSectionRow>}
            </>
          ) : (
            <PanelSectionRow><Info>{t("This mod does not define an INI configuration file.")}</Info></PanelSectionRow>
          )}
        </>
      )}
    </SubPage>
  );
}
