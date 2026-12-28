"""The dashboard as an integration: puts the page in the sidebar, fetches pdfs and covers for it and tells it which rooms a vacuum is cleaning.

Everything you see is in the folder "www". The browser asks for the version number there every time it loads the page (see the loader in
vite.config.js), so an update of only that folder is visible without restarting Home Assistant. A change in this Python code does need a restart.
"""

import base64
from pathlib import Path
from typing import Any
import urllib.error

import aiohttp

from homeassistant.components import frontend, panel_custom, websocket_api
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import ConfigEntryError
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.loader import async_get_integration

from . import music, music_library, pdf, vacuum_jobs
from .const import DOMAIN, FILES_URL, FOLDER, LOADER, PANEL_PATH


@callback
def async_page_exists(hass: HomeAssistant) -> bool:
    """Return if something else already uses our address."""
    return PANEL_PATH in hass.data.get(frontend.DATA_PANELS, {})


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Put the dashboard in the sidebar."""
    if async_page_exists(hass):
        raise ConfigEntryError(translation_domain=DOMAIN, translation_key="page_exists")
    folder = Path(__file__).parent / FOLDER
    if not await hass.async_add_executor_job((folder / LOADER).is_file):
        raise ConfigEntryError(translation_domain=DOMAIN, translation_key="no_files")

    # These two cannot be undone until a restart, so only the first time.
    if DOMAIN not in hass.data:
        await hass.http.async_register_static_paths([StaticPathConfig(FILES_URL, str(folder), True)])
        websocket_api.async_register_command(hass, websocket_pdf)
        websocket_api.async_register_command(hass, websocket_music_cover)
        websocket_api.async_register_command(hass, websocket_music_library)
        vacuum_jobs.async_setup(hass)
        hass.data[DOMAIN] = True

    version = (await async_get_integration(hass, DOMAIN)).version
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_PATH,
        webcomponent_name="rura-dash",
        sidebar_title="Rura Dash",
        sidebar_icon="mdi:view-dashboard",
        module_url=f"{FILES_URL}/{LOADER}?v={version}",
        handle_safe_area=True,
    )
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Take the dashboard out of the sidebar."""
    frontend.async_remove_panel(hass, PANEL_PATH)
    return True


@websocket_api.websocket_command({"type": f"{DOMAIN}/pdf", "url": str})
@websocket_api.async_response
async def websocket_pdf(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send a pdf of the FIA as base64."""
    try:
        content = await hass.async_add_executor_job(pdf.fetch, msg.get("url", ""))
    except urllib.error.HTTPError as error:
        connection.send_error(msg["id"], "fetch_failed", f"De FIA gaf fout {error.code}")
    except (OSError, ValueError) as error:
        connection.send_error(msg["id"], "fetch_failed", f"Ophalen mislukt: {error}")
    else:
        connection.send_result(msg["id"], {"content": base64.b64encode(content).decode()})


@websocket_api.websocket_command({"type": f"{DOMAIN}/music_cover", "config_entry_id": str, "url": str})
@websocket_api.async_response
async def websocket_music_cover(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send a cover of Music Assistant as base64."""
    entry = hass.config_entries.async_get_entry(msg.get("config_entry_id", ""))
    if entry is None or entry.domain != "music_assistant":
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Music Assistant not found")
        return
    try:
        kind, content = await music.fetch(async_get_clientsession(hass), entry.data.get("url", ""), msg.get("url", ""))
    except (aiohttp.ClientError, TimeoutError, ValueError) as error:
        connection.send_error(msg["id"], "fetch_failed", str(error))
    else:
        connection.send_result(msg["id"], {"type": kind, "content": base64.b64encode(content).decode()})


@websocket_api.websocket_command({"type": f"{DOMAIN}/music_library", "config_entry_id": str, "get": str, "args": dict})
@websocket_api.async_response
async def websocket_music_library(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send what is in Music Assistant, with the service it comes from."""
    entry = hass.config_entries.async_get_entry(msg.get("config_entry_id", ""))
    if entry is None or entry.domain != "music_assistant":
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Music Assistant not found")
        return
    try:
        result = await music_library.ask(
            async_get_clientsession(hass), entry.data.get("url", ""), entry.data.get("token"), msg.get("get", ""), msg.get("args", {}), connection.user.id
        )
    except (aiohttp.ClientError, TimeoutError, ValueError, KeyError, TypeError, AttributeError) as error:
        connection.send_error(msg["id"], "fetch_failed", f"{type(error).__name__}: {error}")
    else:
        connection.send_result(msg["id"], result)
