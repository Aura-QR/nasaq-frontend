const timeFormatter = new Intl.DateTimeFormat("ar", {
  hour: "numeric",
  minute: "2-digit",
});

export const formatEarlyLeaveTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : timeFormatter.format(date);
};
