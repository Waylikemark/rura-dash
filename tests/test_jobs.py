"""Which rooms a vacuum is cleaning. Run with: python3 -m unittest discover tests"""

from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).parent.parent / "custom_components/rura_dash"))
from jobs import START_WITHIN, Jobs  # noqa: E402

ROBOT = "vacuum.demo"


class JobsTest(unittest.TestCase):
    def setUp(self):
        self.jobs = Jobs()

    def test_only_once_it_cleans(self):
        self.assertFalse(self.jobs.asked(ROBOT, ["kitchen", "hall"], "docked", 0))
        self.assertFalse(self.jobs.reported(ROBOT, "docked", 1))
        self.assertEqual(self.jobs.running, {})
        self.assertTrue(self.jobs.reported(ROBOT, "cleaning", 2))
        self.assertEqual(self.jobs.running, {ROBOT: ["kitchen", "hall"]})

    def running(self):
        self.jobs.asked(ROBOT, ["kitchen"], "docked", 0)
        self.jobs.reported(ROBOT, "cleaning", 1)

    def test_stays_while_paused_and_ends_on_the_way_back(self):
        self.running()
        for state in ("paused", "error", "unavailable", "cleaning"):
            self.assertFalse(self.jobs.reported(ROBOT, state, 2))
        self.assertTrue(self.jobs.running)
        self.assertTrue(self.jobs.reported(ROBOT, "returning", 3))
        self.assertEqual(self.jobs.running, {})

    def test_a_change_applies_at_once_and_keeps_the_order(self):
        self.running()
        self.assertTrue(self.jobs.asked(ROBOT, ["hall", "kitchen"], "cleaning", 2))
        self.assertEqual(self.jobs.running[ROBOT], ["hall", "kitchen"])

    def test_a_command_it_did_not_follow_does_not_count_later(self):
        self.jobs.asked(ROBOT, ["kitchen"], "docked", 0)
        self.assertFalse(self.jobs.reported(ROBOT, "cleaning", START_WITHIN + 1))
        self.jobs.reported(ROBOT, "docked", 100)
        self.jobs.asked(ROBOT, ["kitchen"], "docked", 101)
        self.jobs.started(ROBOT)
        self.assertFalse(self.jobs.reported(ROBOT, "cleaning", 102))
        self.assertEqual(self.jobs.running, {})
