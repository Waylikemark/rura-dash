"""What we ask the server of Music Assistant, and what the dashboard gets. Run with: python3 -m unittest discover tests"""

import asyncio
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).parent.parent / "custom_components/rura_dash"))
from music_library import _add_icons, answer, change_queue, command, favorite, icon, owners, play_as, slim  # noqa: E402

BASE = "http://music.example:8095"


class CommandTest(unittest.TestCase):
    def test_always_on_behalf_of_who_is_looking(self):
        for get, args in (("sources", {}), ("library", {"kind": "album"}), ("search", {"text": "eb"}), ("artist", {"uri": "library://artist/3"}), ("tracks", {"uri": "library://album/3"})):
            self.assertEqual(command(get, args, "me")[1]["user"], {"provider": "homeassistant", "user_id": "me", "required": False})
        self.assertEqual(command("library", {"kind": "album", "user": "someone"}, "me")[1]["user"]["user_id"], "me")

    def test_one_service(self):
        name, args = command("library", {"kind": "radio", "limit": 9999, "offset": 50, "source": "spotify--a"}, "me")
        self.assertEqual((name, args["provider"], args["limit"], args["offset"]), ("music/radios/library_items", ["spotify--a"], 100, 50))
        name, args = command("search", {"text": "eb", "kind": "track", "source": "spotify--a"}, "me")
        self.assertEqual((name, args["providers"], args["media_types"]), ("music/search", ["spotify--a"], ["track"]))
        self.assertNotIn("providers", command("search", {"text": "eb"}, "me")[1])
        self.assertEqual(command("artist", {"uri": "spotify--a://artist/x%2F1"}, "me")[1]["item_id"], "x/1")

    def test_what_is_in_it(self):
        name, args = command("tracks", {"uri": "spotify--a://playlist/x%2F1"}, "me")
        self.assertEqual((name, args["item_id"], args["provider_instance_id_or_domain"]), ("music/playlists/playlist_tracks", "x/1", "spotify--a"))

    def test_covers_of_the_queue(self):
        self.assertEqual(command("covers", {"queue": "q1", "limit": 9999, "offset": 3}, "me"), ("player_queues/items", {"queue_id": "q1", "limit": 500, "offset": 3, "user": {"provider": "homeassistant", "user_id": "me", "required": False}}))
        with self.assertRaises(ValueError):
            command("covers", {}, "me")
        image = {"type": "thumb", "path": "https://img.example/1", "remotely_accessible": True}
        queue = [{"queue_item_id": "a", "image": image, "media_item": {"name": "secret"}}, {"queue_item_id": "b", "image": None, "media_item": {"metadata": {"images": [image]}}}, {"queue_item_id": "c", "media_item": None}]
        self.assertEqual(answer("covers", queue, BASE), {"a": "https://img.example/1", "b": "https://img.example/1", "c": None})

    def test_nothing_else(self):
        for get, args in (("config/providers", {}), ("library", {"kind": "../config"}), ("library", {}), ("library", {"kind": "album", "limit": -1}), ("search", {"text": ""}), ("search", {"text": 3}), ("artist", {"uri": "library://album/1"}), ("tracks", {"uri": "library://artist/1"}), ("tracks", {"uri": "library://album/"}), ("tracks", {}), ("library", {"kind": "album", "source": ["a"]})):
            with self.assertRaises(ValueError, msg=(get, args)):
                command(get, args, "me")


