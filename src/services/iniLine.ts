/** "Width = 1280 ; pixels" -> its name, value and comment; `before` and `after` are what an edit of the value keeps. A line without "=" is all value. */
export function splitIniLine(line: string) {
  const [, before = "", value = line, after = ""] = /^([^=]+=\s*)(.*?)(\s+[;#].*|\s*)$/.exec(line) ?? [];
  return { name: before.replace("=", "").trim(), value, comment: after.trim().replace(/^[;#]\s?/, ""), before, after };
}

export function isEditableIniLine(line: string): boolean {
  const trimmed = line.trim();
  return (
    trimmed.length > 0 &&
    !/^\[[^\]]*\]\s*(?:[;#].*)?$/.test(trimmed) &&
    !/^[;#]/.test(trimmed)
  );
}
