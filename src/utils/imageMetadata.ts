/**
 * Image processing utilities:
 * - Client-side WebP thumbnail generator
 * - WebP & PNG metadata embedder / extractor
 */

export interface ImageProcessingResult {
  thumbnailBlob: Blob;
  width: number;
  height: number;
  sizeBytes: number;
}

/**
 * Generates an optimized WebP thumbnail and measures image dimensions.
 */
export async function processImageUpload(file: Blob): Promise<ImageProcessingResult> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const width = img.naturalWidth;
    const height = img.naturalHeight;

    // Target max thumbnail dimension 480px
    const maxDim = 480;
    let thumbW = width;
    let thumbH = height;

    if (thumbW > maxDim || thumbH > maxDim) {
      if (thumbW > thumbH) {
        thumbH = Math.round((thumbH * maxDim) / thumbW);
        thumbW = maxDim;
      } else {
        thumbW = Math.round((thumbW * maxDim) / thumbH);
        thumbH = maxDim;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = thumbW;
    canvas.height = thumbH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get 2D canvas context');

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, thumbW, thumbH);

    const thumbnailBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        b => {
          if (b) resolve(b);
          else reject(new Error('Canvas toBlob failed'));
        },
        'image/webp',
        0.85
      );
    });

    return {
      thumbnailBlob,
      width,
      height,
      sizeBytes: file.size,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = e => reject(e);
    img.src = src;
  });
}

/**
 * Embeds prompt recipe metadata into a PNG Blob using a standard `tEXt` chunk.
 */
export async function embedMetadataInPNG(pngBlob: Blob, metadata: Record<string, any>): Promise<Blob> {
  const arrayBuffer = await pngBlob.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);

  // PNG Signature: 89 50 4E 47 0D 0A 1A 0A
  if (bytes[0] !== 0x89 || bytes[1] !== 0x50 || bytes[2] !== 0x4e || bytes[3] !== 0x47) {
    return pngBlob; // Not a standard PNG, return as is
  }

  const keyword = 'promptstruct';
  const textValue = JSON.stringify(metadata);

  const encoder = new TextEncoder();
  const keywordBytes = encoder.encode(keyword);
  const textBytes = encoder.encode(textValue);

  // tEXt chunk data: keyword + null separator (0x00) + text
  const chunkDataLength = keywordBytes.length + 1 + textBytes.length;
  const chunkData = new Uint8Array(chunkDataLength);
  chunkData.set(keywordBytes, 0);
  chunkData[keywordBytes.length] = 0x00;
  chunkData.set(textBytes, keywordBytes.length + 1);

  // Create full chunk: 4 bytes length + 4 bytes chunkType ("tEXt") + data + 4 bytes CRC
  const chunkLength = 12 + chunkDataLength;
  const chunk = new Uint8Array(chunkLength);
  const view = new DataView(chunk.buffer);

  view.setUint32(0, chunkDataLength);
  chunk[4] = 0x74; // 't'
  chunk[5] = 0x45; // 'E'
  chunk[6] = 0x58; // 'X'
  chunk[7] = 0x74; // 't'
  chunk.set(chunkData, 8);

  const crc = calculateCRC32(chunk.subarray(4, 8 + chunkDataLength));
  view.setUint32(8 + chunkDataLength, crc);

  // Insert chunk right after IHDR chunk (typically byte 33)
  // IHDR starts at 8, length is 13, plus 12 header/crc bytes = 33
  const insertIndex = 33;
  const newBytes = new Uint8Array(bytes.length + chunk.length);
  newBytes.set(bytes.subarray(0, insertIndex), 0);
  newBytes.set(chunk, insertIndex);
  newBytes.set(bytes.subarray(insertIndex), insertIndex + chunk.length);

  return new Blob([newBytes], { type: 'image/png' });
}

/**
 * Extracts embedded metadata from PNG or WebP files if present.
 */
export async function extractMetadataFromImage(file: Blob): Promise<Record<string, any> | null> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const textDecoder = new TextDecoder('utf-8', { fatal: false });

    // Check PNG
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
      let offset = 8;
      const view = new DataView(arrayBuffer);

      while (offset < bytes.length - 8) {
        const length = view.getUint32(offset);
        const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));

        if (type === 'tEXt' || type === 'iTXt') {
          const chunkData = bytes.subarray(offset + 8, offset + 8 + length);
          const nullIndex = chunkData.indexOf(0x00);
          if (nullIndex !== -1) {
            const keyword = textDecoder.decode(chunkData.subarray(0, nullIndex));
            const content = textDecoder.decode(chunkData.subarray(nullIndex + 1));

            if (keyword === 'promptstruct') {
              return JSON.parse(content);
            }
            if (keyword === 'prompt' || keyword === 'parameters') {
              // ComfyUI / Automatic1111 metadata format
              try {
                return JSON.parse(content);
              } catch {
                return { rawPrompt: content };
              }
            }
          }
        }
        offset += 12 + length;
      }
    }

    // Check WebP RIFF
    if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) {
      const fullText = textDecoder.decode(bytes);
      const marker = 'promptstruct:';
      const foundIndex = fullText.indexOf(marker);
      if (foundIndex !== -1) {
        const jsonStart = foundIndex + marker.length;
        const jsonEnd = fullText.indexOf('</xmpmeta>', jsonStart);
        const jsonStr = jsonEnd !== -1 ? fullText.substring(jsonStart, jsonEnd) : fullText.substring(jsonStart);
        return JSON.parse(jsonStr.trim());
      }
    }
  } catch (err) {
    console.warn('Metadata parsing error:', err);
  }
  return null;
}

// CRC32 implementation for PNG chunks
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c;
}

function calculateCRC32(buf: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
