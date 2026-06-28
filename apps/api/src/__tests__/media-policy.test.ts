import { describe, expect, it } from 'vitest';
import {
  MAX_PHOTO_BYTES,
  MAX_VIDEO_BYTES,
  classifyMedia,
  parseRangeHeader,
  validateUpload,
} from '../lib/media-policy.js';

describe('media-policy', () => {
  it('classifies allowed MIME types', () => {
    expect(classifyMedia('image/jpeg')).toBe('photo');
    expect(classifyMedia('video/mp4')).toBe('video');
    expect(classifyMedia('application/pdf')).toBeNull();
  });

  it('rejects unsupported or oversized uploads', () => {
    expect(validateUpload('image/png', 1024)).toEqual({ ok: true, kind: 'photo' });
    expect(validateUpload('video/mp4', MAX_VIDEO_BYTES)).toEqual({ ok: true, kind: 'video' });
    expect(validateUpload('video/mp4', MAX_VIDEO_BYTES + 1).ok).toBe(false);
    expect(validateUpload('image/jpeg', MAX_PHOTO_BYTES + 1).ok).toBe(false);
    expect(validateUpload('text/plain', 10).ok).toBe(false);
    expect(validateUpload('image/png', 0).ok).toBe(false);
  });

  it('parses byte-range headers', () => {
    expect(parseRangeHeader(undefined, 1000)).toBeNull();
    expect(parseRangeHeader('bytes=0-99', 1000)).toEqual({ offset: 0, length: 100 });
    expect(parseRangeHeader('bytes=900-', 1000)).toEqual({ offset: 900, length: 100 });
    expect(parseRangeHeader('bytes=-50', 1000)).toEqual({ offset: 950, length: 50 });
    expect(parseRangeHeader('bytes=2000-3000', 1000)).toBeNull();
  });
});
