"""What is in Music Assistant, with the music service every item comes from.

The actions of Home Assistant do not say from which service something is, and cannot filter on it. The server of Music Assistant can: this asks it
through its documented interface (POST /api, see /api-docs on the server). The address and the token are those of the Music Assistant integration
and never go to the dashboard. The dashboard can only ask for what is in COMMANDS; everything is read only.

We ask on behalf of the account of Home Assistant that is looking, as the integration of Home Assistant does too. So who has made a service
private in Music Assistant is the only one who sees it.
"""

import asyncio
import urllib.parse

KINDS = ("artist", "album", "track", "playlist", "radio", "podcast", "audiobook")
FOUND = {"artist": "artists", "album": "albums", "track": "tracks", "playlist": "playlists", "radio": "radio", "podcast": "podcasts", "audiobook": "audiobooks"}
NO_SERVICE = (None, "library", "builtin", "ambient_sounds")  # part of Music Assistant itself, everyone has them
TIMEOUT = 30
MAX_ITEMS = 100


def _text(value, limit=200):
    if not isinstance(value, str) or not 0 < len(value) <= limit:
        raise ValueError("not a text")
    return value


def _number(value, highest):
    if isinstance(value, bool) or not isinstance(value, int) or value < 0:
        raise ValueError("not a number")
    return min(value, highest)


def _kind(value):
    if value not in KINDS:
        raise ValueError("unknown kind")
    return value


def command(get, args, user_id):
    """Return (command, arguments) for the server. Raises ValueError for anything the dashboard has no business asking."""
    # not required: an account that Music Assistant does not know gets what the integration itself may see
    user = {"provider": "homeassistant", "user_id": user_id, "required": False}
    source = _text(args["source"]) if args.get("source") else None
    if get == "sources":
        return "music/browse", {"user": user}
    if get == "library":
        asked = {"limit": _number(args.get("limit", 50), MAX_ITEMS), "offset": _number(args.get("offset", 0), 10**6), "order_by": _text(args.get("order", "sort_name"), 40)}
        if args.get("search"):
            asked["search"] = _text(args["search"])
        if args.get("favorite") is True:
            asked["favorite"] = True
        if source:
            asked["provider"] = [source]
        return f"music/{_kind(args.get('kind'))}s/library_items", {**asked, "user": user}
    if get == "search":
        asked = {"search_query": _text(args.get("text")), "limit": _number(args.get("limit", 6), 50)}
        if args.get("kind"):
            asked["media_types"] = [_kind(args["kind"])]
        if source:
            asked["providers"] = [source]
        return "music/search", {**asked, "user": user}
    if get == "artist":
        where, _, item = _text(args.get("uri"), 500).partition("://artist/")
        if not where or not item:
            raise ValueError("not an artist")
        return "music/artists/artist_albums", {"item_id": urllib.parse.unquote(item), "provider_instance_id_or_domain": where, "user": user}
    raise ValueError("unknown question")


def _image(item, base):
    images = [x for x in (item.get("metadata") or {}).get("images") or [] if x]
    if item.get("image"):  # what only refers to an item has one image itself
        images.append(item["image"])
    image = next((x for x in images if x.get("type") == "thumb"), None)
    if not image or not image.get("path"):
        return None
    if image.get("remotely_accessible"):
        return image["path"]
    if image.get("proxy_id"):
        return f"{base}/imageproxy/{image['proxy_id']}?size=0"
    twice = urllib.parse.quote(urllib.parse.quote(image["path"]))
    return f"{base}/imageproxy?path={twice}&provider={urllib.parse.quote(str(image.get('provider', '')))}&size=0"


def _sources(item):
    """Return the services whose library it is in; for something that is in no library the services that have it."""
    mappings = [x for x in item.get("provider_mappings") or [] if x.get("provider_instance") and x["provider_instance"].partition("--")[0] not in NO_SERVICE]
    chosen = [x for x in mappings if x.get("in_library")] or mappings
    return sorted({x["provider_instance"] for x in chosen})


def slim(item, base):
    """Return an item as the actions of Home Assistant give it, with its services."""
    album = item.get("album")
    return {
        "uri": item.get("uri"), "media_type": item.get("media_type"), "name": item.get("name") or "", "version": item.get("version") or "",
        "image": _image(item, base), "artists": [{"name": x.get("name") or ""} for x in item.get("artists") or []],
        **({"album": {"image": _image(album, base)}} if isinstance(album, dict) else {}), "sources": _sources(item),
    }


def answer(get, result, base):
    """Return what the dashboard gets."""
    if get == "sources":
        # The start of browsing: one folder per service, already only those of this account. Its path is the account ("spotify--abc://").
        folders = [x for x in result if x.get("media_type") == "folder" and x.get("provider") not in NO_SERVICE and x.get("name")]
        paths = {str(x.get("path") or "").partition("://")[0]: x["name"] for x in folders}
        return [{"id": source, "name": name} for source, name in paths.items() if source]
    if get == "search":
        return {plural: [slim(x, base) for x in result.get(plural) or [] if x.get("uri")] for plural in FOUND.values()}
    return [slim(x, base) for x in result if x.get("uri")]


async def ask(session, server, token, get, args, user_id):
    """Ask the server and return the answer for the dashboard."""
    parts = urllib.parse.urlsplit(server)
    if parts.scheme not in ("http", "https") or not parts.netloc or not token:
        raise ValueError("no access to the server")
    base = server.rstrip("/")
    name, data = command(get, args, user_id)
    body = {"message_id": "rura_dash", "command": name, "args": data}
    async with asyncio.timeout(TIMEOUT), session.post(f"{base}/api", json=body, headers={"Authorization": f"Bearer {token}"}, allow_redirects=False) as response:
        if response.status != 200:
            raise ValueError(f"the server answered {response.status}")
        return answer(get, await response.json(content_type=None), base)
