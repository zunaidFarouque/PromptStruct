import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

function createPNG(width: number, height: number, draw: (x: number, y: number) => [number, number, number, number]): Buffer {
  // RGBA buffer with scanline filter byte (0)
  const rowSize = width * 4 + 1;
  const rawData = Buffer.alloc(rowSize * height);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowSize;
    rawData[rowOffset] = 0; // Filter type: None
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = draw(x, y);
      const pxOffset = rowOffset + 1 + x * 4;
      rawData[pxOffset] = r;
      rawData[pxOffset + 1] = g;
      rawData[pxOffset + 2] = b;
      rawData[pxOffset + 3] = a;
    }
  }

  const compressedData = zlib.deflateSync(rawData);

  // PNG chunks
  function makeChunk(type: string, data: Buffer): Buffer {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const crcBuf = Buffer.alloc(4);
    
    // CRC calculation
    const crc = crc32(Buffer.concat([typeBuf, data]));
    crcBuf.writeUInt32BE(crc, 0);

    return Buffer.concat([len, typeBuf, data, crcBuf]);
  }

  // IHDR chunk
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8 bits per channel
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; // Deflate
  ihdr[11] = 0; // Filter
  ihdr[12] = 0; // Non-interlaced

  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdrChunk = makeChunk('IHDR', ihdr);
  const idatChunk = makeChunk('IDAT', compressedData);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

// Standard CRC32 table
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c;
}

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// Generate icons
const outDir = path.resolve(process.cwd(), 'public/icons');
fs.mkdirSync(outDir, { recursive: true });

function drawIcon(size: number, maskable = false) {
  const center = size / 2;
  const radius = maskable ? size / 2 : size * 0.42;

  return (x: number, y: number): [number, number, number, number] => {
    const dx = x - center;
    const dy = y - center;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (maskable) {
      // Solid dark background for maskable
      const bg = [9, 9, 11, 255]; // #09090b
      // Draw centered layered logo
      const nx = (x - center) / (size * 0.35);
      const ny = (y - center) / (size * 0.35);
      if (Math.abs(nx) < 1 && Math.abs(ny) < 1) {
        // Draw icon shape
        if (Math.abs(nx) + Math.abs(ny) < 1.1) {
          return [244, 244, 245, 255]; // #f4f4f5 zinc-100
        }
      }
      return bg as [number, number, number, number];
    } else {
      // Rounded rect container
      const cornerR = size * 0.22;
      const rx = Math.abs(dx);
      const ry = Math.abs(dy);
      const halfW = size * 0.45;
      const halfH = size * 0.45;

      const insideR = rx <= halfW - cornerR && ry <= halfH - cornerR;
      const insideCorner =
        rx > halfW - cornerR &&
        ry > halfH - cornerR &&
        Math.hypot(rx - (halfW - cornerR), ry - (halfH - cornerR)) <= cornerR;
      const insideEdgeX = rx <= halfW && ry <= halfH - cornerR;
      const insideEdgeY = ry <= halfH && rx <= halfW - cornerR;

      if (insideR || insideCorner || insideEdgeX || insideEdgeY) {
        // Dark background with subtle border
        const isBorder =
          rx > halfW - 2 ||
          ry > halfH - 2 ||
          (rx > halfW - cornerR &&
            ry > halfH - cornerR &&
            Math.hypot(rx - (halfW - cornerR), ry - (halfH - cornerR)) >= cornerR - 2);

        if (isBorder) return [39, 39, 42, 255]; // zinc-800 border

        // Center emblem
        const nx = (x - center) / (size * 0.3);
        const ny = (y - center) / (size * 0.3);
        if (Math.abs(nx) + Math.abs(ny) < 0.95 && Math.abs(nx) + Math.abs(ny) > 0.35) {
          return [250, 250, 250, 255]; // Crisp white emblem
        }
        if (Math.abs(nx) < 0.2 && Math.abs(ny) < 0.2) {
          return [251, 191, 36, 255]; // Amber accent core
        }

        return [9, 9, 11, 255]; // zinc-950 interior
      }
      return [0, 0, 0, 0]; // Transparent outside
    }
  };
}

fs.writeFileSync(path.join(outDir, 'icon-192.png'), createPNG(192, 192, drawIcon(192, false)));
fs.writeFileSync(path.join(outDir, 'icon-512.png'), createPNG(512, 512, drawIcon(512, false)));
fs.writeFileSync(path.join(outDir, 'icon-maskable-192.png'), createPNG(192, 192, drawIcon(192, true)));
fs.writeFileSync(path.join(outDir, 'icon-maskable-512.png'), createPNG(512, 512, drawIcon(512, true)));

console.log('Generated PNG icons successfully!');
