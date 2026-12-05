export const DEFAULT_HARIOM_PHONE = '7772864837';

export interface WhatsAppPhotoShareParams {
  ownerPhone?: string | null;
  categoryName: string;
  photoLabel: string;
  photoUrl: string;
}

export function normalizeIndianWhatsAppNumber(phone?: string | null): string {
  const digits = String(phone || DEFAULT_HARIOM_PHONE).replace(/\D/g, '');
  if (!digits) return `91${DEFAULT_HARIOM_PHONE}`;
  if (digits.length === 10) return `91${digits}`;
  if (digits.startsWith('91') && digits.length === 12) return digits;
  return digits;
}

export function resolveAbsolutePhotoUrl(photoUrl: string): string {
  const trimmed = String(photoUrl || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
  }
  return trimmed;
}

export function buildBilingualWhatsAppMessage({
  categoryName,
  photoLabel,
  photoUrl,
}: Omit<WhatsAppPhotoShareParams, 'ownerPhone'>): string {
  const fullUrl = resolveAbsolutePhotoUrl(photoUrl);
  const safeCategory = categoryName.trim() || 'Marble & Tiles';
  const safePhoto = photoLabel.trim() || `${safeCategory} Photo`;

  return [
    'नमस्ते हरिओम जी,',
    '',
    'मुझे आपकी वेबसाइट पर यह फोटो पसंद आई है। मैं इस फोटो के बारे में जानकारी प्राप्त करना चाहता/चाहती हूँ।',
    '',
    `कैटेगरी / Category: ${safeCategory}`,
    `फोटो / Photo: ${safePhoto}`,
    `फोटो लिंक / Photo Link: ${fullUrl}`,
    '',
    'कृपया इसकी कीमत और अन्य जानकारी बताएं।',
    '',
    'Hello Hariom Ji,',
    '',
    'I liked this photo on your website and would like to get more information about it.',
    '',
    `Category: ${safeCategory}`,
    `Photo: ${safePhoto}`,
    `Photo Link: ${fullUrl}`,
    '',
    'Please share its price and other details.',
    '',
    'Thank you.',
  ].join('\n');
}

export function buildWhatsAppShareUrl(params: WhatsAppPhotoShareParams): string {
  const phone = normalizeIndianWhatsAppNumber(params.ownerPhone);
  const message = buildBilingualWhatsAppMessage({
    categoryName: params.categoryName,
    photoLabel: params.photoLabel,
    photoUrl: params.photoUrl,
  });
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export function supportsNativeFileShare(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function'
  );
}

export async function sharePhotoImageFileNatively(
  params: Omit<WhatsAppPhotoShareParams, 'ownerPhone'>
): Promise<'shared' | 'cancelled' | 'unsupported'> {
  if (!supportsNativeFileShare()) return 'unsupported';

  const fullUrl = resolveAbsolutePhotoUrl(params.photoUrl);
  const message = buildBilingualWhatsAppMessage(params);

  try {
    const response = await fetch(fullUrl, { mode: 'cors' });
    if (!response.ok) return 'unsupported';
    const blob = await response.blob();
    const ext = blob.type.includes('png')
      ? 'png'
      : blob.type.includes('webp')
      ? 'webp'
      : 'jpg';
    const safeFileName = `${params.photoLabel.replace(/[^a-zA-Z0-9_-]+/g, '_')}.${ext}`;
    const file = new File([blob], safeFileName, { type: blob.type || 'image/jpeg' });

    if (!navigator.canShare({ files: [file] })) {
      return 'unsupported';
    }

    await navigator.share({
      files: [file],
      title: `${params.categoryName} - ${params.photoLabel}`,
      text: message,
    });
    return 'shared';
  } catch (err: any) {
    if (err?.name === 'AbortError') return 'cancelled';
    return 'unsupported';
  }
}
