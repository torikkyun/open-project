import { cn } from "cn";

export function TaskKeyButton({
  label,
  onOpen,
  className,
}: {
  label: string;
  onOpen: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "shrink-0 whitespace-nowrap font-mono text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground",
        className,
      )}
    >
      {label}
    </button>
  );
}
