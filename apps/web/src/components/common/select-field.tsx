import type { ReactNode } from "react";
import { useState } from "react";
import { cn } from "cn";
import { Check, ChevronDown, X } from "lucide-react";
import {
  Select,
  SelectClear,
  SelectContent,
  SelectEmpty,
  SelectInput,
  SelectItem,
  SelectItemIndicator,
  SelectList,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";

export type SelectOption = {
  value: string;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
};

export function SelectField({
  options,
  value,
  onValueChange,
  placeholder = "Chọn một mục",
  label,
  searchable = false,
  searchLabel = "Tìm kiếm",
  emptyLabel = "Không có lựa chọn phù hợp.",
  clearable = false,
  clearLabel = "Bỏ chọn",
  disabled = false,
  variant = "default",
  size = "default",
  className,
  contentClassName,
}: {
  options: SelectOption[];
  value: string | null;
  onValueChange: (value: string | null) => void;
  placeholder?: string;
  label: string;
  searchable?: boolean;
  searchLabel?: string;
  emptyLabel?: string;
  clearable?: boolean;
  clearLabel?: string;
  disabled?: boolean;
  variant?: "default" | "ghost";
  size?: "default" | "sm";
  className?: string;
  contentClassName?: string;
}) {
  const selected = options.find((option) => option.value === value) ?? null;
  const [query, setQuery] = useState("");
  const normalizedQuery = query
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .trim();
  const filteredOptions =
    searchable && normalizedQuery
      ? options.filter((option) =>
          option.label
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLocaleLowerCase()
            .includes(normalizedQuery),
        )
      : options;
  const items = filteredOptions.map((option) => ({
    value: option.value,
    label: option.label,
  }));

  return (
    <Select
      items={items}
      value={value}
      onValueChange={(next) => onValueChange(next ?? null)}
      onOpenChange={(open) => {
        if (!open) setQuery("");
      }}
      query={query}
      onQueryChange={setQuery}
      placeholder={placeholder}
      disabled={disabled}
      filter={false}
    >
      <div className={cn("flex min-w-0 items-center gap-1", className)}>
        <SelectTrigger
          aria-label={label}
          title={selected?.label}
          className={cn(
            "inline-flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg border bg-transparent whitespace-nowrap transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 data-placeholder:text-muted-foreground",
            variant === "ghost"
              ? "border-transparent hover:border-input"
              : "border-input dark:bg-input/30",
            size === "sm" ? "h-7 px-1.5 text-sm" : "h-8 px-2 text-sm",
          )}
        >
          {selected?.icon ? (
            <span className="flex size-6 shrink-0 items-center justify-center">
              {selected.icon}
            </span>
          ) : null}
          <SelectValue className="min-w-0 truncate text-left" />
          <ChevronDown
            className="size-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        </SelectTrigger>
        {clearable && selected ? (
          <SelectClear
            aria-label={clearLabel}
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-3.5" aria-hidden="true" />
          </SelectClear>
        ) : null}
      </div>
      <SelectContent
        sideOffset={6}
        className={cn(
          "max-h-(--available-height) w-(--anchor-width) min-w-(--anchor-width) max-w-[calc(100vw-2rem)] overflow-y-auto overscroll-contain rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10",
          contentClassName,
        )}
      >
        {searchable ? (
          <SelectInput
            aria-label={searchLabel}
            placeholder={`${searchLabel}…`}
            className="sticky top-0 z-10 mb-1 h-8 w-full rounded-md border border-input bg-background px-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
          />
        ) : null}
        {filteredOptions.length === 0 ? (
          <SelectEmpty className="px-2 py-3 text-center text-sm text-muted-foreground">
            {emptyLabel}
          </SelectEmpty>
        ) : null}
        <SelectList>
          {filteredOptions.map((option) => (
            <SelectItem
              key={option.value}
              value={option.value}
              label={option.label}
              disabled={option.disabled}
              className="relative flex w-full cursor-default items-center gap-2 rounded-md py-1 pr-8 pl-2 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50"
            >
              {option.icon ? (
                <span className="flex size-6 shrink-0 items-center justify-center">
                  {option.icon}
                </span>
              ) : null}
              <span className="truncate">{option.label}</span>
              <SelectItemIndicator className="absolute right-2 flex size-4 items-center justify-center">
                <Check className="size-4" aria-hidden="true" />
              </SelectItemIndicator>
            </SelectItem>
          ))}
        </SelectList>
      </SelectContent>
    </Select>
  );
}
