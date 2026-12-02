import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { DatePickerField } from "./date-picker-field";
import { todayISO } from "@/utils/date-format";

function renderPicker(value: string | null = null) {
  const onChange = vi.fn();
  render(
    <DatePickerField
      value={value}
      onChange={onChange}
      label="Hạn chót"
      clearable
    />,
  );
  return { onChange };
}

function gridDay(value: string) {
  const day = screen
    .getAllByRole("gridcell")
    .find((cell) => cell.dataset.value === value);
  if (!day) throw new Error(`Không thấy ngày ${value}`);
  return day;
}

test("typing a date commits an ISO value", async () => {
  const user = userEvent.setup();
  const { onChange } = renderPicker();
  const input = screen.getByRole("textbox", { name: "Hạn chót" });
  await user.click(input);
  await user.type(input, todayISO());
  await user.keyboard("{Enter}");
  expect(onChange).toHaveBeenLastCalledWith(todayISO());
});

test("the calendar opens and another day can be chosen", async () => {
  const user = userEvent.setup();
  const today = todayISO();
  const { onChange } = renderPicker(today);
  await user.click(
    screen.getByRole("button", { name: "Mở lịch Hạn chót" }),
  );
  const target = `${today.slice(0, 7)}-${today.endsWith("-15") ? "16" : "15"}`;
  await user.click(gridDay(target));
  expect(onChange).toHaveBeenLastCalledWith(target);
});

test("the today preset selects today", async () => {
  const user = userEvent.setup();
  const { onChange } = renderPicker();
  await user.click(
    screen.getByRole("button", { name: "Mở lịch Hạn chót" }),
  );
  await user.click(screen.getByRole("button", { name: "Hôm nay" }));
  expect(onChange).toHaveBeenLastCalledWith(todayISO());
});

test("the dense field matches the list control metrics", async () => {
  const user = userEvent.setup();
  render(
    <DatePickerField
      value={null}
      onChange={() => {}}
      label="Hạn chót"
      size="sm"
      variant="ghost"
    />,
  );
  const input = screen.getByRole("textbox", { name: "Hạn chót" });
  expect(input.className).toContain("h-7");
  expect(input.className).toContain("text-sm");
  expect(input.className).toContain("border-transparent");
  expect(
    screen.getByRole("button", { name: "Mở lịch Hạn chót" }).className,
  ).toContain("size-6");

  await user.click(screen.getByRole("button", { name: "Mở lịch Hạn chót" }));
  const grid = document.querySelector('[data-slot="calendar-grid"]');
  expect(grid?.className).toContain("w-64");
  expect(screen.getAllByRole("gridcell")[0]?.className).toContain("size-8");
});

test("the default field keeps the roomier control", () => {
  render(
    <DatePickerField value={null} onChange={() => {}} label="Hạn chót" />,
  );
  const input = screen.getByRole("textbox", { name: "Hạn chót" });
  expect(input.className).toContain("h-9");
  expect(input.className).toContain("text-sm");
});

test("clear reports a null value", async () => {
  const user = userEvent.setup();
  const { onChange } = renderPicker(todayISO());
  await user.click(screen.getByRole("button", { name: "Xóa Hạn chót" }));
  expect(onChange).toHaveBeenLastCalledWith(null);
});

test("invalid typed date restores the previous value and reports an error", async () => {
  const user = userEvent.setup();
  const { onChange } = renderPicker("2026-12-05");
  const input = screen.getByRole("textbox", { name: "Hạn chót" });
  await user.clear(input);
  await user.type(input, "32/13/2026{Enter}");
  await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Ngày không hợp lệ"));
  expect((screen.getByRole("textbox", { name: "Hạn chót" }) as HTMLInputElement).value).toBe("05/12/2026");
  expect(onChange).not.toHaveBeenCalledWith("2026-13-32");
});
