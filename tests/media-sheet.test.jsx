// The sheet of a media player: what is at the top, and which controls there are.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MusicNotes } from "@phosphor-icons/react";
import MediaControls, { MediaHead } from "../src/components/Detail/MediaControls.jsx";
import { HassProvider } from "../src/hass/HassContext.jsx";

const ID = "media_player.box";
const SONOS = 1 | 4 | 16 | 32;
const TV_BOX = 1 | 128 | 256 | 1024 | 2048;
const make = (state, attributes = {}, entity_id = ID) => ({ entity_id, state, attributes });
const render = (Part, e, { props = {}, more = [], entities = {} } = {}) => {
  const hass = { states: Object.fromEntries([e, ...more].map((x) => [x.entity_id, x])), entities, devices: {}, services: {}, callWS: async () => null, user: {} };
  return renderToStaticMarkup(<HassProvider value={{ hass }}><Part e={e} tile={{ entity: e.entity_id }} {...props} /></HassProvider>);
};
const head = (e, more) => render(MediaHead, e, { props: { label: "Speaker", icon: MusicNotes, status: "Niet actief" }, ...more });

describe("the top", () => {
  it("is what plays, with the player below it", () => {
    const out = head(make("playing", { media_title: "Song", media_artist: "Singer", media_content_type: "music", group_members: ["a", "b"] }));
    expect(out).toMatch(/<h2>Song<\/h2><p>Singer · Speaker \+1<\/p>/);
    expect(out).toContain("<button");
  });
  it("says it when it is paused, and calls the sound of the tv by its name", () => {
    expect(head(make("paused", { media_title: "Song", media_content_type: "music" }))).toContain("<p>Gepauzeerd · Speaker</p>");
    const tv = head(make("playing", { media_title: "TV", source: "TV" }));
    expect(tv).toContain("<h2>Geluid van de tv</h2><p>Speaker</p>");
    expect(tv).not.toContain("<button"); // the large player would be empty
  });
  it("is the player itself when nothing plays, also if it still reports its last title while off", () => {
    for (const e of [make("idle"), make("off", { media_title: "Song" })]) {
      const out = head(e);
      expect(out).toContain("<h2>Speaker</h2><p>Niet actief</p>");
      expect(out).not.toContain("<button");
    }
  });
  it("has power only for a player that can, and not when the state is a guess", () => {
    expect(head(make("on", { supported_features: TV_BOX }))).toContain('aria-checked="true" aria-label="Uitzetten"');
    expect(head(make("off", { supported_features: TV_BOX }))).toContain('aria-checked="false" aria-label="Aanzetten"');
    expect(head(make("on", { supported_features: SONOS }))).not.toContain("switch");
    expect(head(make("on", { supported_features: TV_BOX, assumed_state: true }))).not.toContain("switch");
  });
});

describe("the controls", () => {
  const song = { media_title: "Song", media_content_type: "music", volume_level: 0.3, supported_features: SONOS };
  it("music: volume upright, and previous, pause and next", () => {
    const out = render(MediaControls, make("playing", song));
    for (const x of ['aria-orientation="vertical"', "Vorige", "Pauzeren", "Volgende"]) expect(out).toContain(x);
  });
  it("sound of the tv: nothing to pause", () => {
    const out = render(MediaControls, make("playing", { ...song, media_title: "TV", source: "TV", source_list: ["TV"] }));
    expect(out).toContain('aria-orientation="vertical"');
    expect(out).not.toMatch(/Pauzeren|Volgende|Luidsprekers/);
  });
  it("a box with a remote: softer and louder in its row, no second play button", () => {
    const remote = make("on", {}, "remote.box");
    const out = render(MediaControls, make("playing", { media_title: "Film", supported_features: TV_BOX }), { more: [remote], props: { tile: { entity: ID, remote: "remote.box" } } });
    for (const x of ["Selecteren", "Zachter", "Harder"]) expect(out.split(`aria-label="${x}"`)).toHaveLength(2);
    expect(out).not.toContain("media-buttons");
  });
  it("without a remote it keeps softer and louder", () => expect(render(MediaControls, make("on", { supported_features: TV_BOX }))).toContain("volume-buttons"));
});
