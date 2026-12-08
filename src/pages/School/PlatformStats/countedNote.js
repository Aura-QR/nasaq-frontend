export function countedNote({ to, countedTo }, today) {
  if (String(to).slice(0, 10) < today) return null;
  if (countedTo == null) return { kind: "none" };
  return { kind: "until", date: countedTo };
}
