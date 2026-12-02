import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";

export function InlineName({
  name,
  label,
  disabled,
  onSave,
}: {
  name: string;
  label: string;
  disabled: boolean;
  onSave: (name: string) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState(name);
  const cancelled = useRef(false);
  useEffect(() => setDraft(name), [name]);

  async function save() {
    if (cancelled.current) {
      cancelled.current = false;
      return;
    }
    const next = draft.trim();
    if (!next || next === name) {
      setDraft(name);
      return;
    }
    if (!(await onSave(next))) setDraft(name);
  }

  return (
    <Input
      aria-label={label}
      value={draft}
      disabled={disabled}
      maxLength={100}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => void save()}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
        if (event.key === "Escape") {
          cancelled.current = true;
          setDraft(name);
          event.currentTarget.blur();
        }
      }}
      className="min-w-0 flex-1"
    />
  );
}
