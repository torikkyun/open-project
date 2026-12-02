import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { SelectField } from "./select-field";

const options = [
  { value: "all", label: "Tất cả" },
  { value: "one", label: "Một" },
  { value: "two", label: "Hai" },
];

test("select opens and picks an option", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(
    <SelectField
      options={options}
      value={null}
      onValueChange={onChange}
      label="Bộ lọc"
    />,
  );
  await user.click(screen.getByLabelText("Bộ lọc"));
  expect(screen.getByRole("listbox")).toBeTruthy();
  await user.click(screen.getByRole("option", { name: "Hai" }));
  expect(onChange).toHaveBeenCalledWith("two");
});

test("search narrows the options and keyboard picks", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(
    <SelectField
      options={options}
      value={null}
      onValueChange={onChange}
      label="Bộ lọc"
      searchable
      searchLabel="Tìm"
    />,
  );
  await user.click(screen.getByLabelText("Bộ lọc"));
  const search = screen.getByLabelText("Tìm");
  await user.type(search, "mo");
  expect((search as HTMLInputElement).value).toBe("mo");
  expect(screen.queryByRole("option", { name: "Hai" })).toBeNull();
  await user.keyboard("{ArrowDown}{Enter}");
  expect(onChange).toHaveBeenCalledWith("one");
});

test("only renders the empty message when there are no matching options", async () => {
  const user = userEvent.setup();
  render(
    <SelectField
      options={options}
      value={null}
      onValueChange={vi.fn()}
      label="Bộ lọc"
      searchable
      searchLabel="Tìm"
    />,
  );
  await user.click(screen.getByLabelText("Bộ lọc"));
  const search = screen.getByLabelText("Tìm");
  expect(document.querySelector('[data-slot="select-empty"]')).toBeNull();
  await user.type(search, "không khớp");
  expect(screen.getByText("Không có lựa chọn phù hợp.")).toBeTruthy();
  await user.clear(search);
  expect(document.querySelector('[data-slot="select-empty"]')).toBeNull();
});

test("clearable select reports a null value", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(
    <SelectField
      options={options}
      value="one"
      onValueChange={onChange}
      label="Bộ lọc"
      clearable
    />,
  );
  await user.click(screen.getByRole("button", { name: "Bỏ chọn" }));
  expect(onChange).toHaveBeenCalledWith(null);
});
