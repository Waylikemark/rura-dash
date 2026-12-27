"""Which rooms a vacuum was told to clean, for as long as that job runs.

A vacuum entity does not say this, but Home Assistant announces every action, whoever asked for it (this dashboard, a tablet, an automation).
So this is the command as it was given, never a guess. Started from the app of the robot or with its button: then nobody told us, and there is
no job here. In memory only: after a restart of Home Assistant it is unknown until the next command.
"""

# On its way back is the end too, also if it only goes to charge and carries on later: then nobody knows for sure. Unless the robot itself says
# that the job is not finished (`unfinished`): Roborock does, and goes back to its dock halfway to wash the mop.
ENDED = ("returning", "docked", "idle", "off")
BUSY = ("cleaning", "paused")
# Seconds a robot gets to begin. Until then a state in which it is not cleaning says nothing: some integrations report "cleaning" as soon as
# they have sent the command, then what the robot itself still says ("docked"), and only then "cleaning" again.
START_WITHIN = 120


class Jobs:
    """The running jobs: entity id -> area ids, in the order in which they were given. Every method returns whether `running` changed."""

    def __init__(self):
        self.running = {}
        self._asked = {}  # entity id -> (area ids, when): the last command for rooms, as long as it may still have to begin
        self._stopped = set()  # told to stop: the end counts, whatever the robot says about being unfinished

    def asked(self, entity_id, areas, state, now):
        """Someone told this vacuum to clean these areas."""
        # Busy: it finishes what it is doing, so this command changes nothing (tried on a Xiaomi S40 Pro).
        if state not in BUSY:
            self._asked[entity_id] = (areas, now)
        return False

    def withdrawn(self, entity_id, state, stops):
        """Someone started, stopped or recalled it: a command for rooms that has not begun yet no longer counts."""
        self._asked.pop(entity_id, None)
        self._stopped.discard(entity_id)
        if stops and entity_id in self.running:
            if state in ENDED:
                return self._set(entity_id, None)
            self._stopped.add(entity_id)
        return False

    def reported(self, entity_id, state, now, unfinished=False):
        """The vacuum reported a state, or whether its job is unfinished."""
        areas, when = self._asked.get(entity_id, (None, 0))
        if areas and now - when > START_WITHIN:
            areas = None
            del self._asked[entity_id]
        if state in ENDED:
            return (not unfinished or entity_id in self._stopped) and self._set(entity_id, None)
        return state == "cleaning" and areas is not None and self._set(entity_id, areas)

    def _set(self, entity_id, areas):
        if self.running.get(entity_id) == areas:
            return False
        self._stopped.discard(entity_id)
        self.running = {k: v for k, v in self.running.items() if k != entity_id}
        if areas:
            self.running[entity_id] = areas
        return True
