<!--
  Profile README for github.com/zharia
  Keep this page focused on original work, architectural ideas and active areas of exploration.
-->

<div align="center">
  <img src="assets/profile-banner.svg" alt="Zharia — Beyond the obvious" width="100%" />

  <h1>Independent systems architect · Technologist · Entrepreneur</h1>

  <p>
    <strong>Building foundational technology at the intersection of computation, intelligence and infrastructure.</strong>
  </p>

  <p>
    <a href="https://github.com/zharia"><img src="https://img.shields.io/badge/GitHub-zharia-0b4587?style=flat-square&logo=github&logoColor=white" alt="GitHub"></a>
    <img src="https://img.shields.io/badge/Location-South%20Africa-0b4587?style=flat-square" alt="South Africa">
    <img src="https://img.shields.io/badge/Approach-First%20principles-64a6f7?style=flat-square" alt="First principles">
    <img src="https://img.shields.io/badge/Focus-Systems%20that%20compound-020a13?style=flat-square" alt="Systems that compound">
  </p>
</div>

---

## The short version

I am an independent technologist, systems architect and entrepreneur based in South Africa. My work ranges from low-level computational infrastructure to financial platforms, developer environments, AI systems and experimental simulations.

I am drawn to the layers beneath the interface: the protocols, models, execution engines, data structures and conceptual frameworks that make entire classes of software possible. I enjoy taking a difficult problem apart, questioning the assumptions hidden inside its conventional solutions, and designing a coherent system from first principles.

I do not regard engineering as the mere application of existing tools. It is the discipline of making useful things possible that were previously awkward, expensive, fragile or inconceivable.

**My recurring question is simple: what would the architecture look like if we were free to design it properly from the beginning?**

I care about ideas, but I care just as much about their manifestation: working software, rigorous tests, comprehensible documentation, useful products and sustainable businesses.

## Selected work

The projects below represent the principal threads of my current work. Some are substantial engineering efforts; others are broader platforms and ventures. I distinguish exploratory work from established products rather than pretending every idea is already production-ready.

### 01 / Foundational computation & messaging

<table>
  <tr>
    <td width="50%" valign="top">
      <h3><a href="https://github.com/zharia/Semantic-Computational-Runtime">Semantic Computational Runtime (SCR)</a></h3>
      <p><em>What if meaning, rather than machine instructions, were the primary abstraction of computation?</em></p>
      An experimental computational architecture built around a Semantic Field and an implementation-independent Semantic Machine. It explores semantic state, transformations, constraints and equivalence, with an execution architecture spanning a reference executor, MLIR, Mojo and provider-backed physical realisation.
      <p><sub>Computational semantics · MLIR · Mojo · Lean · formal methods</sub></p>
    </td>
    <td width="50%" valign="top">
      <h3><a href="https://github.com/zharia/HyrxMQ">Hyrx / HyrxMQ</a></h3>
      <p><em>Messaging semantics independent of brokers and wire protocols.</em></p>
      A native messaging substrate in Mojo, designed to support embedded, local and networked execution through one semantic engine. HyrxMQ is its independently deployable AMQP 0-9-1 broker product. The architectural distinction is deliberate: the engine owns messaging semantics; transports and protocols are adapters.
      <p><sub>Mojo · AMQP 0-9-1 · distributed systems · messaging · systems programming</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3><a href="https://github.com/zharia/mojotui">MojoTUI</a></h3>
      <p><em>A first-class terminal interface ecosystem for Mojo.</em></p>
      A typed, immediate-mode terminal UI framework with deterministic rendering, explicit terminal lifecycle, headless testing, composable widgets, Unicode-aware text and a serious editor foundation. The aim is a genuinely Mojo-native toolkit, not a superficial port of another language's abstractions.
      <p><sub>Mojo · terminal systems · rendering · type systems · developer tools</sub></p>
    </td>
    <td width="50%" valign="top">
      <h3>Hyrx++</h3>
      <p><em>The management and coordination layer for the Hyrx ecosystem.</em></p>
      Extending the messaging foundation with identity, federation, relationship-aware authorisation and assignment management, alongside a native Mojo management CLI. The management interface is being brought together with MojoTUI rather than treated as an unrelated control plane.
      <p><sub>Mojo · identity · federation · authorisation · orchestration</sub></p>
    </td>
  </tr>
