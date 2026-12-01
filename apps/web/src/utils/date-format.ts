const WEEKDAYS_SHORT = ["CN", "Th 2", "Th 3", "Th 4", "Th 5", "Th 6", "Th 7"];

function atNoon(iso: string) {
  return new Date(`${iso}T12:00:00Z`);
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

export function todayISO() {
  const date = new Date();
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function formatDateShort(iso: string) {
  const date = atNoon(iso);
  return `${pad(date.getUTCDate())}/${pad(date.getUTCMonth() + 1)}/${date.getUTCFullYear()}`;
}

export function weekdayShort(iso: string) {
  return WEEKDAYS_SHORT[atNoon(iso).getUTCDay()];
}
