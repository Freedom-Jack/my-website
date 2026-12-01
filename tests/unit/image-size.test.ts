import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { imageSize } from '@/lib/image-size';

describe('imageSize (lib/image-size)', () => {
  it('reads a WebP (the band stills)', () =>
    expect(imageSize(readFileSync('public/scenes/band/writing-wide-a@2x.webp'))).toEqual({
      width: 1966,
      height: 1481,
    }));
  it('reads a PNG', () => expect(imageSize(readFileSync('src/app/apple-icon.png'))).toMatchObject({ width: 180 }));
  it('reads a JPEG (a link-preview card)', () =>
    expect(imageSize(readFileSync('public/og/home.jpg'))).toEqual({ width: 2400, height: 1260 }));
  it('knows nothing else', () => expect(imageSize(new TextEncoder().encode('<svg></svg>'))).toBeNull());
});
