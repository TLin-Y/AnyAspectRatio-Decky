import { editInDialog } from "../modals/TextInputModal";
import { Clamp, Info, InputBox, InputRow } from "./ui";
import { t } from "../../i18n";

/** A value shown as a button; pressing it edits the value in a dialog, and OK commits it. */
export function EditableValue({
  label,
  name = label,
  value,
  onCommit,
  numeric = false,
  inline = false,
  disabled = false,
  placeholder,
}: {
  label?: string;
  /** Tells this value from the others on the page when it has no label. */
  name?: string;
  value: string;
  onCommit: (value: string) => void;
  numeric?: boolean;
  /** The label beside a short value instead of above it. */
  inline?: boolean;
  disabled?: boolean;
  placeholder?: string;
}) {
  const edit = async () => {
    const next = await editInDialog(label ?? t("Edit"), value, numeric);
    if (next !== null && next !== value) onCommit(next);
  };
  const box = <InputBox opens={name} empty={!value} disabled={disabled} onClick={edit}><Clamp lines={inline ? 1 : 2}>{value || (placeholder ?? t("Not set"))}</Clamp></InputBox>;
  if (inline) return <InputRow label={label}>{box}</InputRow>;
  return (
    <div style={{ width: "100%" }}>
      {label && <Info>{label}</Info>}
      {box}
    </div>
  );
}
