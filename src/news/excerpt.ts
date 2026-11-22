export function toExcerpt(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }

  const shortenedText = text.slice(0, maxLength);
  const lastSpaceIndex = shortenedText.lastIndexOf(' ');

  let cutIndex = maxLength;

  if (lastSpaceIndex > 0) {
    cutIndex = lastSpaceIndex;
  }

  return `${shortenedText.slice(0, cutIndex)}…`;
}
