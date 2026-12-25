# Murmuration dynamics

The landing-page murmuration uses a layered model rather than a scripted formation.

## Dynamics layers

1. **Local social dynamics** — each bird responds to a bounded neighbourhood for separation, alignment and cohesion.
2. **Multiscale flow** — `MultiscaleFlowField` supplies a deterministic, time-coherent environmental field at broad, subgroup and individual scales.
3. **Shared atmosphere** — the weather engine publishes one stable environmental snapshot containing wind, cloud cover, precipitation, haze, moisture, instability, turbulence and solar illumination. The flock reads it once per simulation frame.
4. **Transient behavioural disturbances** — significant individual turns can seed short-lived travelling wave packets. These propagate locally, expand modestly and dissipate.
5. **Flight mechanics** — the resulting bounded steering is integrated with individual heading, banking, wing articulation and Bézier-timed wingbeats.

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


## Shared environmental state and procedural weather

The weather layer is a coherent, continuously evolving procedural environment, not a live forecast. It runs on the landing page, project pages, case studies and this explainer.

### One state, several consequences

The weather engine owns a stable shared environmental snapshot. It is updated once per weather frame and read without allocation by the flock. Its fields are:

| State | Meaning | Visual / behavioural consequences |
|---|---|---|
| Wind vector and strength | Prevailing direction, gust and intensity | Cloud drift, rain slant, flock drift and crosswind banking |
| Cloud cover | Effective sky occlusion | Cloud morphology, CSS cloud-bank opacity and solar attenuation |
| Precipitation | Current rain intensity | Batched rain strokes and wet-to-clearing transitions |
| Moisture | Accumulated atmospheric moisture | Mist, haze and the plausibility of wet phases |
| Instability | Convective potential in this authored model | Turbulence, gust response and storm character |
| Turbulence | Bounded combination of instability, wind and rain | Slightly looser flock spacing and more responsive flight |
| Solar intensity and warmth | Local-clock daylight modified by cloud cover | Sun glow, sky palette and warm horizon light |

Each weather condition has target values for these variables. They ease towards those targets rather than snapping. Moisture and instability therefore evolve with the weather phase instead of being unrelated decorative switches. This is a deliberately lightweight state model, not a numerical atmospheric solver.

### Cloud morphology and lighting

Three cloud forms are generated once as offscreen sprites: high, wispy formations; broad layered cover; and deeper convective clouds. The existing seven cloud instances select the appropriate sprite for the current condition. The number of cloud instances and their draw calls do not increase.

Cloud cover attenuates solar intensity. The sky gradient carries a more coherent transition from warm dawn and dusk through cool overcast light to darker storm conditions. Haze and mist use the existing atmospheric veil; lightning continues to use the existing full-scene flash.

### Weather-aware flight

The bird renderer reads the shared environmental state once per frame, not once per bird. Prevailing wind contributes a small bounded drift force; turbulence slightly adjusts separation and cohesion; crosswind influences banking; and headwind modestly increases wingbeat effort and cadence. Cadence is integrated over time, preserving phase continuity as the wind changes.

These influences remain subordinate to local flocking. They do not impose a common heading, group target or formation. Birds remain independent agents responding to nearby birds and a shared environment.

### Progression and limitations

The authored sequence moves through clear, broken-cloud, overcast, rain, clearing, haze, showers and mist. Condition durations remain approximately 78–118 seconds, with occasional storms. Moisture, instability, wind, cloud cover and precipitation transition smoothly. A rainbow may follow a wet phase when daylight and cloud conditions permit.

The sun path follows the visitor's browser-local clock. Dawn, daylight, dusk and night are aesthetic approximations, not astronomical ephemerides. No geolocation permission, external weather API or real meteorological observations are used. The environment is intentionally varied on each page load.

### Rendering and accessibility

The weather canvas remains capped at 30 fps and 1920 pixels on its longest backing-store edge. Rain remains bounded at 120 drops and is drawn as one batched path. Seven cloud instances reuse one of three pre-rendered sprites. No additional canvas, particle population, timer or animation loop is introduced.

The two existing CSS cloud-bank opacity values are now written at most four times per second, and only when their rounded values change materially. The condition label is updated at a lower cadence. Reduced-motion mode still advances the environmental state at 2 fps while suppressing continuous cloud and rain movement.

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
- The rain population is bounded to 120 drops; active strokes are batched into one path and one stroke.
- Rain and the flock consume the same prepared wind vector; prevailing direction and gust trigonometry are evaluated once per weather frame.
- The weather canvas backing store is capped at 1920 pixels on its longest edge, and uses native resolution below that threshold.
- Three cloud morphologies are pre-rendered once and reused by the existing seven cloud instances; the number of cloud draw calls is unchanged.
- CSS cloud opacity is updated at most four times per second and only when values change, rather than writing custom properties on every weather frame.

These are structural performance improvements, not a claim of a measured frame-rate result on every device. The repository's deployment build verifies compilation; actual frame-time profiling still requires a browser on representative hardware.


### Simulation housekeeping

- The six background wavelet packets now have their moving centres, orientations, wave vectors and phase offsets prepared once per simulation frame, rather than recalculated for every bird sample.
- Expired transient disturbances are compacted in place; the flow simulation no longer allocates a replacement array on each frame.
- Shared prevailing-wind direction trigonometry is cached for the current frame.
- The WebGL backing resolution is capped at 2560 pixels on its longest edge as well as by device pixel ratio, avoiding an unnecessarily large full-screen transparent render target on 4K displays.
- Shared GPU geometries and materials are disposed once, even though they are referenced by multiple bird meshes.
