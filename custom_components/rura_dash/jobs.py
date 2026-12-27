"""Which rooms a vacuum was told to clean, for as long as that job runs.

A vacuum entity does not say this, but Home Assistant announces every action, whoever asked for it (this dashboard, a tablet, an automation).
So this is the command as it was given, never a guess. Started from the app of the robot or with its button: then nobody told us, and there is
no job here. In memory only: after a restart of Home Assistant it is unknown until the next command.
"""

# On its way back is the end too, also if it only goes to charge and carries on later: then nobody knows for sure.
ENDED = ("returning", "docked", "idle", "off")
START_WITHIN = 60  # seconds: a robot that has not begun by then did not accept the command


class Jobs:
    """The running jobs: entity id -> area ids, in the order in which they were given. Every method returns whether `running` changed."""

    def __init__(self):
        self.running = {}
        self._asked = {}  # entity id -> (area ids, when): told to clean, but not cleaning yet

    def asked(self, entity_id, areas, state, now):
        """Someone told this vacuum to clean these areas."""
        if state != "cleaning":
            self._asked[entity_id] = (areas, now)
            return False
        self._asked.pop(entity_id, None)
        return self._set(entity_id, areas)

    def started(self, entity_id):
        """Someone started it without rooms: a command for rooms that it has not followed up no longer counts."""
        self._asked.pop(entity_id, None)
        return False

    def reported(self, entity_id, state, now):
        """The vacuum reported a state."""
        if state in ENDED:
            return self._set(entity_id, None)
        if state == "cleaning" and entity_id in self._asked:
            areas, when = self._asked.pop(entity_id)
            if now - when <= START_WITHIN:
                return self._set(entity_id, areas)
        return False

    def _set(self, entity_id, areas):
        if self.running.get(entity_id) == areas:
            return False
        self.running = {k: v for k, v in self.running.items() if k != entity_id}
        if areas:
            self.running[entity_id] = areas
        return True
