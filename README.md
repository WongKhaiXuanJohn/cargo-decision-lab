# Cargo Decision Lab
A self-contained, offline LNG delivery simulator for a three-minute presentation. Open index.html in a current desktop browser. No installation, API keys or network access are required. Drag the scene to orbit the original 3D LNG carrier and terminals. The labelled routes are schematic.
 
## Present the case
1. Original plan. The cargo is committed to A. Tuesday arrival is within the Wednesday cutoff.
2. Ship delayed. A 48-hour delay moves A’s arrival to Thursday. Its extension is pending and none of the alternative destinations has clearance, so the desk must hold.
3. A confirms. Thursday becomes an agreed arrival time, making A available.
4. Switch cleared. In this alternative branch A declines the extension, but the switch is approved, including cover for the obligation to A. B can accept Friday.
 
Click Present then use the left/right arrow keys or click the scenario tabs. Reset restores all initial values. Change any controls to test other outcomes. Open Commercial assumptions to vary sales prices and daily delay cost. An estimated margin shown for a restricted option is hypothetical. Only permitted, in-window options are ranked.
 
## GitHub Pages
Put index.html and src/ in the repository root. Configure Pages to serve the branch root. The app uses relative paths and no build step. The separate single-file edition embeds the same stylesheet and JavaScript for offline sharing.
 
## Project structure
- src/model.js — pure scenario logic, date calculations and margin.
- src/scene.js — dependency-free orthographic 3D projection, geometry, lighting and camera.
- src/app.js — display, presets, controls and presentation mode.
- src/style.css — responsive layout and typography.
- test.cjs — model checks. Run node test.cjs.
 
All financial inputs, dates and approvals are illustrative. Arrival windows are modelled by closing time; all scenario arrivals are at or after the assumed openings. A confirmed extension runs through Thursday at 12:00 UTC. Switching permission bundles all required approvals and cover for A. Commercial inputs can be changed for discussion; no external data is used.

## Route forecast and arrival comparison
Each buyer has a planned arrival. Expected arrival adds the ship delay in hours; both timestamps use UTC. The confirmed closing time remains a separate column. On the 3D chart, green marks the current recommendation. An amber dashed arc appears only on hold and marks a route to investigate. Drag to rotate the chart. The route signal follows the operating system’s reduced-motion setting.

For the live demo, select **Ship delayed**. A has the highest conditional margin if its extension comes through, with zero time left in the extended window. Under **Route to investigate**, change **Further delay** to **+6 h**. A drops out and the amber route moves to B, which still requires clearance. The main delay, delivery table and desk decision stay on the current scenario while you explore this what-if.

The forecast uses explicit scenario rules. It applies the further delay and related costs and evaluates the effect of clearing outstanding approvals. It never reopens a declined extension. Among the remaining options it selects the highest estimated margin; equal margins favour A. It makes no estimate of buyer behaviour or approval probability.

## Four-buyer demo
C is a shorter route with lower freight and an early cutoff. D has the longest passage, highest freight and latest cutoff. Each alternative requires separate clearance.
Select **Switch cleared**, then clear C and D as well. Move the delay to 30, 54 and 78 hours. At the default prices the preferred destination changes from C to B to D as windows close.
Select **Play route** to see a time-compressed sailing preview. The carrier turns, produces a wake and slows as it approaches the terminal. Pause, resume or replay the approach. The preview returns to the starting position when the preferred destination changes. A hold keeps the vessel in place while the amber route identifies a conditional option. Animation time is independent of the commercial ETA.
