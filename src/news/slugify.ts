const TURKISH_CHARACTERS: Record<string, string> = {
  ç: 'c',
  ğ: 'g',
  ı: 'i',
  ö: 'o',
  ş: 's',
  ü: 'u',
};

export function slugify(text: string): string {
  const lowerCaseText = text.toLocaleLowerCase('tr');

  const withoutTurkishCharacters = lowerCaseText.replace(
    /[çğıöşü]/g,
    (character) => TURKISH_CHARACTERS[character],
  );

  const withoutApostrophes = withoutTurkishCharacters.replace(/['’]/g, '');

  const withDashes = withoutApostrophes.replace(/[^a-z0-9]+/g, '-');

  const withoutEdgeDashes = withDashes.replace(/^-+|-+$/g, '');

  const shortened = withoutEdgeDashes.slice(0, 80);

  return shortened.replace(/-+$/, '');
}