class FavoriteTest(unittest.TestCase):
    """A small server with favorites for each user, as Music Assistant keeps them."""

    URI = "apple_music://track/9"

    def server(self, schema=145, owner="u1", plays=URI):
        self.likes, self.calls = {"u2": True}, []

        async def call(name, data):
            self.calls.append((name, data))
            user = data.get("user") if isinstance(data.get("user"), str) else "viewer"
            if name == "player_queues/get":
                return {"current_item": {"userid": owner, "media_item": {"uri": plays}}}
            if name == "info":
                return {"schema_version": schema}
            if name == "music/item_by_uri":
                return {"provider": "library", "item_id": "4", "media_type": "track", "favorite": self.likes.get(user)}
            self.likes[user] = True if name.endswith("add_item") else None
            return None

        return call

    def ask(self, call, **args):
        return asyncio.run(favorite(call, {"queue": "q", "uri": self.URI, **args}, "me"))

    def test_belongs_to_who_it_plays_for(self):
        call = self.server()
        self.assertEqual(self.ask(call), {"is": False, "direct": True})
        self.assertEqual(self.ask(call, set=True), {"is": True, "direct": True})
        self.assertEqual(self.likes, {"u1": True, "u2": True})
        self.assertEqual(self.ask(call, set=False), {"is": False, "direct": True})
        self.assertEqual(self.calls[-2], ("music/favorites/remove_item", {"media_type": "track", "library_item_id": "4", "user": "u1"}))
        self.assertEqual(self.likes["u2"], True)

    def test_nobody_known_then_who_is_looking(self):
        self.ask(self.server(owner=None), set=True)
        self.assertTrue(self.likes["viewer"])

    def test_an_older_server_is_only_read(self):
        call = self.server(schema=133, owner="u2")
        self.assertEqual(self.ask(call), {"is": True, "direct": False})
        with self.assertRaises(ValueError):
            self.ask(call, set=False)
        self.assertFalse([x for x in self.calls if "favorites" in x[0]])

    def test_only_what_plays_now(self):
        for args in ({"uri": "other://track/1", "set": True}, {"set": "yes"}, {"uri": ""}, {"queue": None}):
            with self.assertRaises(ValueError, msg=args):
                self.ask(self.server(), **args)
        self.assertFalse([x for x in self.calls if "favorites" in x[0]])


class QueueTest(unittest.TestCase):
    """A small server that moves and removes as Music Assistant does: "a" was played, "b" plays, "c" is already on the speaker."""

    def server(self, held=2):
        self.queue, self.calls = list("abcdefg"), []

        async def call(name, data):
            self.calls.append(name)
            self.assertEqual((data["queue_id"], data["user"]["user_id"]), ("q", "me"))
            if name == "player_queues/get":
                return {"current_index": 1, "index_in_buffer": held}
            if name == "player_queues/items":
                return [{"queue_item_id": x} for x in self.queue[data["offset"] :]]
            if name == "player_queues/play_index":
                return None
            at = self.queue.index(data.get("queue_item_id") or data["item_id_or_index"])
            if at <= held:
                raise ValueError("the server answered 500")
            if name == "player_queues/delete_item":
                self.queue.pop(at)
                return None
            new = held + 1 if data["pos_shift"] == 0 else at + data["pos_shift"]
            if held < new <= len(self.queue):
                self.queue.insert(new, self.queue.pop(at))
            return None

        return call

    def change(self, call, **args):
        locked = asyncio.run(change_queue(call, {"queue": "q", **args}, "me"))["locked"]
        return "locked" if locked else "".join(self.queue)

    def test_moves_behind_a_song(self):
        for item, after, expected in (("d", "f", "abcefdg"), ("g", "d", "abcdgef"), ("d", "g", "abcefgd"), ("g", "c", "abcgdef"), ("e", "d", "abcdefg"), ("f", None, "abcfdeg")):
            self.assertEqual(self.change(self.server(), how="move", item=item, after=after), expected, (item, after))

    def test_removes_and_plays(self):
        self.assertEqual(self.change(self.server(), how="remove", item="e"), "abcdfg")
        self.assertEqual(self.change(self.server(), how="play", item="e"), "abcdefg")
        self.assertEqual(self.calls, ["player_queues/play_index"])

    def test_the_speaker_already_has_it(self):
        self.assertEqual(self.change(self.server(), how="move", item="c", after="e"), "locked")
        self.assertEqual(self.change(self.server(), how="remove", item="c"), "locked")
        self.assertEqual(self.change(self.server(held=1), how="remove", item="c"), "abdefg")

    def test_refuses_the_rest(self):
        for args in ({"how": "clear", "item": "d"}, {"how": "move", "item": "x"}, {"how": "move", "item": "d", "after": "a"}, {"how": "remove", "item": 3}, {"how": "remove"}):
            with self.assertRaises(ValueError, msg=args):
                self.change(self.server(), **args)
            self.assertEqual("".join(self.queue), "abcdefg")


