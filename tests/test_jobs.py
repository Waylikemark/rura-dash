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

    def test_a_busy_robot_finishes_its_job_first(self):
        self.running()
        for state in ("cleaning", "paused"):
            self.assertFalse(self.jobs.asked(ROBOT, ["hall", "kitchen"], state, 2))
            self.assertFalse(self.jobs.reported(ROBOT, "cleaning", 3))
        self.assertEqual(self.jobs.running, {ROBOT: ["kitchen"]})

    def test_a_robot_that_still_says_docked_for_a_moment(self):
        self.jobs.asked(ROBOT, ["kitchen", "hall"], "docked", 0)
        self.assertTrue(self.jobs.reported(ROBOT, "cleaning", 1))  # the integration, not the robot
        self.assertTrue(self.jobs.reported(ROBOT, "docked", 4))
        self.assertEqual(self.jobs.running, {})
        self.assertTrue(self.jobs.reported(ROBOT, "cleaning", 34))
        self.assertEqual(self.jobs.running, {ROBOT: ["kitchen", "hall"]})

    def test_stopped_right_away_and_started_with_its_button(self):
        self.running()
        self.jobs.withdrawn(ROBOT, "cleaning", True)
        self.jobs.reported(ROBOT, "idle", 5)
        self.assertFalse(self.jobs.reported(ROBOT, "cleaning", 20))
        self.assertEqual(self.jobs.running, {})

    def test_paused_keeps_the_rooms_after_a_plain_start(self):
        self.running()
        self.jobs.reported(ROBOT, "paused", 300)
        self.jobs.withdrawn(ROBOT, "paused", False)
        self.jobs.reported(ROBOT, "cleaning", 301)
        self.assertEqual(self.jobs.running, {ROBOT: ["kitchen"]})

    def test_a_command_it_did_not_follow_does_not_count_later(self):
        self.jobs.asked(ROBOT, ["kitchen"], "docked", 0)
        self.assertFalse(self.jobs.reported(ROBOT, "cleaning", START_WITHIN + 1))
        self.jobs.reported(ROBOT, "docked", 100)
        self.jobs.asked(ROBOT, ["kitchen"], "docked", 101)
        self.jobs.withdrawn(ROBOT, "docked", False)
        self.assertFalse(self.jobs.reported(ROBOT, "cleaning", 102))
        self.assertEqual(self.jobs.running, {})

    def test_washing_the_mop_halfway_is_not_the_end(self):
        self.running()
        for state in ("returning", "docked", "cleaning", "returning", "docked"):
            self.assertFalse(self.jobs.reported(ROBOT, state, 600, unfinished=True))
        self.assertEqual(self.jobs.running, {ROBOT: ["kitchen"]})
        self.assertTrue(self.jobs.reported(ROBOT, "docked", 900, unfinished=False))
        self.assertEqual(self.jobs.running, {})

    def test_stopped_is_the_end_even_if_it_says_unfinished(self):
        self.running()
        self.assertFalse(self.jobs.withdrawn(ROBOT, "cleaning", True))
        self.assertTrue(self.jobs.reported(ROBOT, "returning", 5, unfinished=True))
        self.running()
        self.jobs.reported(ROBOT, "docked", 6, unfinished=True)
        self.assertTrue(self.jobs.withdrawn(ROBOT, "docked", True))
        self.assertEqual(self.jobs.running, {})

    def test_an_earlier_stop_does_not_end_the_next_job(self):
        self.running()
        self.jobs.withdrawn(ROBOT, "cleaning", True)
        self.jobs.reported(ROBOT, "docked", 5, unfinished=True)
        self.running()
        self.assertFalse(self.jobs.reported(ROBOT, "docked", 6, unfinished=True))
        self.assertTrue(self.jobs.running)
