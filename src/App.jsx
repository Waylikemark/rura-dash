import { useLayoutEffect } from "react";
import { IconContext } from "@phosphor-icons/react";
import { navigateTo, useGoBack, useRoute } from "./hass/navigation.js";
import TabsPage from "./pages/TabsPage.jsx";
import { HeaderIconPage, NowIconPage, TabIconPage, TileIconPage } from "./pages/IconPage.jsx";
import SettingsPage from "./pages/SettingsPage.jsx";
import SettingsAppearancePage from "./pages/SettingsAppearancePage.jsx";
import SettingsBackupPage, { BackupPage, PasteBackupPage } from "./pages/SettingsBackupPage.jsx";
import SettingsViewsPage from "./pages/SettingsViewsPage.jsx";
import SettingsViewPage from "./pages/SettingsViewPage.jsx";
import SettingsTabPage from "./pages/SettingsTabPage.jsx";
import SettingsHeaderPage from "./pages/SettingsHeaderPage.jsx";
import SettingsHeaderItemPage from "./pages/SettingsHeaderItemPage.jsx";
import SettingsGroupPage from "./pages/SettingsGroupPage.jsx";
import SettingsTilePage from "./pages/SettingsTilePage.jsx";
import { NowAddPage, NowItemPage } from "./pages/SettingsNowPage.jsx";
import AddPage, { PickLook } from "./pages/AddPage.jsx";
import { PickContent, PickMembers, PickCondition, PickHeader } from "./pages/PickPage.jsx";
import MusicPage from "./pages/MusicPage.jsx";
import ProblemPage from "./pages/ProblemPage.jsx";
import Guard from "./components/Guard/Guard.jsx";
import PageStack from "./components/PageStack/PageStack.jsx";
import { DetailProvider } from "./components/Detail/Detail.jsx";
import { useHass } from "./hass/HassContext.jsx";
import { useSettings, useSettingsSync } from "./settings/store.js";
import { useStartPage } from "./settings/defaultPanel.js";
import css from "./styles/index.js";
import { useColorMode } from "./hass/useColorMode.js";
import { resetEdges, setEdges } from "./hass/edges.js";

// Addresses:
//   /                                       first tab
//   /tab/<id>                               another tab
//   /music/<player>                         the music library with this player
//   /music/<player>/<step>/<step>           deeper: a kind, an album (hass/music.js)
//   /settings                               the gear
//   /settings/appearance                    light/dark, background, tab bar
//   /settings/backup                        keep the layout, and the copies there are
//   /settings/backup/<id>                   one copy: put it back or remove it
//   /settings/backup/paste                  a layout as text, from another Home Assistant
//   /settings/views                         views (a layout per screen) and who sees which
//   /settings/views/<id>                    one view: name, look at it, copy, remove
//   /settings/<tab>                         tab: name, icon, groups
//   /settings/<tab>/icon                    icon of the tab
//   /settings/<tab>/header                  subtitle and badges of the tab
//   /settings/<tab>/header/subtitle         pick entities for the subtitle (or /badges)
//   /settings/<tab>/header/subtitle/<item>  one entity there: name, text, icon, remove
//   /settings/<tab>/<group>                 group: name, tiles
//   /settings/<tab>/<group>/new             add something: a device, a title, a block
//   /settings/<tab>/<group>/new/<entity>    how should this device look?
//   /settings/<tab>/<group>/<tile>          tile: name, icon, options
//   /settings/<tab>/<group>/<tile>/icon     its icon (also under .../header/subtitle/<item>/icon)
//   /settings/<tab>/<group>/<tile>/condition pick a condition
//   /settings/<tab>/<group>/<tile>/content  pick other entities for the text below the name
//   /settings/<tab>/<group>/<tile>/add      add something to the block "Nu"
//   /settings/<tab>/<group>/<tile>/item/<id> one part of that block (and its icon under .../icon)
//   /settings/<tab>/<group>/<tile>/members  pick the cards of a bundle
function choosePage([first, tab, group, tile, sub, last], segments) {
  if (first === "music") return <MusicPage entityId={tab ?? ""} steps={segments.slice(2)} />;
  if (first !== "settings") return <TabsPage />;
  const ids = { tabId: tab, groupId: group, tileId: tile };
  if (tab === "appearance") return <SettingsAppearancePage />;
  if (tab === "backup") return !group ? <SettingsBackupPage /> : group === "paste" ? <PasteBackupPage /> : <BackupPage backupId={group} />;
  if (tab === "views") return group ? <SettingsViewPage viewId={group} /> : <SettingsViewsPage />;
  if (group === "icon" && !tile) return <TabIconPage tabId={tab} />;
  if (group === "header" && last === "icon") return <HeaderIconPage tabId={tab} kind={tile} itemId={sub} />;
  if (group === "header" && sub) return <SettingsHeaderItemPage tabId={tab} kind={tile} itemId={sub} />;
  if (group === "header") return tile ? <PickHeader tabId={tab} kind={tile} /> : <SettingsHeaderPage tabId={tab} />;
  if (tile === "new") return sub ? <PickLook {...ids} entityId={sub} /> : <AddPage {...ids} />;
  if (sub === "add") return <NowAddPage {...ids} />;
  if (sub === "item") return segments[6] === "icon" ? <NowIconPage {...ids} itemId={last} /> : <NowItemPage {...ids} itemId={last} />;
  if (sub === "icon") return <TileIconPage {...ids} />;
  if (sub === "content") return <PickContent {...ids} />;
  if (sub === "members") return <PickMembers {...ids} />;
  if (sub) return <PickCondition {...ids} />;
  if (tile) return <SettingsTilePage {...ids} />;
  if (group) return <SettingsGroupPage {...ids} />;
  if (tab) return <SettingsTabPage {...ids} />;
  return <SettingsPage />;
}

export default function App() {
  const { hass, element, panel } = useHass();
  const { segments } = useRoute();
  const goBack = useGoBack();
  useSettingsSync(hass);
  const { known, values } = useSettings();
  const inSettings = segments[0] === "settings";
  const above = inSettings || segments[0] === "music"; // a page over the tabs
  const leaving = useStartPage(hass, panel?.url_path ?? "rura-dash", (path) => navigateTo(`/${path}`, { replace: true }));

  // Light or dark, also for the edges of Home Assistant around it (see hass/edges.js).
  const mode = useColorMode(values.appearance.mode);
  useLayoutEffect(() => {
    element.dataset.mode = mode;
    setEdges(mode);
  }, [element, mode]);
  useLayoutEffect(() => resetEdges, []);

  return (
    <IconContext.Provider value={{ size: 24, weight: "regular" }}>
      <style>{css}</style>
      <div className="app" lang="nl">
        <div className="wallpaper" aria-hidden />
        {/* Show nothing until the settings have arrived, otherwise the layout jumps. Also nothing on the way to another dashboard. */}
        {known && !leaving && (
          <DetailProvider>
            {/* All tabs together are one page; settings screens and the music library slide over it. */}
            <PageStack
              pageKey={above ? segments.join("/") : "tabs"}
              depth={above ? segments.length : 0}
              onBack={(previous) => goBack(previous === "tabs" ? "/" : `/${previous}`)}
            >
              <Guard name="the page" watch={[values]} fallback={({ retry }) => <ProblemPage settings={inSettings} retry={retry} />}>
                {choosePage(segments, segments)}
              </Guard>
            </PageStack>
          </DetailProvider>
        )}
      </div>
    </IconContext.Provider>
  );
}
