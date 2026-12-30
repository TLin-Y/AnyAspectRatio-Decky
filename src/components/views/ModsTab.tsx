import { Fragment, useEffect, useState } from "react";
import {
  Navigation,
  PanelSectionRow,
  showModal,
} from "@decky/ui";
import { openFilePicker } from "@decky/api";
import type { FileSelectionType } from "@decky/api";
import { getCredits, importOfflinePack, clearLocalData, updateDependencies, DEFAULT_PICKER_DIRECTORY } from "../../services/callables";
import { showErrorModal } from "../../services/modals";
import { Button, ButtonRow, GroupBar, Heading, Info, Name, PageButton, Section, SmallButton, Status, SubPage } from "./ui";
import { GameFilter } from "./GameFilter";
import { ModCount, ModList, supportedGames } from "./SupportedGames";
import { useRemembered } from "../../services/remembered";
import { createStore } from "../../services/store";
import { useManualRefresh } from "../../services/manualRefresh";
import { CleanupModal } from "../modals/CleanupModal";
import { errorText, formatBytes, formatCatalogUpdate } from "../../services/formatters";
import type { CreditsInfo } from "../../services/types";
import { t } from "../../i18n";

const OWNER = "TLin-Y";
const SUPPORTERS = ["Adrenadylan", "SanjiSasuke", "Mike", "woasnoafloaf", "G3dE0nn"];
/** Found or fixed something in the plugin or a mod: merged pull requests and external/THANKS.md. */
const CONTRIBUTORS = ["Khazar321", "Mezigore", "minh-dat"];

/** An action reports beside its button: the update button is above the authors, the file buttons are below them. */
type ActionPlace = "update" | "files";
// Outlives the tab: a running import must keep showing its progress when the tab is shown again.
const actionStore = createStore({ busy: false, status: "", shownAt: "files" as ActionPlace, completions: 0 });

const updateAction = (patch: Partial<ReturnType<typeof actionStore.get>>) => actionStore.set({ ...actionStore.get(), ...patch });

type Author = CreditsInfo["authors"][number];

// "https://codeberg.org/Lyall" -> "Codeberg"
const siteName = (url: string) => {
  const site = new URL(url).hostname.replace(/^www\./, "").split(".")[0];
  return site.charAt(0).toUpperCase() + site.slice(1);
};

const Thanks = () => (
  <Section title={t("Special thanks")}>
    {[{ title: t("Supporters"), names: SUPPORTERS }, { title: t("Contributors"), names: CONTRIBUTORS }].map(({ title, names }) => (
      <PanelSectionRow key={title}>
        <Info>{title}</Info>
        <Info level="text">{names.join(" · ")}</Info>
      </PanelSectionRow>
    ))}
  </Section>
);

function AuthorPage({ author, offline, onBack }: { author: Author; offline: boolean; onBack: () => void }) {
  const links = [...(author.url ? [{ label: siteName(author.url), url: author.url }] : []), ...author.support];
  return (
    <SubPage onBack={onBack}>
      <Section>
        <PanelSectionRow><Button onClick={onBack}>{t("Back")}</Button></PanelSectionRow>
        <PanelSectionRow>
          <Name title>{author.name}</Name>
          {author.external && (
            <Info>{t("These mods may not be redistributed, but they are free for anyone to download and use. Please visit the original page for more details.")}</Info>
          )}
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonRow wrap>
            {links.map((link) => (
              <SmallButton key={link.url} disabled={offline} onClick={() => Navigation.NavigateToExternalWeb(link.url)}>{link.label}</SmallButton>
            ))}
          </ButtonRow>
        </PanelSectionRow>
      </Section>
      {author.name === OWNER && <Thanks />}
      <Section title={t("Mods")} count={<ModCount mods={author.mods} />}><ModList mods={supportedGames([author])} /></Section>
    </SubPage>
  );
}

async function runAction<T extends { warning?: string | null; [key: string]: unknown }>(
  shownAt: ActionPlace,
  title: string,
  action: () => Promise<T>,
  doneMessage: string | ((result: T) => string),
  onDone: () => void,
  pendingMessage = t("Working..."),
) {
  if (actionStore.get().busy) return;
  updateAction({ busy: true, status: pendingMessage, shownAt });
  try {
    const result = await action();
    const message = typeof doneMessage === "function" ? doneMessage(result) : doneMessage;
    updateAction({ status: result.warning ? `${message} ${result.warning}` : message });
    onDone();
  } catch (reason) {
    updateAction({ status: "" });
    showErrorModal(title, errorText(reason));
  } finally {
    updateAction({ busy: false, completions: actionStore.get().completions + 1 });
  }
}

