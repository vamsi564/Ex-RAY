// Minimal PNG reader: signature, IHDR dimensions, and a trailing IEND chunk
// (so a half-written file is never accepted as a frame).
const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export function readPngInfo(buffer) {
  if (buffer.length < 33 || !buffer.subarray(0, 8).equals(SIGNATURE)) {
    return {ok: false, reason: 'not a PNG (bad signature or too short)'};
  }
  if (buffer.toString('ascii', 12, 16) !== 'IHDR') {
    return {ok: false, reason: 'first chunk is not IHDR'};
  }
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  const tail = buffer.subarray(buffer.length - 12);
  if (tail.toString('ascii', 4, 8) !== 'IEND') {
    return {ok: false, reason: 'missing IEND chunk (truncated file)', width, height};
  }
  return {ok: true, width, height};
}
