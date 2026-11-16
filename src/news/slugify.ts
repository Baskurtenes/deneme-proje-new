const TURKISH_CHARACTERS: Record<string, string> = {
  ç: 'c',
  ğ: 'g',
  ı: 'i',
  ö: 'o',
  ş: 's',
  ü: 'u',
};

// Başlığı link için okunabilir bir parçaya çevirir:
// "Yapay Zeka'da Yeni Dönem!" → "yapay-zekada-yeni-donem"
export function slugify(text: string): string {
  return text
    .toLocaleLowerCase('tr')
    .replace(/[çğıöşü]/g, (char) => TURKISH_CHARACTERS[char])
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '');
}
