// Metnin başından en fazla maxLength karakterlik bir özet çıkarır; kelimenin
// ortasından kesmemek için son boşlukta durur.
export function toExcerpt(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }

  const cut = text.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(' ');

  return `${cut.slice(0, lastSpace > 0 ? lastSpace : maxLength)}…`;
}
