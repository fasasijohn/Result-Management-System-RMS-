import { Canvas } from "tempo-sdk/canvas";
import { RouteStoryboard } from "tempo-sdk/canvas";
import { Storyboard as TempoCanvasStoryboard } from "tempo-sdk/canvas";
import Storyboard1 from "./Storyboard1";

export default function SchoolResultsPrototypeCanvas() {
  return (
    <Canvas name="School Results Prototype" backgroundColor="#232323">
      <RouteStoryboard id="P0 Foundations" name="P0 · Foundations" route="/?screen=foundation" layout={{ x: 0, y: 0, width: 1440, height: 900 }} />
      <RouteStoryboard id="P1 Overview" name="P1 · Overview" route="/?screen=overview" layout={{ x: 1500, y: 0, width: 1440, height: 900 }} />
      <RouteStoryboard id="P2 Setup" name="P2 · First-run setup" route="/?screen=setup" layout={{ x: 3000, y: 0, width: 1440, height: 900 }} />
      <RouteStoryboard id="P3 Score entry" name="P3 · Score entry" route="/?screen=entry&subject=math" layout={{ x: 0, y: 960, width: 1440, height: 900 }} />
      <RouteStoryboard id="P4 Locked grid" name="P4 · Locked grid" route="/?screen=locked&subject=math" layout={{ x: 1500, y: 960, width: 1440, height: 900 }} />
      <RouteStoryboard id="P5 Results" name="P5 · Class results" route="/?screen=results" layout={{ x: 3000, y: 960, width: 1440, height: 900 }} />
      <RouteStoryboard id="P6 Draft card" name="P6 · Draft report card" route="/?screen=draft&student=001" layout={{ x: 0, y: 1920, width: 1440, height: 900 }} />
      <RouteStoryboard id="P7 Final card" name="P7 · Final report card" route="/?screen=final&student=005" layout={{ x: 1500, y: 1920, width: 1440, height: 900 }} />
      <RouteStoryboard id="P8 Students" name="P8 · Students & import" route="/?screen=students" layout={{ x: 3000, y: 1920, width: 1440, height: 900 }} />
      <RouteStoryboard id="P9 Analytics" name="P9 · Analytics" route="/?screen=analytics" layout={{ x: 0, y: 2880, width: 1440, height: 900 }} />
      <RouteStoryboard id="P10 Packages" name="P10 · Packages" route="/?screen=packages" layout={{ x: 1500, y: 2880, width: 1440, height: 900 }} />
      <RouteStoryboard id="P11 Backup" name="P11 · Backup & restore" route="/?screen=backup" layout={{ x: 3000, y: 2880, width: 1440, height: 900 }} />
      <RouteStoryboard id="P12 Entry mode" name="P12 · Entry mode" route="/?screen=entryMode&subject=math" layout={{ x: 0, y: 3840, width: 1440, height: 900 }} />
      <RouteStoryboard id="P13 Help" name="P13 · Help & diagnostics" route="/?screen=help" layout={{ x: 1500, y: 3840, width: 1440, height: 900 }} />
      <TempoCanvasStoryboard
        id="Storyboard1"
        name="Storyboard1"
        component={Storyboard1}
        layout={{ x: 2100, y: -122, width: 240, height: 60 }}
      />
    </Canvas>
  );
}
