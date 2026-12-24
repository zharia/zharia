export const caseStudies = [
  {
    slug: 'hyrxpp-sftp',
    project: 'Hyrx++',
    title: 'Separate authority from the movement of data.',
    discipline: 'Distributed systems · Computational object runtime',
    status: 'Integrated vertical slice; operational gates remain',
    summary: 'A computational-object runtime that coordinates identity, authority, representations and provider lifecycle, with SFTP as a first-class interface rather than a detached file-transfer product.',
    challenge: 'Ordinary file-transfer systems tend to conflate a path, a storage location and the authority to use the underlying resource. Hyrx++ approaches the problem from the other direction: identify the computational object, resolve the Principal and policy, establish a bounded grant and provider path, then let the protocol adapter move the bytes.',
    approach: 'The SFTP gateway maps authenticated SSH identities to Hyrx++ Principals. The runtime resolves logical object references, authorisation, representations and provider-specific locations. HyrxMQ can carry bounded control metadata between components; file contents remain on the SFTP/provider data path.',
    decisions: [
      'Treat SFTP as a first-class Hyrx++ interface sharing Core identity, authority, representation and lifecycle semantics.',
      'Keep AMQP control traffic separate from payload transfer; the broker is neither the authority nor the storage engine.',
      'Make immutable publication, grants, cancellation, abort and revocation explicit lifecycle concerns.',
      'Distinguish protocol acceptance from operational readiness and production custody.'
    ],
    outcome: 'The recorded Release Validation on 18 December 2026 passed all five jobs, including gateway/OpenDAL tests, the Mojo/Rust authority bridge, teardown regressions, production CLI compilation and embedded OpenSSH transfer acceptance. A separate historical comparative benchmark captured 160 samples across two backends, four sizes and read/write workloads.',
    evidence: [
      'Five-job integrated Release Validation passed on the documented 18 December candidate.',
      'The archived comparative benchmark contains 160 raw samples; immutable publication and native overwrite are explicitly not treated as semantically equivalent.',
      'The SFTP interface is documented as part of one Hyrx++ product, not a separate product.'
    ],
    limits: [
      'Benchmarking is currently paused and manual-only; the historical sample archive is not a claim of current performance superiority.',
      'Production supervisor restart drills, live overload acceptance and production filesystem custody verification remain open.',
      'The separated-process AMQP control plane is specified but not yet implemented.'
    ],
    sourceUrl: null,
    sourceLabel: 'The implementation repository is currently private.',
    relatedUrl: 'https://github.com/zharia/HyrxMQ',
    relatedLabel: 'Related public messaging infrastructure'
  },
  {
    slug: 'orun-persistent-computing',
    project: 'Ọ̀run',
    title: 'Make the computer persistent beyond its present host.',
    discipline: 'Operating environments · Systems engineering',
    status: 'Redox/QEMU guest and SFTP vertical slice accepted',
    summary: 'A computer is treated as an enduring computational identity whose physical host is an execution substrate, not its definition.',
    challenge: 'Conventional computing environments are often bound to the machine or provider on which they happen to run. Recovery, relocation and continuity then become difficult because the environment, its state and its host are treated as one thing.',
    approach: 'Ọ̀run separates the logical machine—its operating environment, persistent state and capabilities—from the compatible host that supplies processor time, memory, storage and devices. The initial implementation uses Redox OS on QEMU/x86-64 and establishes a usable guest before attempting broader migration capabilities.',
    decisions: [
      'Establish a functioning Redox userspace, console and filesystem path before treating a boot artefact as a usable machine.',
      'Preserve guest disk state; newer images do not silently replace the existing disk.',
      'Require explicit image updates and archive the prior disk before replacement.',
      'Treat host compatibility, recovery, security and migration as separate acceptance problems.'
    ],
    outcome: 'The repository records an accepted Redox x86-64 desktop image, accepted QEMU userspace and persistence, and an accepted live guest SFTP path. The documented guest acceptance passed 22 of 22 checks, including signed package verification, host-key rejection, authentication, symlink confinement and file operations.',
    evidence: [
      'Redox x86-64 desktop image and QEMU userspace/persistence are marked accepted in the execution record.',
      'Live guest acceptance records 22/22 checks passed.',
      'The SFTP path includes authentication, confinement, read/write, rename, truncate, append, unlink and directory operations.'
    ],
    limits: [
      'The accepted milestone is a functioning guest and SFTP vertical slice—not a completed portable-computer platform.',
      'Identity, broader persistence/recovery, secure migration, detachable seats, decentralised placement and live migration remain later planned phases.',
      'Build provenance and some security/governance dispositions remain open.'
    ],
    sourceUrl: 'https://github.com/zharia/orun',
    sourceLabel: 'Ọ̀run source and engineering record',
    relatedUrl: 'https://zharia.github.io/orun/',
    relatedLabel: 'Ọ̀run project site'
  },
  {
    slug: 'gtca-compatible-agency',
    project: 'GTCA',
    title: 'Compatibility without forced alignment.',
    discipline: 'Agent theory · Formal methods',
    status: 'Bounded Lean core and formalisation audit completed',
    summary: 'A structural account of how distinct agents may retain viable futures without needing identical objectives or a complete shared understanding of their possibility space.',
    challenge: 'Many accounts of cooperation begin by assuming shared goals, agreement or convergence. GTCA asks a different question: can agents pursue different objectives while retaining navigable routes through a shared system, or does interaction progressively remove the other’s meaningful options?',
    approach: 'The theory is expressed through a bounded finite-transition model. Its Lean formalisation distinguishes structural possibility from epistemic and operational access, models viability as an explicit domain-supplied predicate, and examines joint and separate navigation.',
    decisions: [
      'Keep structural compatibility distinct from objective alignment.',
      'Retain degrees of freedom even when an agent does not know about them.',
      'Use counterexamples to test the boundaries of the definitions rather than expanding the theory by analogy.',
      'State explicitly what the finite pairwise model does not represent.'
    ],
    outcome: 'The Lean application captures the minimal semantic core and proves properties of its definitions and examples, including divergent objectives with navigable compatibility. The formalisation audit and requested boundary counterexamples are recorded as complete.',
    evidence: [
      'Lean represents the distinction between structural possibility, epistemic accessibility and operational accessibility.',
      'The model includes viability-preserving navigation and examples of compatible agents with divergent objectives.',
      'The audit identifies the limits of the current finite, pairwise model.'
    ],
    limits: [
      'Lean proofs validate the formal definitions and examples; they do not certify empirical models or settle the adequacy of the agency function.',
      'The current criterion is finite-horizon and pairwise; collective scaling, learning, stochastic reachability and empirical validation are outside the present formal core.',
      'The research scope is deliberately bounded: further constructs require a demonstrated defect or necessary application.'
    ],
    sourceUrl: 'https://github.com/zharia/GTCA',
    sourceLabel: 'GTCA research and Lean formalisation',
    relatedUrl: 'https://zharia.github.io/GTCA/',
    relatedLabel: 'GTCA public introduction'
  },
  {
    slug: 'chronos-aquarium',
    project: 'Computational Xenobiology · Chronos Aquarium',
    title: 'Build an ecology from mathematical and computational rules.',
    discipline: 'Computational life · Simulation · Real-time graphics',
    status: 'Active research and simulation engineering',
    summary: 'A procedural, multi-scalar aquatic ecosystem exploring autonomous organisms, 4D geometry, ecology and environmental dynamics in a computational substrate.',
    challenge: 'The project asks how far biological concepts can be transferred into a computational universe without importing terrestrial assumptions as hard limits. The objective is not to copy an aquarium, but to investigate which mechanisms—perception, memory, resource use, communication, adaptation and ecological interaction—can be expressed mathematically and allowed to produce emergent organisation.',
    approach: 'Chronos Aquarium combines TypeScript, React, Three.js and custom GLSL with procedural terrain, organisms, cognitive agents, ecological fields, internal waves and a time-like fourth spatial coordinate. The repository also maintains technical monographs and tests for important simulation invariants.',
    decisions: [
      'Treat biology as a source of plausible mechanisms and constraints, not as a template that computational life must imitate.',
      'Use procedural generation rather than external model assets for the core ecosystem.',
      'Separate simulation state from render interpolation and keep fixed-step behaviour testable.',
      'Record which performance optimisations are measured and which remain hypotheses.'
    ],
    outcome: 'The repository describes a procedural ecosystem with autonomous fish, soft-body organisms, reef life, 4D geology, environmental dynamics and a procedural soundscape. Its documentation includes seven technical monographs and a substantial automated test suite.',
    evidence: [
      'The project identifies itself as a zero-external-asset procedural simulation.',
      'The repository documents seven technical monographs across physics, morphology, GPU computation, ontology and audio.',
      'The current README advertises 40 Vitest test suites; performance targets are not presented here as independently measured results.'
    ],
    limits: [
      'A visually rich simulation is not, by itself, evidence of biological validity.',
      'Some optimisation work is explicitly marked as unmeasured; GPU profiling and empirical calibration remain distinct tasks.',
      'The simulation is an experimental computational ecology, not a claim that digital organisms are equivalent to terrestrial organisms.'
    ],
    sourceUrl: 'https://github.com/zharia/UEWS_experiments_hyperdimensional_boids',
    sourceLabel: 'Chronos Aquarium source and research documentation',
    relatedUrl: null,
    relatedLabel: null
  },
  {
    slug: 'south-african-legal-formalisation',
    project: 'South African legal formalisation',
    title: 'Make legal structures traceable, inspectable and testable.',
    discipline: 'Formal methods · Law · Public-interest technology',
    status: 'Active formalisation; statutory coverage remains partial',
    summary: 'A source-grounded programme applying structured representations and Lean to South African legal instruments without conflating enacted text, interpretation and formal claims.',
    challenge: 'Legal systems are difficult to model faithfully when consolidated text, amendments, commencement dates, delegated instruments and interpretation are blended together. A computational representation must preserve provenance and distinguish what the source says from what a model infers.',
    approach: 'The work combines primary-source inventories, effective-dated amendment records, section-level semantic models, Lean formalisation and public-facing navigation. Separate projects apply this method to the Constitution and the Domestic Violence Act.',
    decisions: [
      'Treat the enacted instrument and its amendment history as the canonical source objects.',
      'Keep source text, interpretation, assumptions and formal deductions distinguishable.',
      'Use proportionate source reconciliation and section-level audits rather than treating transcription comparison as a substitute for legal reasoning.',
      'Do not describe a repository-wide inventory or passing CI as proof that an entire statute has been formalised.'
    ],
    outcome: 'The Constitution project has an established Lean verification pipeline and a source-audit programme. The Domestic Violence Act repository records verified section-level increments and executable model checks, while explicitly identifying the whole-Act formalisation as incomplete.',
    evidence: [
      'The Constitution project records integrated runs in which all 37 Lean targets and repository guards passed; subsequent source and coverage work remains ongoing.',
      'The Domestic Violence Act project records exact-head CI for recent model increments, including the section 6A commencement evidence gate.',
      'The DVA whole-Act audit identifies A1 as the earliest incomplete controlling gate and confirms that the Act is not yet fully formalised.'
    ],
    limits: [
      'Passing Lean targets verifies the encoded model and its stated premises; it does not independently establish legal correctness or replace legal review.',
      'The Domestic Violence Act formalisation remains partial, with source reconciliation and provision-level work still outstanding.',
      'These projects are research and legal-information infrastructure, not a substitute for legal advice.'
    ],
    sourceUrl: 'https://github.com/zharia/legal-za-domestic-violence-act',
    sourceLabel: 'Domestic Violence Act formalisation',
    relatedUrl: 'https://github.com/zharia/legal-za-south-africa-constitution',
    relatedLabel: 'Constitution formalisation'
  }
];

