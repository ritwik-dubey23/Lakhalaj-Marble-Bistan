export const HINDI_CATEGORY_MAP: Record<string, string> = {
  bathroom: 'बाथरूम',
  'bathroom tiles': 'बाथरूम टाइल्स',
  floor: 'फ्लोर',
  'floor tiles': 'फ्लोर टाइल्स',
  flooring: 'फ्लोरिंग',
  parking: 'पार्किंग',
  'parking tiles': 'पार्किंग टाइल्स',
  kitchen: 'किचन',
  'kitchen wall': 'किचन वॉल',
  'kitchen tiles': 'किचन टाइल्स',
  'kitchen platform': 'किचन प्लेटफार्म',
  granite: 'ग्रेनाइट',
  marble: 'मार्बल',
  'wall tiles': 'वॉल टाइल्स',
  wall: 'वॉल',
  elevation: 'एलिवेशन',
  'elevation tiles': 'एलिवेशन टाइल्स',
  stairs: 'सीढ़ियाँ',
  staircase: 'सीढ़ियाँ',
  vitrified: 'विट्रिफाइड',
  quartz: 'क्वार्ट्ज़',
  stand: 'स्टेण्ड',
  stands: 'स्टेण्ड',
  uncategorized: 'अन्य',
};

export function getHindiCategoryName(name: string, savedNameHi?: string): string {
  if (savedNameHi && savedNameHi.trim()) {
    return savedNameHi.trim();
  }
  const normalized = (name || '').toLowerCase().trim();
  if (HINDI_CATEGORY_MAP[normalized]) {
    return HINDI_CATEGORY_MAP[normalized];
  }
  // Partial keyword match fallback for compound custom names
  if (normalized.includes('kitchen') && normalized.includes('wall')) return 'किचन वॉल';
  if (normalized.includes('kitchen')) return 'किचन';
  if (normalized.includes('bath')) return 'बाथरूम';
  if (normalized.includes('floor')) return 'फ्लोर';
  if (normalized.includes('parking')) return 'पार्किंग';
  if (normalized.includes('granite')) return 'ग्रेनाइट';
  if (normalized.includes('elevation')) return 'एलिवेशन टाइल्स';
  if (normalized.includes('wall')) return 'वॉल टाइल्स';
  if (normalized.includes('marble')) return 'मार्बल';
  return '';
}

export function formatBilingualCategory(name: string, savedNameHi?: string): string {
  const english = (name || '').trim();
  const hindi = getHindiCategoryName(english, savedNameHi);
  return hindi ? `${hindi} / ${english}` : english;
}