export function ModsTab({ onDataChanged }: { onDataChanged: () => void }) {
  const manualRefresh = useManualRefresh();
  const [query, setQuery] = useRemembered("mods.filter", "");
  const [listing, setListing] = useRemembered("mods.listing", false);
  const [authorName, setAuthorName] = useRemembered<string | null>("mods.author", null);
  const [credits, setCredits] = useState<CreditsInfo | null>(null);
  const [error, setError] = useState("");
  const { busy, status, shownAt, completions } = actionStore.use();

  useEffect(() => {
    let cancelled = false;
    getCredits().then(
      (value) => {
        if (!cancelled) {
          setCredits(value);
          setError("");
        }
      },
      (reason) => {
        if (!cancelled) setError(errorText(reason));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [completions]);

  const importRepositoryZip = async () => {
    let picked;
    try {
      picked = await openFilePicker(
        0 as FileSelectionType,
        DEFAULT_PICKER_DIRECTORY,
        true,
        false,
        undefined,
        ["zip"],
      );
    } catch {
      return;
    }
    await runAction(
      "files",
      t("Import failed"),
      () => importOfflinePack(picked.realpath || picked.path),
      t("Offline pack imported."),
      onDataChanged,
    );
  };

  const confirmDeleteLocalData = () =>
    showModal(
      <CleanupModal
        onConfirm={(choice) => runAction(
          "files",
          t("Delete failed"),
          () => clearLocalData(choice.caches, choice.logs, choice.downloads),
          t("Selected local files deleted."),
          onDataChanged,
        )}
      />,
    );

  const author = credits?.authors.find(({ name }) => name === authorName);
  if (credits && author) {
    return <AuthorPage author={author} offline={credits.offline_mode} onBack={() => setAuthorName(null)} />;
  }

  const all = credits ? supportedGames(credits.authors) : [];
  const listed = credits && query.trim() ? supportedGames(credits.authors, query) : all;
  const pack = credits?.pack;
  const statusFor = (place: ActionPlace) => <Status>{shownAt === place && status}</Status>;
  return (
    <>
      <Section title={t("Mods")}>
        {credits && (
          <>
            <PanelSectionRow>
              <GroupBar name={t("All supported games")} count={<ModCount mods={all} />} open={listing} onToggle={() => setListing((latest) => !latest)} />
            </PanelSectionRow>
            {listing && (
              <>
                <PanelSectionRow><GameFilter name="mods filter" value={query} onChange={setQuery} /></PanelSectionRow>
                {listed.length ? <ModList mods={listed} showAuthors />
                  : <PanelSectionRow><Info role="status">{t("No games match \"{filter}\".", { filter: query.trim() })}</Info></PanelSectionRow>}
              </>
            )}
          </>
        )}
        {manualRefresh && (
          <PanelSectionRow>
            <Button
              disabled={busy || !credits || credits.offline_mode}
              onClick={() => runAction(
                "update",
                t("Update failed"),
                updateDependencies,
                formatCatalogUpdate,
                onDataChanged,
                t("Checking the repository for updates..."),
              )}
            >
              {t("Update catalog & mods")}
            </Button>
          </PanelSectionRow>
        )}
        {statusFor("update")}
        {error && <PanelSectionRow><Info role="alert" level="critical">{error}</Info></PanelSectionRow>}
      </Section>
      {credits && (
        <Section title={t("Authors")}>
          <PanelSectionRow><Info>{t("Thank you to every author. Your free, public fixes let us enjoy our games on the screens we love.")}</Info></PanelSectionRow>
          {credits.authors.map((entry, index, authors) => (
            <Fragment key={`${entry.name}|${entry.url}`}>
              {entry.external && !authors[index - 1]?.external && (
                <PanelSectionRow><Heading>{t("External Source (untested)")}</Heading></PanelSectionRow>
              )}
              <PanelSectionRow>
                <PageButton name={entry.name} on={entry.mods.some((mod) => mod.applied)} onClick={() => setAuthorName(entry.name)}><ModCount mods={entry.mods} /></PageButton>
              </PanelSectionRow>
            </Fragment>
          ))}
        </Section>
      )}
      {credits && <Thanks />}
      {/* This belongs below the authors: wait for them instead of jumping down when they load. */}
      {(credits || error) && (
        <Section title={t("Local files")}>
          <PanelSectionRow>
            <Button disabled={busy} onClick={importRepositoryZip}>{t("Import offline mods pack")}</Button>
          </PanelSectionRow>
          <Status level="info">
            {pack && (pack.file_count
              ? t("local files: {count}, {size}", { count: pack.file_count, size: formatBytes(pack.size_bytes) })
              : t("no offline pack imported"))}
          </Status>
          {statusFor("files")}
          <PanelSectionRow>
            <Button kind="danger" disabled={busy} onClick={confirmDeleteLocalData}>{t("Delete all local files and caches")}</Button>
          </PanelSectionRow>
        </Section>
      )}
    </>
  );
}
