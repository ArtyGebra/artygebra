import { app } from '../../config/app.js';
import { fail } from './failure.js';

export async function validate(file) {
  const extension = file.name.toLowerCase().split('.').pop();
  const mime = Object.hasOwn(app.formats, extension) && app.formats[extension];
  if (!file.name.includes('.') || !mime || (file.type && file.type !== mime)) fail('format');
  if (file.size > app.maxBytes) fail('size');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(bytes.buffer);
  let width, height;
  if (mime === 'image/png') {
    if (![137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value)) fail('signature');
    if (bytes.length < 33 || view.getUint32(8) !== 13 || view.getUint32(12) !== 0x49484452) fail('corrupt');
    width = view.getUint32(16);
    height = view.getUint32(20);
  } else {
    if (bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255) fail('signature');
    let offset = 2;
    while (offset + 3 < bytes.length && bytes[offset++] === 255) {
      while (bytes[offset] === 255) offset++;
      const marker = bytes[offset++];
      if (marker === 218 || marker === 217 || offset + 2 > bytes.length) break;
      const size = view.getUint16(offset);
      if (size < 2 || offset + size > bytes.length) break;
      if (marker >= 192 && marker <= 207 && ![196, 200, 204].includes(marker) && size >= 8) {
        height = view.getUint16(offset + 3);
        width = view.getUint16(offset + 5);
        break;
      }
      offset += size;
    }
  }
  if (!width || !height) fail('corrupt');
  if (width * height > app.maxPixels) fail('dimensions');
}
