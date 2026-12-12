import struct
import zlib

import pytest

from modules.media.png import SIGNATURE, chunk, encode, normalize


def test_thumbnail_and_metadata_removal() -> None:
    original = encode(400, 2, 3, (b"\0" + b"\x11\x33\x55" * 400) * 2)
    data = original[:33] + chunk(b"tEXt", b"location\0private") + original[33:]
    w, h, clean, thumb = normalize(data)
    assert (w, h) == (400, 2)
    assert b"private" not in clean
    assert normalize(thumb)[:2] == (200, 1)
    assert thumb == encode(200, 1, 3, b"\0" + b"\x11\x33\x55" * 200)


@pytest.mark.parametrize("mode", range(5))
def test_png_filter(mode: int) -> None:
    raw = bytes([mode]) + bytes(321 * 4)
    assert normalize(encode(321, 1, 4, raw))[3] == encode(161, 1, 4, b"\0" * 645)


def test_rejects_invalid_files() -> None:
    valid = encode(1, 1, 3, b"\0abc")
    header = struct.pack(">IIBBBBB", 2000, 2000, 8, 2, 0, 0, 0)
    for invalid in [
        b"<svg/>",
        valid[:-1],
        valid + b"trailing",
        valid[:-2] + b"xx",
        SIGNATURE + chunk(b"IHDR", header) + valid[33:],
        encode(1, 1, 3, b"\5abc"),
        encode(1, 1, 3, b"\0" * 100000),
        valid[:33] + chunk(b"IDAT", zlib.compress(b"")) + valid[33:],
    ]:
        with pytest.raises((ValueError, zlib.error)):
            normalize(invalid)
