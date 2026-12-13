"""Read public listing metadata and a fixed proof path. Never fetch applicant URLs."""

import asyncio
import hashlib
import json
import re
from dataclasses import dataclass
from urllib.parse import parse_qs, urlsplit

PROOF_PATH = "/.well-known/screely-verification.txt"


@dataclass(frozen=True)
class Listing:
    store: str
    external_id: str
    country: str = "us"


def parse_store(value: str) -> Listing:
    if not value:
        return Listing("manual", "")
    url = urlsplit(value)
    if url.scheme == "https" and url.netloc == "apps.apple.com":
        match = re.fullmatch(r"/(?:([a-z]{2})/)?app/(?:[^/]+/)?id([1-9][0-9]{1,18})/?", url.path)
        if match:
            return Listing("apple", match[2], match[1] or "us")
    if (
        url.scheme == "https"
        and url.netloc == "play.google.com"
        and url.path == "/store/apps/details"
    ):
        package = parse_qs(url.query).get("id", [])
        if len(package) == 1 and re.fullmatch(r"[A-Za-z][A-Za-z0-9_.]{1,199}", package[0]):
            return Listing("google", package[0])
    raise ValueError("Use an App Store or Google Play URL, or request manual review.")


def site_origin(value: str) -> str | None:
    url = urlsplit(value)
    host = url.netloc.lower()
    if (
        url.scheme != "https"
        or len(host) > 253
        or not re.fullmatch(r"(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}", host)
        or host.endswith(
            (".localhost", ".internal", ".local", ".test", ".invalid", ".example", ".home", ".lan")
        )
    ):
        return None
    return "https://" + host


def digest(code: str) -> str:
    return hashlib.sha256(code.encode()).hexdigest()


async def read_public(url: str, limit: int) -> str:
    from workers import fetch

    async with asyncio.timeout(5):
        response = await fetch(url, redirect="manual")
        if response.status != 200 or int(response.headers.get("content-length") or 0) > limit:
            return ""
        # Bound streamed data as well as responses with a known length.
        data = bytearray()
        async for chunk in response.body:
            if len(data) + len(chunk) > limit:
                return ""
            data.extend(chunk)
        return data.decode("utf-8")


async def lookup(item: Listing) -> tuple[str | None, str | None, str | None]:
    if item.store == "apple":
        try:
            data = json.loads(
                await read_public(
                    f"https://itunes.apple.com/lookup?id={item.external_id}&country={item.country}",
                    512000,
                )
            )
            (record,) = data["results"]
            if str(record["trackId"]) == item.external_id and record["wrapperType"] == "software":
                return (
                    record["trackName"],
                    record["sellerName"],
                    site_origin(record.get("sellerUrl") or ""),
                )
        except Exception:
            # Store outages must never turn a candidate into a confirmed match.
            pass
    return None, None, None


async def read_proof(site: str) -> str | None:
    if site_origin(site) != site:
        return None
    try:
        code = (await read_public(site + PROOF_PATH, 256)).strip()
        if re.fullmatch(r"screely-[a-f0-9]{48}", code):
            return digest(code)
    except Exception:
        return None
    return None