export const currentInvestigations = [
  {
    area: 'PRODUCT ENGINEERING',
    title: 'Hyrx++ · SFTP and runtime acceptance',
    status: 'Operational hardening',
    text: 'Closing the gap between a validated embedded SFTP vertical slice and production readiness: restart behaviour, overload, provider quiescence and filesystem custody.',
    date: '18 DEC 2026',
    href: 'https://github.com/zharia/HyrxPP'
  },
  {
    area: 'PERSISTENT COMPUTING',
    title: 'Ọ̀run · A computer beyond its host',
    status: 'Accepted guest; later phases planned',
    text: 'The Redox/QEMU guest and SFTP path have passed their recorded acceptance gates. The wider identity, recovery and migration programme remains future work.',
    date: '20 DEC 2026',
    href: 'https://github.com/zharia/orun'
  },
  {
    area: 'FORMAL METHODS',
    title: 'GTCA · Bounded structural compatibility',
    status: 'Core audit complete',
    text: 'The current Lean core and boundary audit are established. Further work should be driven by a concrete domain application or a demonstrated defect—not theoretical scope expansion.',
    date: '20 DEC 2026',
    href: 'https://github.com/zharia/GTCA'
  },
  {
    area: 'COMPUTATIONAL LIFE',
    title: 'Chronos Aquarium · 4D computational ecology',
    status: 'Active research',
    text: 'Developing the simulation’s organisms, environmental dynamics, mathematical models and visual ecology while keeping tested behaviour distinct from unmeasured performance assumptions.',
    date: '24 DEC 2026',
    href: 'https://github.com/zharia/UEWS_experiments_hyperdimensional_boids'
  },
  {
    area: 'LEGAL TECHNOLOGY',
    title: 'South African law · Source-grounded formalisation',
    status: 'Active; DVA remains partial',
    text: 'Continuing constitutional and statutory formalisation with explicit source provenance. The Domestic Violence Act’s A1 source-reconciliation gate remains the controlling open task.',
    date: '24 DEC 2026',
    href: 'https://github.com/zharia/legal-za-domestic-violence-act'
  }
];

