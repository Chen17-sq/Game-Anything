# Renovation contracts

The agent plans a sequence of whole-part removals that meets two quotas while retaining support at each storey. The eight buildings are fixed. Difficulty tiers cover the café, then contracts 2–3, 4–6 and 7–8. A split task uses its seed to select a site and reserve existing parts that the client wants to keep. Those parts still bear loads and contribute mass, but are absent from the removal options. The same constraints apply to browser and command-line actions. Normal campaign play has no reserved parts. Train and held-out seed ranges are disjoint but reuse the same geometry, so scores do not demonstrate generalization to new buildings.

Run `node harness/cli/ga.mjs env games/wreck-it` for JSON Lines. For example, send `{"op":"reset","params":{"seed":100000,"split":"train","difficulty":1}}`. Use `remove-<id>` for a remaining wall or column, `wait` to use a planning step, and `finish` once eligible. A planning episode ends after 48 decisions, a negative static support margin or a completed submission. Rewards measure progress toward quotas and a penalty for an unsupported plan. The score is the game's structural score. The verifier requires a submitted, eligible plan.

The observation includes floor, coordinates, kind, goal membership, remaining steps, current margins and each candidate's projected margin on its floor. The policy in agents/informed.mjs ranks remaining targets using this public information. Tools and move IDs never contain a solution sequence.

## Simulation boundary

The command-line sandbox disables WebAssembly. The build extracts the game's Model.balance, scoring and mission code and initial geometry. The resulting static X-ray planner freezes the initial pose between moves. It cannot certify stability after an impact. A plan that fails in Rapier must be rejected even if the planner accepts it.

The browser bridge in game/launch.html uses the actual Model instance, swing, simulation and commission check. The browser seed modulo eight selects a contract, starting at zero. Agent snapshots replay completed structural actions at decision boundaries. They do not save camera positions, partial hits, props, survival timers or sandbox state. Browser episode checks use a fresh context to isolate high scores. Manual play uses the original controls without a move limit.

Regenerate game/launch.html and game/rules.js with `node games/wreck-it/build-rules.mjs`. The external launch.js module joins main.js with agents/browser.js. The original game/index.html and modules are preserved for independent play.
