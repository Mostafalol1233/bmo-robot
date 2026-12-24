export const MAX_DOCUMENT_BYTES = 3 * 1024 * 1024;

/** Check the encoded request payload before allocating a decoded file buffer. */
export function isDocumentPayloadTooLarge(base64: string): boolean {
  const match = base64.match(/^data:[^;]+;base64,([\s\S]*)$/);
  const encoded = match ? match[1] : base64;
  return encoded.length > Math.ceil(MAX_DOCUMENT_BYTES / 3) * 4;
}
