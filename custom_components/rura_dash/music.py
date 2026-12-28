"""Fetches a cover from the server of Music Assistant for the dashboard.

Covers of your own files are at an address inside your house, so a phone away from home (or a page with https) cannot get them. Home Assistant can.
The host never comes from the dashboard: it is the address in the settings of the Music Assistant integration. The dashboard only says which cover,
so this cannot be used to reach anything else.
"""

import asyncio
import urllib.parse

PATH = "/imageproxy"
SIZE = "256"
TIMEOUT = 15
MAX_BYTES = 3 * 1024 * 1024


def address(server, url):
    """Return where to get this cover: the server we know, with the path the dashboard asks for, and small."""
    base = urllib.parse.urlsplit(server)
    parts = urllib.parse.urlsplit(url)
    decoded = urllib.parse.unquote(parts.path)
    if base.scheme not in ("http", "https") or not base.netloc:
        raise ValueError("unknown server")
    if (decoded != PATH and not decoded.startswith(f"{PATH}/")) or ".." in decoded:
        raise ValueError("not a cover")
    query = [(k, v) for k, v in urllib.parse.parse_qsl(parts.query, keep_blank_values=True) if k != "size"]
    return urllib.parse.urlunsplit((base.scheme, base.netloc, base.path.rstrip("/") + parts.path, urllib.parse.urlencode([*query, ("size", SIZE)]), ""))


async def fetch(session, server, url):
    """Return (content type, bytes) of a cover."""
    async with asyncio.timeout(TIMEOUT), session.get(address(server, url), allow_redirects=False) as response:
        kind = response.headers.get("Content-Type", "").split(";")[0].strip().lower()
        if response.status != 200 or not kind.startswith("image/"):
            raise ValueError(f"no cover ({response.status} {kind})")
        content = await response.content.read(MAX_BYTES + 1)
        while len(content) <= MAX_BYTES and (more := await response.content.read(MAX_BYTES + 1 - len(content))):
            content += more
    if len(content) > MAX_BYTES:
        raise ValueError("the cover is too large")
    return kind, content
