import { cn } from "cn";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  CalendarDay,
  CalendarGrid,
  CalendarHeading,
  CalendarNext,
  CalendarPrevious,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
} from "@ui-sdk/react/date-picker";

export function DatePickerCalendar({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? "w-64" : "w-72"}>
      <div
        className={cn(
          "flex items-center justify-between gap-2",
          compact ? "h-7" : "h-8",
        )}
      >
        <CalendarPrevious
          aria-label="Tháng trước"
          className={cn(
            "inline-flex items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
            compact ? "size-6" : "size-7",
          )}
        >
          <ChevronLeft
            className={compact ? "size-3.5" : "size-4"}
            aria-hidden="true"
          />
        </CalendarPrevious>
        <CalendarHeading
          className={
            compact
              ? "text-compact font-medium text-foreground"
              : "text-sm font-medium text-foreground"
          }
        />
        <CalendarNext
          aria-label="Tháng sau"
          className={cn(
            "inline-flex items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
            compact ? "size-6" : "size-7",
          )}
        >
          <ChevronRight
            className={compact ? "size-3.5" : "size-4"}
            aria-hidden="true"
          />
        </CalendarNext>
      </div>
      <CalendarGrid
        className={cn(
          "table-fixed",
          compact ? "mt-2 w-64" : "mt-3 w-72",
        )}
      >
        <CalendarWeekdays>
          {(index) => (
            <CalendarWeekday
              index={index}
              className="px-0.5 pb-2 text-center text-meta font-medium whitespace-nowrap text-muted-foreground uppercase"
            />
          )}
        </CalendarWeekdays>
        <CalendarWeeks>
          {(cell) => (
            <CalendarDay
              value={cell.date}
              className={cn(
                "rounded-lg p-0 text-center align-middle tabular-nums outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring data-[outside]:text-muted-foreground/40 data-[today]:ring-1 data-[today]:ring-primary/50 data-[selected]:bg-primary/10 data-[selected]:font-semibold data-[selected]:text-primary",
                compact ? "size-8 text-compact" : "size-9 text-sm",
              )}
            />
          )}
        </CalendarWeeks>
      </CalendarGrid>
    </div>
  );
}
