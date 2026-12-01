const AR = "٠١٢٣٤٥٦٧٨٩";
const LETTER = /\p{L}/u;
const ARABIC = /\p{Script=Arabic}/u;
const KEEP = /https?:\/\/\S+|www\.\S+|\S+@\S+\.\S+|[A-Za-z]+\d+[A-Za-z\d]*|\d+[A-Za-z]+[A-Za-z\d]*/gu;

export const toArabicDigits = (value) => {
  if (value === null || value === undefined) return value;
  return String(value).split(/(\r\n|\r|\n|\u2028|\u2029)/).map((line) => {
    const protectedRanges = [...line.matchAll(KEEP)];
    return line.replace(/[0-9]+/g, (digits, offset) => {
      if (protectedRanges.some((m) => offset < m.index + m[0].length && offset + digits.length > m.index)) return digits;
      const before = Array.from(line.slice(0, offset)).reverse().find((c) => LETTER.test(c));
      const after = before ? undefined : Array.from(line.slice(offset + digits.length)).find((c) => LETTER.test(c));
      const letter = before ?? after;
      return !letter || ARABIC.test(letter)
        ? digits.replace(/[0-9]/g, (d) => AR[d])
        : digits;
    });
  }).join("");
};
