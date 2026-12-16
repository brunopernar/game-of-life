// Croatian and English swear words and slurs, without accents, as regex pieces.
// "^" = only at the start of a word. "(?!...)" spares ordinary names, such as Pickard or Jebediah.
const WORDS = [
  "kurac", "kurc", "kurv", "jeb(?!ed)", "picka(?!r)", "picke(?!r|t)", "picko", "picku", "pickic", "pizd",
  "govn", "sranj", "usran", "zasran", "posran", "drka", "guzic", "cmar", "drolj", "^peder", "^siptar",
  "fuck", "^shit", "bullshit", "^cunt", "bitch", "whore", "asshole", "pussy", "^slut(?!sk)", "^twat", "^wank",
  "^cock$", "cocksuck", "dickhead", "^penis", "^vagin", "bastard", "nigger", "nigga", "faggot",
];

const LOOKALIKES: Record<string, string> = {
  "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s", "!": "i", "€": "e", đ: "d",
};
const CYRILLIC = "абвгдежзијклмнопрстуфхцчш";
const LATIN = "abvgdezzijklmnoprstufhccs";
[...CYRILLIC].forEach((c, i) => (LOOKALIKES[c] = LATIN[i]));

/** One plain letter for each character, so positions match the original. */
const plain = (c: string) => {
  const base = c.normalize("NFD")[0].toLowerCase();
  return LOOKALIKES[base] ?? LOOKALIKES[c.toLowerCase()] ?? (/[a-z]/.test(base) ? base : " ");
};

const PATTERNS = WORDS.flatMap((word) => {
  const [, start, letters, rest] = word.match(/^(\^?)([a-z]+)(.*)$/)!;
  // "kuuurac" counts too, but a double letter must stay double: Niger is not a slur.
  const runs = letters.match(/(.)\1*/g)!.map((run) => `${run[0]}{${run.length},}`);
  const before = start ? "(?<![a-z])" : "";
  const after = rest === "$" ? "(?![a-z])" : rest;
  return [
    new RegExp(before + runs.join("") + after, "g"),
    new RegExp("(?<![a-z])" + [...letters].join(" +") + "(?![a-z])", "g"), // k u r a c, k.u.r.a.c
  ];
});

/** Replaces all but the first letter of each swear word with asterisks. */
export function censor(name: string): string {
  const characters = [...name];
  const text = characters.map(plain).join("");
  for (const pattern of PATTERNS)
    for (const { index, 0: match } of text.matchAll(pattern)) {
      // Hide the rest of the word as well, so the ending does not give it away.
      const end = index + match.length + text.slice(index + match.length).match(/^[a-z]*/)![0].length;
      for (let i = index + 1; i < end; i++) characters[i] = "*";
    }
  return characters.join("");
}
