import { BadRequestException } from '@nestjs/common';

export const MAX_PROFILE_PHOTO_BYTES = 48 * 1024;
const signatures: Record<string, number[][]> = {
  'image/jpeg': [[0xff, 0xd8, 0xff]],
  'image/png': [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
  'image/webp': [[0x52, 0x49, 0x46, 0x46]],
};

export function decodeProfilePhoto(base64?: string, mimeType?: string) {
  if (!base64 && !mimeType) return undefined;
  if (!base64 || !mimeType || !signatures[mimeType]) {
    throw new BadRequestException('Choose a JPEG, PNG, or WebP profile photo.');
  }
  const bytes = Buffer.from(base64, 'base64');
  if (bytes.length === 0 || bytes.length > MAX_PROFILE_PHOTO_BYTES) {
    throw new BadRequestException('Profile photos must be smaller than 48 KB.');
  }
  const validSignature = signatures[mimeType].some((signature) =>
    signature.every((byte, index) => bytes[index] === byte),
  );
  if (!validSignature || (mimeType === 'image/webp' && bytes.toString('ascii', 8, 12) !== 'WEBP')) {
    throw new BadRequestException('The selected file is not a valid image.');
  }
  return { imageData: bytes, mimeType };
}
