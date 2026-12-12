"""Bounded non-interlaced 8-bit RGB/RGBA PNG decoder. Strip all ancillary metadata."""

import struct
import zlib

SIGNATURE = b"\x89PNG\r\n\x1a\n"
MAX_FILE = 2 * 1024 * 1024
MAX_PIXELS = 2_500_000


def chunk(tag: bytes, data: bytes) -> bytes:
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data))


def encode(width: int, height: int, channels: int, raw: bytes) -> bytes:
    header = struct.pack(">IIBBBBB", width, height, 8, 6 if channels == 4 else 2, 0, 0, 0)
    return (
        SIGNATURE
        + chunk(b"IHDR", header)
        + chunk(b"IDAT", zlib.compress(raw, 4))
        + chunk(b"IEND", b"")
    )


def thumbnail(raw: bytes, w: int, h: int, c: int) -> bytes:
    step = max(1, (max(w, h) + 319) // 320)
    if step == 1:
        return encode(w, h, c, raw)
    width = w * c
    previous = bytearray(width)
    result = bytearray()
    for y in range(h):
        offset = y * (width + 1)
        mode = raw[offset]
        row = bytearray(raw[offset + 1 : offset + 1 + width])
        if mode:
            for i in range(width):
                left = row[i - c] if i >= c else 0
                up = previous[i]
                if mode == 4:
                    corner = previous[i - c] if i >= c else 0
                    p = left + up - corner
                    a, b, d = abs(p - left), abs(p - up), abs(p - corner)
                    predictor = left if a <= b and a <= d else up if b <= d else corner
                else:
                    predictor = left if mode == 1 else up if mode == 2 else (left + up) // 2
                row[i] = (row[i] + predictor) & 255
        previous = row
        if y % step == 0:
            result.append(0)
            for x in range(0, width, c * step):
                result.extend(row[x : x + c])
    return encode((w + step - 1) // step, (h + step - 1) // step, c, bytes(result))


def normalize(data: bytes) -> tuple[int, int, bytes, bytes]:
    if not data.startswith(SIGNATURE) or len(data) > MAX_FILE:
        raise ValueError("PNG required")
    pos = 8
    compressed = bytearray()
    w = h = c = 0
    for _ in range(1024):
        if pos + 12 > len(data):
            raise ValueError("Truncated PNG")
        size = int.from_bytes(data[pos : pos + 4], "big")
        tag = data[pos + 4 : pos + 8]
        end = pos + 8 + size
        payload = data[pos + 8 : end]
        if end + 4 > len(data) or zlib.crc32(tag + payload) != int.from_bytes(
            data[end : end + 4], "big"
        ):
            raise ValueError("Invalid checksum")
        if tag == b"IHDR" and pos == 8 and size == 13:
            w, h, depth, color, compression, filtering, interlace = struct.unpack(
                ">IIBBBBB", payload
            )
            if not (0 < w <= 4096 and 0 < h <= 4096 and w * h <= MAX_PIXELS):
                raise ValueError("Invalid dimensions")
            if depth != 8 or color not in (2, 6) or compression or filtering or interlace:
                raise ValueError("Unsupported PNG format")
            c = 4 if color == 6 else 3
        elif not c:
            raise ValueError("Missing header")
        elif tag == b"IDAT":
            compressed.extend(payload)
        elif tag == b"IEND" and size == 0 and end + 4 == len(data):
            break
        elif tag[0] & 32 == 0 or tag in (b"acTL", b"tRNS"):
            raise ValueError("Unsupported chunk")
        pos = end + 4
    else:
        raise ValueError("Too many chunks")
    length = (w * c + 1) * h
    decoder = zlib.decompressobj()
    raw = decoder.decompress(bytes(compressed), length + 1)
    if len(raw) != length or not decoder.eof or decoder.unused_data or max(raw[:: w * c + 1]) > 4:
        raise ValueError("Invalid image data")
    return w, h, encode(w, h, c, raw), thumbnail(raw, w, h, c)
