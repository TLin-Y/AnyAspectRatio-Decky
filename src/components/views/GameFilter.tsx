import { TextField } from "@decky/ui";
import { INLINE_TEXT_INPUT } from "../../services/platform";
import { editInDialog } from "../modals/TextInputModal";
import { ButtonRow, InputBox, SmallButton } from "./ui";
import { t } from "../../i18n";

function SearchIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true" style={{ flex: "0 0 auto" }}>
      <circle cx="6.5" cy="6.5" r="5" fill="none" stroke="currentColor" strokeWidth="2" />
      <line x1="10.5" y1="10.5" x2="15" y2="15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** `name` tells the filters of the tabs apart: the focus goes back to the one whose dialog closed. */
export function GameFilter({ name, value, onChange }: { name: string; value: string; onChange: (value: string) => void }) {
  const clear = value ? (
    <SmallButton fit large onClick={() => onChange("")}>
      {t("Clear")}
    </SmallButton>
  ) : null;

  if (INLINE_TEXT_INPUT) {
    return (
      <ButtonRow className="aar-filter">
        <div style={{ flex: 1, minWidth: 0 }}>
          <TextField
            value={value}
            aria-label={t("Filter games by name")}
            onChange={(event) => onChange(event.currentTarget.value)}
          />
        </div>
        {clear}
      </ButtonRow>
    );
  }

  const edit = async () => {
    const next = await editInDialog(t("Filter games by name"), value);
    if (next !== null) onChange(next.trim());
  };
  return (
    <ButtonRow>
      <InputBox opens={name} large empty={!value} onClick={edit}>
        <SearchIcon />
        <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {value || t("Filter games by name")}
        </span>
      </InputBox>
      {clear}
    </ButtonRow>
  );
}
