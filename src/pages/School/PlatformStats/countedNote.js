export function countedNote({ to, countedTo }, today) {
  const end = String(to).slice(0, 10);
  if (end < today || (countedTo != null && String(countedTo).slice(0, 10) >= end)) return null;
  if (countedTo == null) return { kind: "none" };
  return { kind: "until", date: countedTo };
}

export function remoteEmptyHeading(partialNote) {
  return partialNote
    ? "لم ينتهِ أي يوم تعليم عن بُعد في هذه الفترة بعد"
    : "لا توجد أيام تعليم عن بُعد في هذه الفترة";
}