</table>

### 02 / Operating environments & developer systems

<table>
  <tr>
    <td width="50%" valign="top">
      <h3><a href="https://github.com/zharia/orrery-window-manager">ORRERY</a></h3>
      <p><em>A spatial desktop that is also a development-environment manager.</em></p>
      A Linux Wayland desktop concept combining spatial workspaces with persistent, containerised development Contexts. Its central model separates where applications are presented from the isolated execution environments in which they live. Dev Containers provide the foundation; isolation and lifecycle are first-class architectural concerns.
      <p><sub>Wayland · Rust · TypeScript · containers · spatial interfaces</sub></p>
    </td>
    <td width="50%" valign="top">
      <h3><a href="https://github.com/zharia/sage-one-accounting-api">Sage One Accounting SDK</a></h3>
      <p><em>Strong contracts for real-world financial software.</em></p>
      A strongly typed TypeScript SDK for the South African Sage One Accounting API. The work includes generated API models with runtime validation, broad operation coverage and a carefully designed per-company request scheduler with fairness, rate-limit handling, cancellation and observability. The project is in beta; production assurance remains an explicit milestone.
      <p><sub>TypeScript · Node.js · Zod · API engineering · financial systems</sub></p>
    </td>
  </tr>
</table>

### 03 / Platforms, products & ventures

<table>
  <tr>
    <td width="50%" valign="top">
      <h3><a href="https://bluepages.co.za/home">BluePages</a></h3>
      <p><em>A professional directory and digital growth platform.</em></p>
      Building a platform intended to connect recognised professionals across the blue-collar and white-collar spectrum with the people who need their services. The broader model includes professional onboarding, agent-assisted growth and a scalable digital infrastructure for the services economy.
      <p><sub>Platforms · marketplaces · business systems · South Africa</sub></p>
    </td>
    <td width="50%" valign="top">
      <h3><a href="https://bytemoney.co.za">Byte Money</a></h3>
      <p><em>BuildTech is the new FinTech.</em></p>
      A technology venture exploring the infrastructure beneath financial and industrial systems: software platforms, digital-asset rails, automation, robotics software and simulation. The ambition is to turn deep technical capability into useful, composable products.
      <p><sub>FinTech · BuildTech · robotics · simulation · infrastructure</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3><a href="https://astraswitch.africa">AstraSwitch</a></h3>
      <p><em>Rails for Africa's digital-asset economy.</em></p>
      A financial infrastructure architecture focused on secure digital-asset services and the needs of professional intermediaries. Its design interests include double-entry accounting, zero-trust security, policy-driven authorisation and composable financial services.
      <p><sub>Digital assets · financial infrastructure · security · ledgers</sub></p>
    </td>
    <td width="50%" valign="top">
      <h3>AI-native software engineering</h3>
      <p><em>From conversation to executable systems.</em></p>
      Exploring the use of AI agents as engineering collaborators: turning specifications and ontologies into implementation plans, code, tests, documentation and governed delivery workflows. The objective is not code generation for its own sake, but a more rigorous and productive software-development process.
      <p><sub>AI agents · software architecture · automation · developer experience</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3><a href="https://github.com/zharia/sage-one-accounting-api">Netcash & financial integrations</a></h3>
      <p><em>Making financial services programmable.</em></p>
      Alongside accounting integrations, I am developing strongly typed payment-service integrations for the South African market, with an emphasis on explicit domain models, reliable payment workflows and production-grade engineering.
      <p><sub>TypeScript · payments · APIs · financial automation</sub></p>
    </td>
    <td width="50%" valign="top">
      <h3>Veylix</h3>
      <p><em>An AI-assisted software factory for the real economy.</em></p>
      Exploring a repeatable way to deliver professional websites and bespoke web applications to South African businesses: AI-assisted implementation, explicit project stages, expert review, and infrastructure designed to remain lean and maintainable.
      <p><sub>AI-assisted engineering · web platforms · automation · South Africa</sub></p>
    </td>
  </tr>
</table>

## The territory I explore

My interests are deliberately interdisciplinary. The most interesting problems tend to live between established disciplines.

