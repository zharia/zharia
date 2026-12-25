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


## Ambient weather

The portfolio now has a shared, lightweight weather layer:

- **Prevailing wind and gusts** are represented by a deterministic spatial-temporal field. The same field drives the subtle drift of rain and contributes a bounded force to each bird independently.
- **Light rain** is rendered as a sparse set of moving, oblique particles. Density and visibility breathe gently rather than switching abruptly between weather presets.
- **Atmospheric haze** uses a pair of broad, slowly moving gradients to soften the distance and connect the foreground birds with the cloud banks.

The weather renderer is a separate 2D canvas, layered above the cloudscape and page surfaces, but below the birds and site header. It caps device pixel ratio, bounds the particle count, pauses while the document is hidden, cleans up its animation frame and event listeners, and does not run when reduced motion is requested. It uses no external weather service: this is an authored ambient environment, not a representation of live Johannesburg conditions.
