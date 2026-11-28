export function TaskKeyButton({
  label,
  onOpen,
}: {
  label: string;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="shrink-0 whitespace-nowrap font-mono text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground"
    >
      {label}
    </button>
  );
}
