export const maxBodyBytes = 16 * 1024;

export function measureJsonBody(body: object) {
  const bytes = new TextEncoder().encode(JSON.stringify(body)).byteLength;
  return { bytes, excess: Math.max(0, bytes - maxBodyBytes) };
}
