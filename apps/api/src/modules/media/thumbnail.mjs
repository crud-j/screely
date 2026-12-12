// Reconstruct PNG scanlines in V8. Python validates the dimensions, color type,
// filter bytes and inflated length before handing this function a bounded buffer.
export function sample(raw, width, height, channels, step) {
  const stride = width * channels;
  const row = new Uint8Array(stride);
  const corner = new Uint8Array(channels);
  const out = new Uint8Array(
    Math.ceil(height / step) * (1 + Math.ceil(width / step) * channels),
  );
  let dest = 0;
  for (let y = 0; y < height; y++) {
    const offset = y * (stride + 1);
    const mode = raw[offset];
    corner.fill(0);
    for (let i = 0; i < stride; i++) {
      const left = i < channels ? 0 : row[i - channels];
      const up = row[i];
      let predictor = 0;
      if (mode === 1) predictor = left;
      else if (mode === 2) predictor = up;
      else if (mode === 3) predictor = (left + up) >>> 1;
      else if (mode === 4) {
        const channel = i % channels;
        const diagonal = corner[channel];
        corner[channel] = up;
        const a = Math.abs(up - diagonal);
        const b = Math.abs(left - diagonal);
        const c = Math.abs(left + up - 2 * diagonal);
        predictor = a <= b && a <= c ? left : b <= c ? up : diagonal;
      }
      row[i] = raw[offset + 1 + i] + predictor;
    }
    if (y % step === 0) {
      dest++; // The output uses PNG filter zero.
      for (let x = 0; x < stride; x += step * channels)
        for (let k = 0; k < channels; k++) out[dest++] = row[x + k];
    }
  }
  return out;
}
