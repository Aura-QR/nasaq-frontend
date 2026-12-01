const AR = "٠١٢٣٤٥٦٧٨٩";

// Matches URLs/emails and Latin words that contain digits (e.g. "mp4", "H2O",
// "x2"), so those are left alone. Everything else gets its 0-9 replaced.
const KEEP = /(https?:\/\/\S+|www\.\S+|\S+@\S+\.\S+|[A-Za-z]+\d+[A-Za-z\d]*|\d+[A-Za-z]+[A-Za-z\d]*)/g;

export const toArabicDigits = (value) => {
  if (value === null || value === undefined) return value;
  const text = String(value);
  let out = "";
  let last = 0;
  for (const m of text.matchAll(KEEP)) {
    out += text.slice(last, m.index).replace(/[0-9]/g, (d) => AR[d]);
    out += m[0];
    last = m.index + m[0].length;
  }
  return out + text.slice(last).replace(/[0-9]/g, (d) => AR[d]);
};
