# AI Filmmaking Warriors — Day 02: Cinematography Lab

An interactive presentation (40 slides) plus a real-time 3D cinematography studio that teaches **Camera Angles, Shot Sizes, Camera Framing and Composition & Visual Storytelling**.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve the build
```

## Modes

- **Presentation**: 40 slides on a fixed 1920×1080 stage that scales to any screen. Navigate with ← / →, PageUp/PageDown, Space, the progress bar, or the Prev/Next buttons. Fullscreen and Exit Presentation are in the bottom bar.
- **3D Simulation**: a studio, a restaurant set, an event venue (Framing Lab) and a lakeside park (Composition Lab: Rule of Thirds, Center vs Off-Center, Breathing Space, Leading Lines, Visual Depth, Fourth Wall, Visual Storytelling). The studio is a procedural sound stage with a cinema camera on a fluid-head tripod, an actor, key/fill/back lights with softboxes, a cyclorama and set props.
  - **Live Camera View** is rendered by the virtual cinema camera itself (render target → physical depth-of-field + exposure shader). It also feeds the camera's on-board monitor and the director's monitor in the scene.
  - Views: Workspace, Live Camera and Split (the default).
  - Every slide's **GO TO 3D SIMULATION** button opens the matching preset with an automatic camera move. **Back to Presentation** returns to the slide you came from.

## Controls

| Input | Action |
| --- | --- |
| W / S | Move forward / backward |
| A / D | Move left / right |
| Q / E | Move down / up |
| ← / → | Pan |
| ↑ / ↓ | Tilt |
| Z / C | Roll (Dutch) |
| + / − | Zoom |
| [ / ] | Focus near / far |
| Shift | Faster movement |
| Esc | Deselect object |
| Drag / scroll in workspace | Orbit / zoom the observer view |
| Drag / scroll in live view | Pan & tilt / zoom the cinema camera |
| Click / tap an object | Select it and show its info panel (when Object Interaction is ON) |

## Architecture

```
src/
  state/store.ts          app + simulation UI state (zustand)
  state/rig.ts            cinema camera values, manual input, GSAP auto demo, presets → rig
  data/presets.ts         16 camera-angle / shot-size presets + Hinglish explanations
  data/objects.ts         info for every selectable 3D object
  three/                  procedural textures, PBR materials, registries (anchors, selection)
  components/presentation Presentation, SlideRenderer (15 slides), SlideNavigation, Visuals
  components/simulation   Simulation, ThreeDScene, CinemaCamera, Subject, StudioLights,
                          StudioEnvironment, RenderPipeline (+ dofShader), CameraController,
                          LiveCameraView, ObjectSelection, AnnotationSystem,
                          SimulationInfoPanel, SimulationControls, WorkspaceHelpers
  components/RenderStill  ?render=<preset> mode used to produce the slide stills
scripts-render.cjs        regenerates public/renders/*.jpg from the 3D studio (Playwright)
```

The slide images in `public/renders/` are real renders of this 3D studio. To regenerate them, start `npm run preview` and run `node scripts-render.cjs http://localhost:4173/`.

## Actors

The two realistic actors in the 3D simulation are Microsoft Rocketbox avatars
(`Male_Adult_03`, `Female_Adult_07`, MIT licence, see `public/models/LICENSE-Rocketbox.md`).
Their FBX files were converted once to glTF JSON (`public/models/*/*.gltf.json`) and the TGA textures
to JPG/PNG. The arms are posed from T-pose to a relaxed stance at load time (`src/components/simulation/Actors.tsx`).

## Offline build

```bash
npm run build && node scripts/build-single.cjs   # writes release/cinematography-lab.html (all assets inlined)
```