| Domain | Questions that hold my attention |
|:--|:--|
| **Computer science & systems** | Programming languages, compilers, runtimes, distributed systems, operating systems, protocols and data architecture |
| **AI & intelligence** | Agentic systems, machine reasoning, computational models, embodied intelligence and simulation |
| **Mathematics & foundations** | Formal methods, type theory, logic, geometry, topology, graph theory and the structure of computation |
| **Physics & emergence** | Complex systems, artificial life, morphogenesis, dynamical systems and the emergence of organised behaviour |
| **Robotics & physical AI** | Simulation, physics engines, control, real-time systems and the bridge between digital models and physical action |
| **Finance & enterprise** | Financial infrastructure, accounting systems, digital assets, automation, marketplaces and business architecture |
| **Philosophy & metaphysics** | Ontology, epistemology, consciousness, identity, the nature of reality and the relationship between representation and being |

I am particularly interested in the boundary between **representation and reality**: how a model captures something about the world, what it necessarily leaves out, and how abstract structures become executable, observable consequences.

## Engineering principles

- **First principles over inherited assumptions.** Established solutions are valuable, but never beyond examination.
- **Semantics before implementation.** Define what a system means before deciding how it runs.
- **Explicit boundaries.** Ownership, identity, authority, lifecycle and failure behaviour should be designed rather than improvised.
- **Correctness is an architectural property.** Types, invariants, formal reasoning and executable tests belong in the design.
- **Composability over monoliths.** Prefer coherent components with explicit contracts and meaningful independence.
- **Documentation is part of the system.** An architecture that cannot be explained, inspected or maintained is unfinished.
- **Build for manifestation.** A beautiful abstraction must eventually survive contact with reality.

## Technology landscape

<div align="center">

**Languages & runtimes**

<img src="https://img.shields.io/badge/Rust-000000?style=flat-square&logo=rust&logoColor=white" />
<img src="https://img.shields.io/badge/Mojo-FF6B1B?style=flat-square&logoColor=white" />
<img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" />
<img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black" />
<img src="https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white" />
<img src="https://img.shields.io/badge/Lean-0065FF?style=flat-square&logoColor=white" />

**Infrastructure & computation**

<img src="https://img.shields.io/badge/Linux-FCC624?style=flat-square&logo=linux&logoColor=black" />
<img src="https://img.shields.io/badge/Kubernetes-326CE5?style=flat-square&logo=kubernetes&logoColor=white" />
<img src="https://img.shields.io/badge/MLIR-222222?style=flat-square&logo=llvm&logoColor=white" />
<img src="https://img.shields.io/badge/Wayland-FFBC00?style=flat-square&logoColor=black" />
<img src="https://img.shields.io/badge/AMQP-0B4587?style=flat-square&logoColor=white" />
<img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white" />

**Application & simulation**

<img src="https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB" />
<img src="https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white" />
<img src="https://img.shields.io/badge/Bevy-232326?style=flat-square&logoColor=white" />
<img src="https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white" />
<img src="https://img.shields.io/badge/Bullet_Physics-333333?style=flat-square&logoColor=white" />

</div>

## A little beyond the code

I am a business executive by vocation and a systems thinker by inclination. I am interested in the creation of things that have leverage: technology that reduces friction, infrastructure that enables new markets, and ideas that can become self-sustaining enterprises.

I have a longstanding fascination with computers and the evolution of computing, alongside a more philosophical interest in consciousness, metaphysics, ontology and the nature of emergence. I enjoy crossing boundaries between the technical, scientific, commercial and philosophical rather than treating them as separate intellectual territories.

I value intellectual honesty, independent thought, precision, curiosity and a willingness to challenge comfortable assumptions. I would rather discover that an elegant idea is wrong than preserve it through clever rhetoric.

**The objective is not to collect technologies. It is to understand systems deeply enough to create new ones.**

---

<div align="center">
  <h3>Explore · Question · Construct</h3>
  <p>Ideas are cheap. Coherent systems, rigorously manifested, are rather less so.</p>
  <a href="https://github.com/zharia?tab=repositories">Explore my repositories</a>
  &nbsp; · &nbsp;
  <a href="https://github.com/zharia">Follow the work</a>
  &nbsp; · &nbsp;
  <a href="https://bytemoney.co.za">Byte Money</a>
</div>
