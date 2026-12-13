import base64
import hmac
from time import time

from modules.sponsorships.notices import valid_signature


def test_resend_original_body_and_clock() -> None:
    stamp = str(int(time()))
    key = b"sample-fixture-without-provider"
    secret = "whsec_" + base64.b64encode(key).decode()
    signed = b"event." + stamp.encode() + b".{}"
    header = "v1," + base64.b64encode(hmac.digest(key, signed, "sha256")).decode()
    assert valid_signature(secret, "event", stamp, header, b"{}")
    assert not valid_signature(secret, "event", "1", header, b"{}")
    assert not valid_signature(secret, "event", stamp, header, b"{ }")
    assert not valid_signature(secret, "other", stamp, header, b"{}")
