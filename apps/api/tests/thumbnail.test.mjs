import { test } from "node:test";
import assert from "node:assert/strict";
import { sample } from "../src/modules/media/thumbnail.mjs";

for (const channels of [3, 4]) {
  test(`all PNG predictors across skipped rows, ${channels} channels`, () => {
    const width = 641;
    const height = 11;
    const stride = width * channels;
    const pixels = Uint8Array.from(
      { length: height * stride },
      (_, i) => (i * 151 + (i >> 3)) % 256,
    );
    const encoded = [];
    const expected = [];
    for (let y = 0; y < height; y++) {
      const filter = y % 5;
      encoded.push(filter);
      if (y % 3 === 0) expected.push(0);
      for (let x = 0; x < stride; x++) {
        const i = y * stride + x;
        const a = x >= channels ? pixels[i - channels] : 0;
        const b = y ? pixels[i - stride] : 0;
        const c = y && x >= channels ? pixels[i - stride - channels] : 0;
        const p = a + b - c;
        const nearest = [a, b, c].sort(
          (u, v) => Math.abs(p - u) - Math.abs(p - v),
        )[0];
        const predicted = [0, a, b, Math.floor((a + b) / 2), nearest][filter];
        encoded.push(pixels[i] - predicted);
        if (y % 3 === 0 && Math.floor(x / channels) % 3 === 0)
          expected.push(pixels[i]);
      }
    }
    assert.deepEqual(
      sample(Uint8Array.from(encoded), width, height, channels, 3),
      Uint8Array.from(expected),
    );
  });
}

test("maximum pixel count stays inside thumbnail bounds", () => {
  const frame = new Uint8Array((2000 * 4 + 1) * 1250);
  const out = sample(frame, 2000, 1250, 4, 7);
  assert.equal(out.length, (286 * 4 + 1) * 179);
});
