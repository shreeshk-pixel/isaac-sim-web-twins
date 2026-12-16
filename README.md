# Isaac Sim Web Twins

Two 3D, interactive digital-twin simulations that run in the browser (desktop and phone). Both were first specified for NVIDIA Isaac Sim and are rebuilt here with Three.js, so they need no GPU workstation.

- **Conveyor Lookahead — Energy & Flow** (`/conveyor/`): an infeed belt, an overhead camera scan gate and three zone conveyors that move packages to an exit bin. It compares three zone-control strategies on energy, restarts and package delay.
- **Water Tank Hysteresis** (`/tank/`): a lab rig with a pump, an open acrylic tank, low and high level sensors, a tap and a Siemens LOGO!-style controller `Q1 = (/I1 + Q1)·/I2·I3`.

## Conveyor simulation

| Parameter | Value |
|---|---|
| Belt speed | 0.5 m/s |
| Infeed / zone length | 3.0 m / 3 × 1.5 m (exit at 7.5 m) |
| Package | 0.35 × 0.32 × 0.22 m, min gap 0.45 m |
| Camera gate | x = 1.5 m, latency 0.2 s, miss rate 5 % |
| Power | RUN 0.37 kW, IDLE 0.25 kW, SLEEP 0.01 kW, restart penalty 0.5 kJ |
| Wake time / margin / timeout | 1.0 s / 0.3 s / 5.0 s |
| Horizon | 1200 steps × 0.05 s = 60 s, seeded arrivals (default seed 42) |

Control modes:
- **always**: zones never sleep.
- **timeout**: an empty zone sleeps after 5 s idle and wakes when a package reaches its entry sensor (the package holds for the 1 s wake).
- **vision**: the camera detects packages at the gate and tracks them by belt position. An empty zone sleeps only if the next known arrival is further away than break-even time (E_START / (P_IDLE − P_SLEEP) ≈ 2.08 s) plus wake time and margin. It starts waking T_WAKE + MARGIN before the package arrives. Missed detections fall back to the entry sensor.

The HUD has mode, pattern, seed and speed selectors, play/pause/step/reset, per-zone state and energy, totals, a live power chart, an event log and a **Compare modes** table.

## Water tank simulation

- Mass balance `dh/dt = (Qin − Qout) / A`, Torricelli outflow `Qout = Cd·A_outlet·√(2gh)·tap` (Cd 0.6, outlet Ø 45 mm), pump 0.006 m³/s, level clamped to [0, tank height].
- Tank: 1.20 m wide × 0.60 m deep × 1.10 m tall (A = 0.72 m²). The spec does not give tank dimensions, so these are chosen values.
- Sensors at 0.25 m (I1) and 0.95 m (I2), NC stop (I3), pump contactor Q1.
- Controls: tap 0–100 % (slider, or click the valve), a latching stop (button, or click the mushroom button on the control box), time scale 1×/5×/20×/60×, start level, start pump state, sensor-fault injection.
- HUD: level, sensors, pump, flows, a level-vs-time trend with the threshold lines, and a live ladder diagram.
- **Run acceptance tests** runs T1–T6 headlessly.

## Development

```bash
npm install
npm run dev      # local dev server
npm test         # Node sanity + acceptance tests for both simulation modules
npm run build    # static build in dist/
```

The simulation logic is in pure modules with no DOM dependency (`src/conveyor/sim.js`, `src/tank/sim.js`). The 3D scenes and HUDs are in `src/*/main.js`.
