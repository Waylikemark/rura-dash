"""Tells the dashboard which rooms a vacuum is cleaning (see jobs.py)."""

import logging
import time
from typing import Any

from homeassistant.components import websocket_api
from homeassistant.const import EVENT_CALL_SERVICE, EVENT_STATE_CHANGED, STATE_ON
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.dispatcher import async_dispatcher_connect, async_dispatcher_send
from homeassistant.helpers.target import TargetSelection, async_extract_referenced_entity_ids

from .const import DOMAIN
from .jobs import Jobs

_LOGGER = logging.getLogger(__name__)
CHANGED = f"{DOMAIN}_vacuum_jobs"
STOPS = ("stop", "return_to_base")
WITHDRAWS = ("start", *STOPS)
# A sensor of the same device that is on until the job is finished, also in the dock halfway. By its translation key: that is the same in every
# language, whatever the sensor is called. Known: Roborock.
UNFINISHED = ("in_cleaning",)
JOBS = f"{DOMAIN}_vacuum_jobs"


def _vacuums(hass: HomeAssistant, data: dict[str, Any]) -> list[str]:
    """Return the vacuums an action is for, also when it was given a device or an area."""
    found = async_extract_referenced_entity_ids(hass, TargetSelection(data))
    return [x for x in found.referenced | found.indirectly_referenced if x.startswith("vacuum.")]


@callback
def _signal(hass: HomeAssistant, entity_id: str) -> str | None:
    """Return the sensor that says whether the job of this vacuum is unfinished."""
    registry = er.async_get(hass)
    if not (vacuum := registry.async_get(entity_id)) or not vacuum.device_id:
        return None
    return next((x.entity_id for x in er.async_entries_for_device(registry, vacuum.device_id) if x.domain == "binary_sensor" and x.translation_key in UNFINISHED), None)


@callback
def async_setup(hass: HomeAssistant) -> None:
    """Listen for as long as Home Assistant runs."""
    jobs = hass.data[JOBS] = Jobs()

    @callback
    def changed(anything: bool) -> None:
        if anything:
            async_dispatcher_send(hass, CHANGED)

    @callback
    def on_action(event: Event) -> None:
        if event.data.get("domain") != "vacuum" or (service := event.data.get("service")) not in ("clean_area", *WITHDRAWS):
            return
        data = event.data.get("service_data") or {}
        areas = data.get("cleaning_area_id") or []
        areas = [areas] if isinstance(areas, str) else list(areas)
        try:
            vacuums = _vacuums(hass, data)
        except Exception:  # noqa: BLE001 - never in the way of the action itself
            _LOGGER.debug("Could not tell which vacuum this is for", exc_info=True)
            return
        for entity_id in vacuums:
            state = hass.states.get(entity_id)
            if service in WITHDRAWS:
                changed(jobs.withdrawn(entity_id, state.state if state else "off", service in STOPS))
            elif state and areas:
                changed(jobs.asked(entity_id, areas, state.state, time.monotonic()))

    @callback
    def matters(data: Any) -> bool:
        return data["entity_id"].startswith("vacuum.") or (bool(jobs.running) and data["entity_id"].startswith("binary_sensor."))

    @callback
    def on_state(event: Event) -> None:
        entity_id = event.data["entity_id"]
        if entity_id.startswith("vacuum."):
            vacuums = [entity_id]
        else:  # the sensor may follow later than the vacuum itself
            vacuums = [x for x in jobs.running if _signal(hass, x) == entity_id]
        for vacuum in vacuums:
            # Removed (no state) is the end of it too.
            state = hass.states.get(vacuum)
            signal = _signal(hass, vacuum) if vacuum in jobs.running else None
            unfinished = state is not None and signal is not None and hass.states.is_state(signal, STATE_ON)
            changed(jobs.reported(vacuum, state.state if state else "off", time.monotonic(), unfinished))

    hass.bus.async_listen(EVENT_CALL_SERVICE, on_action)
    hass.bus.async_listen(EVENT_STATE_CHANGED, on_state, event_filter=matters)
    websocket_api.async_register_command(hass, websocket_jobs)


@websocket_api.websocket_command({"type": f"{DOMAIN}/vacuum_jobs"})
@callback
def websocket_jobs(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send the running jobs now and after every change."""

    @callback
    def send() -> None:
        connection.send_message(websocket_api.event_message(msg["id"], hass.data[JOBS].running))

    connection.subscriptions[msg["id"]] = async_dispatcher_connect(hass, CHANGED, send)
    connection.send_result(msg["id"])
    send()
