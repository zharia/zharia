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


## Ambient environment and procedural weather

The weather layer is an authored, procedural environment rather than a live forecast. It is shared by the landing page, project pages, case studies and the murmuration explainer.

### Independent solar and weather systems

- **Solar cycle** follows the visitor's browser-local clock. A restrained approximation places dawn near 06:00 and dusk near 18:00, with a moving sun glow, warm dawn/dusk tint, and a subdued moon and stars at night. This is an aesthetic local-time cycle, not astronomical ephemeris or location-aware sunrise/sunset calculation.
- **Weather** is independent of the clock. Each page load samples a new initial state from clear, partly cloudy, overcast, haze, mist, rain, shower and rare storm conditions.
- **Cloudscape** receives fresh animation phases, drift durations, initial density and evolving opacity on each load. Weather transitions alter cloud density and haze gradually rather than switching abruptly.
- **Wind** starts with a page-local direction, phase and strength. The same evolving field moves rain and contributes a bounded environmental influence to the birds.
- **Rain** is conditional, not continuous. Its intensity eases in and out, with bounded particle counts and a single batched canvas stroke.
- **Rainbows** are eligible only after a wet period clears, during daylight and when cloud cover has reduced. They fade in and out rather than appearing as a permanent decoration.
- **Storms** are rare; lightning is occasional and restrained. Mist and haze alter atmospheric diffusion without requiring additional particle systems.

### Per-load variation and continuity

A fresh random state is generated for every full page load. It changes cloud phase, speed and density; initial weather; wind direction and strength; and the initial placement of rain particles. Conditions then persist for a bounded interval and transition over several minutes. This gives repeat visits a different opening atmosphere without turning the environment into frame-by-frame random noise.

The solar phase remains tied to local time while the weather varies independently. Thus a reload at the same hour can produce different cloud and weather conditions without changing the time-of-day lighting. No geolocation permission or external weather API is used, and the display must not be interpreted as actual local meteorology.

The renderer is a separate 2D canvas beneath the birds and site header. It caps backing resolution at 1920 pixels on the longest edge, targets 30 fps, bounds the rain particle pool, pauses while the document is hidden, cleans up its animation frame and event listeners, and does not animate when reduced motion is requested.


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
