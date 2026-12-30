import { PanelSectionRow } from "@decky/ui";
import { openFilePicker } from "@decky/api";
import type { FileSelectionType } from "@decky/api";
import { addCustomGameDir, removeCustomGameDir } from "../../services/callables";
import { Button, ItemRow, Section } from "./ui";
import { shortPath } from "../../services/formatters";
import { t } from "../../i18n";

export function GameFoldersSection({
  folders,
  disabled,
  onChanged,
  onError,
}: {
  folders: string[];
  disabled: boolean;
  onChanged: () => Promise<void>;
  onError: (title: string, error: unknown) => void;
}) {
  const add = async () => {
    let picked;
    try {
      picked = await openFilePicker(1 as FileSelectionType, "/home", false, true);
    } catch {
      return; // Picker was dismissed.
    }
    try {
      await addCustomGameDir(picked.realpath || picked.path);
      await onChanged();
    } catch (error) {
      onError(t("Could not add the game folder"), error);
    }
  };

  const remove = async (folder: string) => {
    try {
      await removeCustomGameDir(folder);
      await onChanged();
    } catch (error) {
      onError(t("Could not remove the game folder"), error);
    }
  };

  return (
    <Section title={t("Game folders")} help={t("For games outside Steam. Add a game's folder, or a folder that holds several games.")}>
      {folders.map((folder) => (
        <ItemRow key={folder} action={t("Remove")} disabled={disabled} onClick={() => void remove(folder)}>{shortPath(folder)}</ItemRow>
      ))}
      <PanelSectionRow>
        <Button disabled={disabled} onClick={() => void add()}>
          {t("Add game folder...")}
        </Button>
      </PanelSectionRow>
    </Section>
  );
}
