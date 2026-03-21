const hashtagRegex = /#[A-Za-z0-9_]+/g;

export function extractHashtags(text: string) {
  const matches = text.match(hashtagRegex) || [];
  const cleaned = matches
    .map((t) => t.slice(1).toLowerCase())
    .filter(Boolean)
    .slice(0, 20);
  return Array.from(new Set(cleaned));
}

const stopwords = new Set([
  "the",
  "and",
  "for",
  "with",
  "this",
  "that",
  "you",
  "your",
  "our",
  "from",
  "into",
  "just",
  "today",
  "tomorrow",
  "next",
  "new",
  "are",
  "was",
  "were",
  "a",
  "an",
  "to",
  "of",
  "in",
  "on",
  "at",
  "as",
  "it",
  "is",
]);

export function extractKeywords(text: string) {
  return text
    .toLowerCase()
    .replaceAll(/https?:\/\/\S+/g, " ")
    .replaceAll(/#[A-Za-z0-9_]+/g, " ")
    .replaceAll(/[^a-z0-9\s]/g, " ")
    .split(/\s+/g)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3)
    .filter((t) => !stopwords.has(t))
    .slice(0, 80);
}

