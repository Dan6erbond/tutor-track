type DateInput = string | Date;

const format = (value: DateInput, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(undefined, options).format(new Date(value));

export const formatDate = (value: DateInput) => format(value, {});

export const formatWeekday = (value: DateInput) =>
  format(value, { weekday: "short", month: "short", day: "numeric" });

export const formatMonth = (value: DateInput) =>
  format(value, { month: "short" });

export const formatDayOfMonth = (value: DateInput) =>
  String(new Date(value).getDate());

export const formatTime = (value: DateInput) =>
  format(value, { hour: "2-digit", minute: "2-digit" });

/** Amount in Swiss francs, the only currency the app knows. */
export const formatMoney = (amount: number) =>
  new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "CHF",
  }).format(amount);

export const formatHours = (minutes: number) =>
  new Intl.NumberFormat(undefined, {
    style: "unit",
    unit: "hour",
    maximumFractionDigits: 2,
  }).format(minutes / 60);

/** Up to `max` initials of a name, "?" when there is none. */
export const initials = (name: string | null | undefined, max = 1) =>
  name
    ?.trim()
    .split(/\s+/)
    .map((word) => word.charAt(0))
    .join("")
    .slice(0, max)
    .toUpperCase() || "?";
