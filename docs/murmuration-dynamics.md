# Murmuration dynamics

The landing-page murmuration uses a layered model rather than a scripted formation.

## Dynamics layers

1. **Local social dynamics** — each bird responds to a bounded neighbourhood for separation, alignment and cohesion.
2. **Multiscale flow** — `MultiscaleFlowField` supplies a deterministic, time-coherent environmental field at broad, subgroup and individual scales.
3. **Transient behavioural disturbances** — significant individual turns can seed short-lived travelling wave packets. These propagate locally, expand modestly and dissipate.
4. **Flight mechanics** — the resulting bounded steering is integrated with individual heading, banking, wing articulation and Bézier-timed wingbeats.

## Wavelet construction

The background field uses compact Gaussian-windowed travelling waves. Each packet is derived from a scalar potential and converted into a two-dimensional velocity field by rotating its gradient by 90 degrees. This is the two-dimensional curl construction, giving a divergence-free contribution.

The field contains six deterministic packets across three characteristic spatial scales. Their centres and orientations evolve continuously; no per-frame random values are generated. This avoids temporal flicker and keeps the animation reproducible for a given initial state.

Turn-triggered disturbances are separate from the background field. They inherit the initiating bird's heading, travel briefly, expand and decay. The event list is bounded to prevent unbounded allocation.

## Stability and performance

- The flow is sampled once per bird per frame.
- The number of background packets is fixed.
- Active disturbances are capped at 18.
- The sampled vector is magnitude-limited before it reaches steering.
- Existing Reynolds-style local interactions remain authoritative; wavelets are an additive influence, not a replacement.
- No fluid solver, WebGPU requirement or new dependency is introduced.

## Tuning

The principal controls are the anchor scales, amplitudes, wave numbers and angular speeds in `multiscale-flow.ts`, plus the wavelet contribution in `murmuration.ts`. Tune amplitudes before increasing packet count. If the flock begins to look choreographed, reduce broad-scale amplitude; if it becomes jittery, reduce the smallest-scale amplitudes and transient event strength.


## Ambient environment and evolving procedural weather

The shared weather layer is a continuously evolving visual environment, not a live forecast. It runs on the landing page, project pages, case studies and the murmuration explainer.

### Independent environmental systems

- **Solar cycle:** follows the visitor's browser-local clock. Dawn, daylight, dusk and night affect the position and intensity of the sun or moon glow, sky tint and the condition indicator. Sunrise and sunset are aesthetic approximations, not astronomical ephemeris or location-aware calculations.
- **Weather progression:** each page load selects a random starting point in a repeating but varied sequence of clear, broken-cloud, overcast, rain, clearing, haze, shower and mist conditions. The sequence ensures that a long visit actually encounters materially different weather; wet conditions are followed by clearing rather than indefinite rain.
- **Transitions:** a condition lasts approximately 78–118 seconds. Cloud cover, haze, wind and precipitation ease towards their new values instead of snapping. The progression is deliberately observable over a normal visit, not hidden behind multi-hour random intervals.
- **Clouds:** each load receives independent cloud positions, scales, directions, speeds and animation phases. A compact cloud sprite is generated once and reused with a handful of canvas draw calls; the existing CSS cloud banks also respond to the changing cloud-cover value.
- **Wind:** starts with a random page-local direction and strength, then evolves with gusts. The same field advects rain and contributes a bounded environmental influence to the birds.
- **Rain and showers:** recur as part of the weather progression, with smoothly varying intensity and a bounded, batched particle system. Storms are occasional interruptions, followed by clearing.
- **Rainbows:** may emerge after a wet phase clears, when daylight returns and cloud cover is sufficiently reduced. They fade rather than appearing as static decoration.
- **Haze and mist:** alter the atmospheric veil and visibility; they do not rely on large particle populations.

### Per-load variation and continuity

A fresh random state is generated on each full page load. It determines the starting weather phase, cloud placement and movement, wind direction and strength, and initial precipitation positions. The solar cycle remains tied to local time, so a reload at the same hour can produce different weather without inventing a different time of day.

A small condition indicator reports the current weather and solar phase. This is intentional observability: the visitor can see that the environmental state is changing rather than having to infer it from subtle visual differences.

No geolocation permission or external weather API is used. The system is procedural atmosphere, not actual local meteorology.

### Rendering and accessibility

The weather canvas is independent of the bird renderer, targets 30 fps, caps backing resolution at 1920 pixels on the longest edge, batches rain into one stroke, and reuses a pre-rendered cloud sprite. It pauses while the document is hidden and removes its animation frame, listeners, canvas and condition indicator during cleanup.

With reduced motion enabled, continuous movement is suppressed but the weather state still progresses at a low update rate. The environment therefore does not silently disappear or remain frozen merely because the visitor has requested reduced motion.

## Rendering and performance

A performance review removed avoidable per-frame work from both visual systems.

### Bird scene

- Feather geometry is baked into one buffer per wing instead of 34 individual feather meshes per bird.
- The deforming wing membrane and its static feathers share one draw call per wing.
- Body, breast, head and bill are merged into one static geometry; the body and tail geometries and materials are shared across all 22 birds.
- Wing normals are not recalculated: every bird surface uses `MeshBasicMaterial`, so lighting normals have no visual effect.
- Wing interpolation values and trigonometric samples are precomputed. Dynamic buffer updates are restricted to the deforming membrane vertices; static feather vertices are not re-uploaded.
- Neighbour selection uses reusable fixed-size scratch arrays and squared distances. It no longer allocates candidate objects, sorts arrays or slices temporary lists every frame.
- The scene is capped at 60 rendered frames per second and the renderer's pixel ratio is capped at 1.25. Multisampling is disabled for this decorative transparent overlay.

The resulting bird scene has four mesh draw calls per bird (body, tail and two wings), rather than dozens of feather/body-part draws: 88 bird meshes for the 22-bird flock.

### Weather layer

- Rain is rendered at 30 fps; the bird scene retains its 60 fps budget.
- All rain streaks are batched into one canvas path and one stroke per weather frame.
- The rain population is bounded to 24–84 particles.
- Rain uses one shared wind sample per frame instead of recalculating local trigonometric wind for every drop.
- The weather canvas backing store is capped at 1920 pixels on its longest edge, and uses native resolution below that threshold.
- The weather canvas no longer redraws haze gradients every frame. The existing CSS cloudscape supplies the atmospheric layer.

These are structural performance improvements, not a claim of a measured frame-rate result on every device. The repository's deployment build verifies compilation; actual frame-time profiling still requires a browser on representative hardware.


### Simulation housekeeping

- The six background wavelet packets now have their moving centres, orientations, wave vectors and phase offsets prepared once per simulation frame, rather than recalculated for every bird sample.
- Expired transient disturbances are compacted in place; the flow simulation no longer allocates a replacement array on each frame.
- Shared prevailing-wind direction trigonometry is cached for the current frame.
- The WebGL backing resolution is capped at 2560 pixels on its longest edge as well as by device pixel ratio, avoiding an unnecessarily large full-screen transparent render target on 4K displays.
- Shared GPU geometries and materials are disposed once, even though they are referenced by multiple bird meshes.
