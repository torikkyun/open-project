export function dateInputValue(value: string | null) {
  return value ? value.slice(0, 10) : "";
}

export function dateValue(value: string) {
  return value ? new Date(`${value}T12:00:00.000Z`).toISOString() : null;
}

export function dateText(value: string) {
  return new Date(value).toLocaleDateString("vi-VN");
}