class AnswerTest(unittest.TestCase):
    def test_says_in_whose_library_it_is(self):
        both = [{"provider_instance": "spotify--a", "in_library": False}, {"provider_instance": "apple--b", "in_library": True}]
        self.assertEqual(slim({"uri": "library://album/1", "provider_mappings": both}, BASE)["sources"], ["apple--b"])
        self.assertEqual(slim({"uri": "x", "provider_mappings": [{**x, "in_library": None} for x in both]}, BASE)["sources"], ["apple--b", "spotify--a"])
        self.assertEqual(slim({"uri": "x"}, BASE)["sources"], [])
        self.assertEqual(slim({"uri": "x", "provider_mappings": [{"provider_instance": "builtin", "in_library": True}]}, BASE)["sources"], [])

    def test_covers(self):
        def cover(**image):
            return slim({"uri": "x", "metadata": {"images": [{"type": "thumb", "path": "a b/c", "provider": "p", **image}]}}, BASE)["image"]

        self.assertEqual(cover(remotely_accessible=True, path="https://img.example/1"), "https://img.example/1")
        self.assertEqual(cover(proxy_id="abc"), f"{BASE}/imageproxy/abc?size=0")
        self.assertEqual(cover(), f"{BASE}/imageproxy?path=a%2520b/c&provider=p&size=0")
        self.assertIsNone(cover(type="fanart"))

    def test_services_without_what_is_not_one(self):
        folders = [{"media_type": "folder", "provider": p.split("--")[0], "path": f"{p}://", "name": n} for p, n in (("library", "Library"), ("builtin", "MA"), ("ambient_sounds", "Rain"), ("spotify--a", "Spotify"), ("spotify--b", "Spotify of B"))]
        self.assertEqual(answer("sources", folders, BASE), [{"id": "spotify--a", "name": "Spotify"}, {"id": "spotify--b", "name": "Spotify of B"}])

    def test_only_what_the_dashboard_needs(self):
        got = answer("search", {"tracks": [{"uri": "x", "name": "Eb", "provider_mappings": [{"provider_instance": "a", "details": "secret"}]}]}, BASE)
        self.assertNotIn("secret", str(got))
        self.assertEqual([len(got[k]) for k in ("tracks", "albums")], [1, 0])



class PlayAsTest(unittest.TestCase):
    A, S, F = "apple_music--a", "spotify--b", "filesystem_local--c"

    def test_the_owner(self):
        configs = [{"instance_id": self.A, "access": {"owner": "u1", "sharing": "everyone"}}, {"instance_id": self.S, "access": None}, {"instance_id": self.F}]
        self.assertEqual(owners(configs), {self.A: "u1"})
        self.assertEqual(owners(None), {})
        self.assertEqual(play_as([self.A, self.S], {self.A: "u1"}, {}), {self.A: "u1"})

    def test_else_someone_with_only_that_service(self):
        sees = {"tablet": {self.A, self.S, self.F}, "u1": {self.A, self.F}, "u2": {self.S}}
        self.assertEqual(play_as([self.A, self.S, self.F], {}, sees), {self.A: "u1", self.S: "u2"})
        self.assertEqual(play_as([self.A, self.S], {}, {"u1": {self.A, self.S}}), {})  # we do not guess


class IconTest(unittest.TestCase):
    def test_only_a_picture(self):
        good = "data:image/svg+xml;base64,AAAA"
        self.assertEqual(icon(good), good)
        for bad in (None, 5, "https://img.example/1", "data:text/html;base64,AAAA", good + "A" * 100_000):
            self.assertIsNone(icon(bad))

    def test_one_question_for_each_service_and_never_in_the_way(self):
        asked = []

        async def call(name, data):
            asked.append((name, data["provider"]))
            if data["provider"] == "spotify":
                raise ValueError("no")
            return "data:image/png;base64,AAAA"

        sources = [{"id": "apple_music--a", "name": "A"}, {"id": "apple_music--b", "name": "B"}, {"id": "spotify--c", "name": "C"}]
        got = asyncio.run(_add_icons(call, sources))
        self.assertEqual([x.get("icon") for x in got], ["data:image/png;base64,AAAA"] * 2 + [None])
        self.assertEqual(asked, [("providers/icon", "apple_music"), ("providers/icon", "spotify")])


if __name__ == "__main__":
    unittest.main()