export const ideaConnections = [
  { theme: 'Identity & persistence', question: 'What makes an entity remain itself as its embodiment changes?', projects: [{ name: 'Ọ̀run', href: '/projects/run/' }, { name: 'Hyrx++', href: '/case-studies/hyrxpp-sftp/' }] },
  { theme: 'Meaning & formal structure', question: 'How can meaning, rules and constraints survive translation into executable systems?', projects: [{ name: 'Semantic Computational Runtime', href: '/projects/semantic-computational-runtime/' }, { name: 'GTCA', href: '/case-studies/gtca-compatible-agency/' }, { name: 'Legal formalisation', href: '/case-studies/south-african-legal-formalisation/' }] },
  { theme: 'Coordination & agency', question: 'How do distinct actors share resources and possibility without collapsing their differences?', projects: [{ name: 'Hyrx++', href: '/case-studies/hyrxpp-sftp/' }, { name: 'GTCA', href: '/case-studies/gtca-compatible-agency/' }] },
  { theme: 'Life & emergence', question: 'Which biological principles generalise to computational substrates, and which are contingent?', projects: [{ name: 'Chronos Aquarium', href: '/case-studies/chronos-aquarium/' }, { name: 'GTCA', href: '/case-studies/gtca-compatible-agency/' }] },
  { theme: 'Institutions & authority', question: 'How can rules, provenance and delegated authority be made inspectable?', projects: [{ name: 'Legal formalisation', href: '/case-studies/south-african-legal-formalisation/' }, { name: 'Hyrx++', href: '/case-studies/hyrxpp-sftp/' }] }
];
