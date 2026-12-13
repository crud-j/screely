import asyncio
import json

import pytest
from pydantic import ValidationError

from modules.ownership import store
from modules.ownership.routes import Evidence, Start


def test_store_parsing() -> None:
    assert store.parse_store("https://apps.apple.com/ph/app/demo/id1234") == store.Listing(
        "apple", "1234", "ph"
    )
    assert (
        store.parse_store("https://play.google.com/store/apps/details?id=com.demo").external_id
        == "com.demo"
    )
    assert store.parse_store("").store == "manual"
    for url in [
        "http://apps.apple.com/app/id123",
        "https://apps.apple.com.example/app/id123",
        "https://other.org",
    ]:
        with pytest.raises(ValueError):
            store.parse_store(url)
    with pytest.raises(ValidationError):
        Start.model_validate({"matched": True})
    with pytest.raises(ValidationError):
        Evidence.model_validate({"method": "website", "reference": "unverified"})


def test_website(monkeypatch: pytest.MonkeyPatch) -> None:
    async def fixture(url: str, limit: int) -> str:
        if url == "https://itunes.apple.com/lookup?id=123&country=us":
            return json.dumps(
                {
                    "results": [
                        {
                            "trackId": 123,
                            "wrapperType": "software",
                            "trackName": "Demo",
                            "sellerName": "Studio",
                            "sellerUrl": "https://studio.org/apps",
                        }
                    ]
                }
            )
        assert url == "https://studio.org/.well-known/screely-verification.txt"
        return "screely-" + "a" * 48 + "\n"

    monkeypatch.setattr(store, "read_public", fixture)
    assert asyncio.run(store.lookup(store.Listing("apple", "123"))) == (
        "Demo",
        "Studio",
        "https://studio.org",
    )
    assert asyncio.run(store.read_proof("https://studio.org")) == store.digest(
        "screely-" + "a" * 48
    )
    for url in [
        "https://localhost",
        "http://studio.org",
        "https://127.0.0.1",
        "https://user@studio.org",
        "https://a.local",
    ]:
        assert store.site_origin(url) is None
