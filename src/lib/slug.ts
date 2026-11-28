/**
 * Devanagari → readable Latin slug, so URLs look like
 * /news/lucknow-mein-sadak-hadsa-k3x9 instead of percent-encoded Hindi.
 * Simplified Hunterian-style transliteration with schwa deletion at word end.
 */
const VOWELS: Record<string, string> = {
  "अ": "a", "आ": "aa", "इ": "i", "ई": "ee", "उ": "u", "ऊ": "oo", "ऋ": "ri",
  "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au", "ऑ": "o",
};
const MATRAS: Record<string, string> = {
  "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "u", "ृ": "ri",
  "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ॉ": "o", "ॅ": "e",
};
const CONSONANTS: Record<string, string> = {
  "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "n",
  "च": "ch", "छ": "chh", "ज": "j", "झ": "jh", "ञ": "n",
  "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n",
  "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
  "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m",
  "य": "y", "र": "r", "ल": "l", "व": "v", "ळ": "l",
  "श": "sh", "ष": "sh", "स": "s", "ह": "h",
  "क़": "q", "ख़": "kh", "ग़": "g", "ज़": "z", "ड़": "d", "ढ़": "dh", "फ़": "f", "य़": "y",
};
const NUKTA_BASE: Record<string, string> = {
  "क": "क़", "ख": "ख़", "ग": "ग़", "ज": "ज़", "ड": "ड़", "ढ": "ढ़", "फ": "फ़", "य": "य़",
};
const DIGITS = "०१२३४५६७८९";
const VIRAMA = "्";
const NUKTA = "़";

export function transliterate(input: string): string {
  const chars = Array.from(input.normalize("NFC"));
  let out = "";
  for (let i = 0; i < chars.length; i++) {
    let c = chars[i];
    if (chars[i + 1] === NUKTA && NUKTA_BASE[c]) {
      c = NUKTA_BASE[c];
      i++;
    }
    if (CONSONANTS[c]) {
      out += CONSONANTS[c];
      const next = chars[i + 1];
      if (next === VIRAMA) {
        i++;
      } else if (next && MATRAS[next]) {
        out += MATRAS[next];
        i++;
      } else {
        // inherent 'a' — dropped at word end (schwa deletion)
        const isWordEnd = !next || !/[ऀ-ॿ]/.test(next);
        if (!isWordEnd) out += "a";
      }
    } else if (VOWELS[c]) {
      out += VOWELS[c];
    } else if (MATRAS[c]) {
      out += MATRAS[c];
    } else if (c === "ं" || c === "ँ") {
      out += "n";
    } else if (c === "ः") {
      out += "h";
    } else if (DIGITS.includes(c)) {
      out += String(DIGITS.indexOf(c));
    } else if (c === "।" || c === "॥") {
      out += " ";
    } else {
      out += c;
    }
  }
  return out;
}

export function slugify(input: string, max = 80): string {
  const s = transliterate(input)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  return cut.slice(0, cut.lastIndexOf("-") > 20 ? cut.lastIndexOf("-") : max).replace(/-+$/, "");
}

/** Short unique suffix so two stories with the same headline never collide. */
export function articleSlug(title: string) {
  const base = slugify(title, 70) || "khabar";
  const suffix = Date.now().toString(36).slice(-5);
  return `${base}-${suffix}`;
}
