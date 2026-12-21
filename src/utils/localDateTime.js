const pad2 = (value) => String(value).padStart(2, '0');

export function toLocalDateInputValue(date = new Date()) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function toLocalDateTimeInputValue(date = new Date()) {
  return `${toLocalDateInputValue(date)}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function getTodayAtEndOfDay() {
  const date = new Date();
  date.setHours(23, 59, 0, 0);
  return date;
}

export function getTodayAtAutoPublishTime() {
  const date = new Date();
  date.setHours(0, 1, 0, 0);
  return date;
}

export function parseLocalDateInputValue(value) {
  if (!value) return undefined;
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}
