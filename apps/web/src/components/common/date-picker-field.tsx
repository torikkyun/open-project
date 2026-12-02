import { cn } from "cn";
import { useId, useState } from "react";
import { CalendarDays, X } from "lucide-react";
import {
  DatePicker,
  DatePickerClear,
  DatePickerContent,
  DatePickerInput,
  DatePickerPreset,
  DatePickerTrigger,
} from "@ui-sdk/react/date-picker";

import { DatePickerCalendar } from "./date-picker-calendar";
import { formatDateShort, todayISO, weekdayShort } from "@/utils/date-format";

export function DatePickerField({
  value,
  onChange,
  label,
  min,
  max,
  disabled = false,
  clearable = false,
  variant = "default",
  size = "default",
  className,
  inputClassName,
  quietEmpty = false,
  hasError = false,
  errorDescriptionId,
}: {
  value: string | null;
  onChange: (value: string | null) => void;
  label: string;
  min?: string;
  max?: string;
  disabled?: boolean;
  clearable?: boolean;
  variant?: "default" | "ghost";
  size?: "default" | "sm";
  className?: string;
  inputClassName?: string;
  quietEmpty?: boolean;
  hasError?: boolean;
  errorDescriptionId?: string;
}) {
  const today = todayISO();
  const dense = size === "sm";
  const [invalid, setInvalid] = useState(false);
  const [revision, setRevision] = useState(0);
  const errorId = useId();

  function checkInvalid(input: HTMLInputElement) {
    window.setTimeout(() => {
      if (!input.validity.valid) {
        setInvalid(true);
        setRevision((current) => current + 1);
      }
    }, 0);
  }

  return (
    <DatePicker
      key={revision}
      value={value}
      onValueChange={(next) => {
        setInvalid(false);
        onChange(typeof next === "string" ? next : null);
      }}
      locale="vi-VN"
      weekStartsOn={1}
      min={min}
      max={max}
      today={today}
      disabled={disabled}
      presentation="auto"
    >
      <div
        className={cn(
          "group/date flex min-w-0 items-center",
          dense ? "gap-1" : "gap-1.5",
          className,
        )}
      >
        <div className="relative min-w-0 flex-1">
          <DatePickerInput
            aria-label={label}
            aria-invalid={invalid || hasError || undefined}
            aria-describedby={invalid ? errorId : errorDescriptionId}
            placeholder={quietEmpty && !value ? "–" : "dd/mm/yyyy"}
            onBlur={(event) => checkInvalid(event.currentTarget)}
            onKeyUp={(event) => {
              if (event.key === "Enter") checkInvalid(event.currentTarget);
            }}
            onInput={() => setInvalid(false)}
            className={cn(
              "w-full min-w-0 rounded-lg border text-foreground tabular-nums transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50",
              variant === "ghost"
                ? "border-transparent bg-transparent hover:border-input"
                : "border-input bg-background shadow-xs dark:bg-input/30",
              dense ? "h-7 pr-6 pl-1.5 text-sm" : "h-9 pr-8 pl-2 text-sm",
              inputClassName,
              (invalid || hasError) && "border-destructive",
            )}
          />
          <DatePickerTrigger
            aria-label={`Mở lịch ${label}`}
            className={cn(
              "absolute top-1/2 right-0 flex -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
              dense ? "size-6" : "size-8",
              quietEmpty && !value && "opacity-0 group-hover/date:opacity-100 group-focus-within/date:opacity-100",
            )}
          >
            <CalendarDays
              className={dense ? "size-3.5" : "size-4"}
              aria-hidden="true"
            />
          </DatePickerTrigger>
        </div>
        {!dense && value ? (
          <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-meta font-medium text-muted-foreground">
            {weekdayShort(value)}
          </span>
        ) : null}
        {clearable && value ? (
          <DatePickerClear
            aria-label={`Xóa ${label}`}
            className={cn(
              "flex shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
              dense ? "size-7" : "size-8",
            )}
          >
            <X className="size-3.5" aria-hidden="true" />
          </DatePickerClear>
        ) : null}
      </div>
      {invalid && <span id={errorId} className="block max-w-36 text-xs whitespace-normal text-destructive" role="alert">Ngày không hợp lệ. Giá trị trước đã được khôi phục.</span>}
      <DatePickerContent
        sideOffset={dense ? 4 : 6}
        className={cn(
          "w-auto border border-border/70 bg-popover text-popover-foreground shadow-surface",
          dense ? "rounded-lg p-2.5" : "rounded-xl p-3",
        )}
      >
        <DatePickerCalendar compact={dense} />
        <div
          className={cn(
            "flex items-center justify-between gap-3 border-t border-border/60",
            dense ? "mt-2 pt-2" : "mt-3 pt-2.5",
          )}
        >
          <span className="text-meta text-muted-foreground">
            Hôm nay · {formatDateShort(today)}
          </span>
          <DatePickerPreset
            value={today}
            className="rounded-md px-2 py-1 text-xs font-medium text-primary transition-colors outline-none hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring"
          >
            Hôm nay
          </DatePickerPreset>
        </div>
      </DatePickerContent>
    </DatePicker>
  );
}
