"""What is in Music Assistant, with the music service every item comes from.

The actions of Home Assistant do not say from which service something is, and cannot filter on it. The server of Music Assistant can: this asks it
through its documented interface (POST /api, see /api-docs on the server). The address and the token are those of the Music Assistant integration
and never go to the dashboard. The dashboard can only ask for what is in here. Everything is read only, except whether the song that plays now is
a favorite, and the order of the queue.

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
MAX_QUEUE = 500
MAX_USERS = 20
MAX_ICON = 100_000  # characters
FAVORITE_FOR_USER = 145  # from this version of the interface (Music Assistant 2.12) a favorite can be set on behalf of someone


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
    if get == "tracks":
        kind = next((x for x in ("album", "playlist") if f"://{x}/" in _text(args.get("uri"), 500)), None)
        where, _, item = args["uri"].partition(f"://{kind}/")
        if not kind or not where or not item:
            raise ValueError("not an album or playlist")
        return f"music/{kind}s/{kind}_tracks", {"item_id": urllib.parse.unquote(item), "provider_instance_id_or_domain": where, "user": user}
    if get == "covers":
        asked = {"queue_id": _text(args.get("queue")), "limit": _number(args.get("limit", 50), MAX_QUEUE), "offset": _number(args.get("offset", 0), 10**6)}
        return "player_queues/items", {**asked, "user": user}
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
    if get == "covers":
        # The queue keeps the cover next to the song, and only the song that plays and the next one have it themselves. Home Assistant only gives
        # what the song itself has.
        return {x["queue_item_id"]: _image({"image": x.get("image")}, base) or _image(x.get("media_item") or {}, base) for x in result if x.get("queue_item_id")}
    if get == "search":
        return {plural: [slim(x, base) for x in result.get(plural) or [] if x.get("uri")] for plural in FOUND.values()}
    return [slim(x, base) for x in result if x.get("uri")]


def owners(configs):
    """Return who owns which service: {service: user of Music Assistant}. Only the services the integration itself may use are in here."""
    return {x.get("instance_id"): (x.get("access") or {}).get("owner") for x in configs or [] if (x.get("access") or {}).get("owner")}


def play_as(sources, owner, sees):
    """Return on behalf of whom something plays through each service: {service: user}.

    Music Assistant has no choice of service when you play a song or an album. It does always take the service of the one it plays for first. So
    that is the owner; and if we may not know the owner, someone who can use no other service. sees: {user: services this user may use}.
    """
    # your own files are no account of someone, and are not in the way of a song that only a service has
    seen = {user: {x for x in services if not x.startswith("filesystem")} for user, services in sees.items()}
    found = {}
    for source in sources:
        user = owner.get(source) or next((user for user, services in sorted(seen.items()) if services == {source}), None)
        if user:
            found[source] = user
    return found


async def _call(session, base, token, name, data):
    body = {"message_id": "rura_dash", "command": name, "args": data}
    async with asyncio.timeout(TIMEOUT), session.post(f"{base}/api", json=body, headers={"Authorization": f"Bearer {token}"}, allow_redirects=False) as response:
        if response.status != 200:
            raise ValueError(f"the server answered {response.status}")
        return await response.json(content_type=None)


async def _add_play_as(call, sources):
    """Add to every service on behalf of whom it plays. What the server does not want to say is left out."""

    async def quiet(name, data):
        try:
            return await call(name, data)
        except (ValueError, TimeoutError):
            return None

    ids = [x["id"] for x in sources]
    owner = owners(await quiet("config/providers", {"provider_type": "music"}))
    sees = {}
    if any(x not in owner for x in ids):
        users = [x["user_id"] for x in await quiet("auth/users", {}) or [] if x.get("enabled", True) and x.get("role") not in ("service", "guest")][:MAX_USERS]
        starts = await asyncio.gather(*(quiet("music/browse", {"user": x}) for x in users))
        sees = {user: {x["id"] for x in answer("sources", start, "")} for user, start in zip(users, starts, strict=True) if start}
    found = play_as(ids, owner, sees)
    return [{**x, **({"play_as": found[x["id"]]} if x["id"] in found else {})} for x in sources]


def icon(value):
    """Return the icon of a service, if it is a picture we know and not too large."""
    fits = isinstance(value, str) and len(value) <= MAX_ICON and value.startswith(("data:image/svg+xml;base64,", "data:image/png;base64,"))
    return value if fits else None


async def _add_icons(call, sources):
    """Add the icon Music Assistant has for a service. Without one, or with a server that does not have them, the name is enough."""

    async def one(domain):
        try:
            return icon(await call("providers/icon", {"provider": domain}))
        except (ValueError, TimeoutError):
            return None

    domains = sorted({x["id"].partition("--")[0] for x in sources})
    found = dict(zip(domains, await asyncio.gather(*(one(x) for x in domains)), strict=True))
    return [{**x, **({"icon": found[x["id"].partition("--")[0]]} if found[x["id"].partition("--")[0]] else {})} for x in sources]


async def favorite(call, args, user_id):
    """Return whether what plays is a favorite, and with "set" make it one or not: {"is": bool, "direct": bool}.

    Every user of Music Assistant has favorites of his own. The one that counts is who the song plays for, as with the button of Music Assistant:
    that is whose service it comes from. Only if nobody is known it is the one who is looking. direct: this server lets us set it. An older one
    ignores on whose behalf we ask, so there we do not try.
    """
    uri, wanted = _text(args.get("uri"), 500), args.get("set")
    if wanted not in (True, False, None):
        raise ValueError("not a choice")
    viewer = {"provider": "homeassistant", "user_id": user_id, "required": False}
    now = (await call("player_queues/get", {"queue_id": _text(args.get("queue")), "user": viewer}) or {}).get("current_item") or {}
    if (now.get("media_item") or {}).get("uri") != uri:
        raise ValueError("something else plays now")
    user = now.get("userid") or viewer

    async def read():
        item = await call("music/item_by_uri", {"uri": uri, "user": user}) or {}
        return item, item.get("provider") == "library" and item.get("favorite") is True

    item, is_favorite = await read()
    direct = ((await call("info", {}) or {}).get("schema_version") or 0) >= FAVORITE_FOR_USER
    if wanted is not None and wanted != is_favorite:
        if not direct:
            raise ValueError("this server cannot do that")
        if wanted:
            await call("music/favorites/add_item", {"item": uri, "user": user})
        else:
            await call("music/favorites/remove_item", {"media_type": item["media_type"], "library_item_id": item["item_id"], "user": user})
        is_favorite = (await read())[1]
    return {"is": is_favorite, "direct": direct}


async def change_queue(call, args, user_id):
    """Play, remove or move a song of the queue. Returns {"locked": True} if the speaker already has the song, so that it can no longer change.

    move: right after the song "after", or as far to the front as possible without it. The dashboard names songs and no places, because the queue
    can have changed in the meantime. The server checks whether this account may use the speaker.
    """
    how, item, after = args.get("how"), _text(args.get("item")), args.get("after")
    where = {"queue_id": _text(args.get("queue")), "user": {"provider": "homeassistant", "user_id": user_id, "required": False}}
    if how == "play":
        await call("player_queues/play_index", {**where, "index": item})
        return {"locked": False}
    if how not in ("remove", "move"):
        raise ValueError("unknown change")
    now = await call("player_queues/get", where) or {}
    start = now.get("current_index") or 0
    ids = [x.get("queue_item_id") for x in await call("player_queues/items", {**where, "limit": MAX_QUEUE, "offset": start}) or []]
    if item not in ids or (after is not None and after not in ids):
        raise ValueError("the queue changed")
    at = ids.index(item)
    if how == "remove":
        name, data = "player_queues/delete_item", {"item_id_or_index": item}
    else:
        shift = 0  # for the server this is: to the front
        if after is not None:
            new = ids.index(after)
            shift = (new if new > at else new + 1) - at
            if shift == 0:
                return {"locked": False}
        name, data = "player_queues/move_item", {"queue_item_id": item, "pos_shift": shift}
    try:
        await call(name, {**where, **data})
    except ValueError:
        if start + at <= (now.get("index_in_buffer") or 0):
            return {"locked": True}
        raise
    return {"locked": False}


async def ask(session, server, token, get, args, user_id):
    """Ask the server and return the answer for the dashboard."""
    parts = urllib.parse.urlsplit(server)
    if parts.scheme not in ("http", "https") or not parts.netloc or not token:
        raise ValueError("no access to the server")
    base = server.rstrip("/")

    async def call(name, data):
        return await _call(session, base, token, name, data)

    if get == "favorite":
        return await favorite(call, args, user_id)
    if get == "change_queue":
        return await change_queue(call, args, user_id)
    name, data = command(get, args, user_id)
    result = answer(get, await call(name, data), base)
    if get == "sources" and len(result) > 1:
        return await _add_icons(call, await _add_play_as(call, result))
    return result
