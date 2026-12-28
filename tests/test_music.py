"""Where a cover may come from. Run with: python3 -m unittest discover tests"""

from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).parent.parent / "custom_components/rura_dash"))
from music import address  # noqa: E402

SERVER = "http://music.example:8095"


class AddressTest(unittest.TestCase):
    def test_always_our_own_server_and_small(self):
        self.assertEqual(address(SERVER, "http://192.0.2.2:8095/imageproxy/abc?size=0"), f"{SERVER}/imageproxy/abc?size=256")
        self.assertEqual(address(SERVER, "http://evil.example/imageproxy/abc"), f"{SERVER}/imageproxy/abc?size=256")
        self.assertEqual(address(f"{SERVER}/sub/", "http://x/imageproxy?path=a%2520b&provider=p&size=0"), f"{SERVER}/sub/imageproxy?path=a%2520b&provider=p&size=256")

    def test_nothing_but_covers(self):
        for url in ("http://x/api", "http://x/", "http://x/imageproxyx/1", "http://x/imageproxy/../api", "http://x/imageproxy/%2e%2e/api", "file:///etc/passwd", ""):
            with self.assertRaises(ValueError, msg=url):
                address(SERVER, url)
        with self.assertRaises(ValueError):
            address("", "http://x/imageproxy/1")


if __name__ == "__main__":
    unittest.main()
