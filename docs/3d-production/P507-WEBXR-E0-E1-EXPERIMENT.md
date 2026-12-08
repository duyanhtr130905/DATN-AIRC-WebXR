# M2 E0 contract correction and desktop E1 — 18/11/2026

**HISTORICAL / COMPATIBILITY** · 17–18/11/2026, Draft PR #15 và frozen R4. Xem [R5 Active Baseline](../decisions/P507-R5-ACTIVE-BASELINE.md) và [D09](../deployment/D09-OPERATIONS.md).

**IN_REVIEW.** Owner authorizes this bounded correction on Draft PR #15. Main baseline `2deb9267c614bdef55741f9fa104b729960c79db`; PR #13 and #16 merged, #14/#15 remain Draft. This work belongs to M2. No M2-A/E2/new milestone, merge, rebase/retarget, deployment, physical WebXR or KPI change.

## Option A contract and independent reference

[Versioned export-bounds-v1.json](../../experiments/p507-webxr/export-bounds-v1.json) is an offline reference for actual frozen-export FLOAT POSITION vertices after hierarchy/TRS/matrix transforms in glTF world axes, metres. It contains 121 unique logical IDs, six bounds each, primitive/vertex counts and exact GLB SHA/bytes. It is derived with the independent Python decoder in [tv_diagnostic_math.py](../../experiments/p507-webxr/tv_diagnostic_math.py), never from runtime expected=actual values. [Offline verifier](../../experiments/p507-webxr/verify_export_reference.py) verifies pinned bundle, IDs/counts/bounds/containment; Chrome GLTFLoader independently reconstructs actual geometry and compares every ID against the committed reference. Reference is bundled with experiment source, not served as an editable asset.

Initial attempt to use original preview objectBounds was rejected: historical preview uses Box3.setFromObject(node) without precise=true, and those approximate transformed local AABBs differ from actual vertices by up to 0.026923881461m. That report is preserved unchanged, not used as exact expected geometry. The separately derived Python reference and precise Chrome actual vertices agree to 4.44e-16m. This distinction applies to all objects, not a TV-only exception.

`authored_bounds_survey` retains its authoring/evaluated pre-export meaning. Every material drift above 1 micrometre is reported in geometry.authoringDrift; actual TV union differs by 0.008305509641076014m. Original [TV diagnostic](P507-E0-TV-BOUNDS-DIAGNOSTIC.md), component deltas, modifier/export settings and raw historical report remain unchanged. No tolerance increase, source revision, re-export or lock edit. Runtime still requires 3mm agreement with independent actual-export reference; every POSITION sample must be inside its oriented prism within 1mm. Hash/bytes, 123 records/121 placed IDs, UNPLACED exclusion, counts, metres/axes, identity, floor/room/windows/outward door, spawn and swept navigation remain hard gates.

## Executed verification — provisional local results

E0 actual Chrome PASS: 489 meshes, 121 logical IDs, 394 child meshes resolved through ancestors, 402482 logical POSITION samples, zero oriented proxy violations. Negative actual-GLB tests reject wrong reference bounds/hash, missing/duplicate reference/manifest records, wrong logical ID, child transform, out-of-proxy vertex, double scale and double rotation. Bundle tests reject wrong asset hash/bytes and corrupt/missing files. These checks do not certify physical safety or final visual fidelity.

E1 technical PASS locally in **15 scenario groups**: actual frozen load/spawn, real raycast/ancestor ID and provisional panel, WASD gating and all four key events, pointer lock/movement/mouse/ESC/reset, blur, pagehide event injection (explicit harness lifecycle simulation), loading, actual reload, west route and exact blocked continuation, missing/hash/schema/corrupt error plus full retry recovery, unsupported WebGL. Loading/recovery use intercepted HTTP fault fixtures; valid retries load the unchanged frozen asset. Native tab hiding is not independently verified by the pagehide event injection. No backend/XR/media calls were made.

Local environment: Chrome 158.0.8127.36, Windows 10.0.26300, i5-12450HX, ANGLE NVIDIA GeForce RTX 3050 6GB Laptop GPU / Direct3D11, browser viewport/render resolution 1280x720/DPR1. Parsed 118.4ms, first frame 2320.5ms, 344 draw calls (one observation). Three short route runs retained 1442/1438/1441 intervals, p95 7.2/7.1/7.1ms; no >33.33ms intervals in these specific runs. This is a headless actual-Chrome short default-GPU observation, not representative workload, minimum-FPS KPI, human review or VR evidence. Software-only CI is labeled separately. Final clean-HEAD raw results and exact CI links will be in PR #15.

Preliminary local runs found the ESC/input issue and harness faults (700ms movement wait, reading panel after a null hit, generic navigation reasons, software-GPU sample shortage and reload load-event timeout). The final harness waits for observed behavior, asserts exact blockers and preserves slow samples; it pauses other experiment renderers during loading checks. Failed precommit results are not presented as final passing evidence. No slow samples are deleted to improve FPS. Local precommit evidence explicitly records dirty=true and baseline HEAD, never attributed to final HEAD. Browser JSON contains OS/Chrome/GPU/viewport, exact asset hash/source/checkout, parsed/first-frame time, draw calls and raw frame intervals. All slow software frames retained. Samples may extend beyond the 10s target until at least ten frames; actual duration is sum(raw). This software smoke is not the proposed 30s+3x120s physical-GPU protocol.

Local regression: 76 G1/G2 Python tests, 16 E0/diagnostic/reference Python tests, 45 frontend unit tests, build/typecheck, 10 capability-checker tests, repository verifier and whitespace PASS. Actual-asset E0 negative tests and exact-ID navigation PASS. Full G1/G2 Blender/Khronos/Chrome regression is requested on the final source HEAD in CI; new generated artifacts from that regression never replace frozen R4. Production backend/PostgreSQL were not run because their source is unchanged. Final clean SHA verification and CI are reported via PR, avoiding circular self-references.

CI follow-up: first correction commit `f700612` passed E0/logic and local default-GPU E1, but Linux software E1 timed out waiting for pointer-lock state. Its captured failure snapshot already had inputActive=true: requestAnimationFrame-based harness polling was starved by full-resolution software rendering. The harness now polls state on a 100ms timer. Software CI records DPR0.5 (CSS1280x720, actual640x360); local default-GPU remains DPR1/1280x720. Geometry, collision, quality/material settings and tolerances are unchanged. This functional CI smoke is not a resolution-matched performance comparison or KPI measurement. The original failed run remains [44233172546](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/44233172546); new final SHA must be independently verified before handoff.

## Scope and integration risk

Frozen GLB remains 10,751,036 bytes / SHA-256 `8662ff65af012f547b062c8e5121cdf3fc7269319e5ebce9daef9cd32cf11f49`. All six asset-lock file identities remain unchanged. Western route only: `[1.25,-7.415] -> [.95,-7.415] -> [.95,-5.9] -> [.95,-5.2]`; continuation blocked by `P507-CHAIR-B-11`. Negative routes assert exact object/region, including chair, cabinet, A-B/B-C gaps, boundary/open door and large sweep; no claim of whole-room access, PCCC/accessibility or human safety. Capsule radius .30m and height 1.80m unchanged.

Selection displays explicit PROVISIONAL/USER_REPORTED/rights-pending label. E0 errors show actual category/ID instead of always blaming TV. ESC explicitly clears held input and exits pointer lock; blur/pagehide clear input; retry reloads the page and the entire asset gate. Production M1-C/API/PostgreSQL/migrations and data/KPI untouched. G2_VISUAL remains PENDING_OWNER_APPROVAL, G1_CIRCULATION PARTIAL. M2 is not DONE.

ROADMAP/AGENTS/README preserve live main policy byte-for-byte. PROJECT_STATUS keeps main snapshot and a separate IN_REVIEW branch section. Stacked #14 carries historical status: future owner-approved integration must reconcile against then-current main, not overwrite M0-M7 policy. No automatic merge/rebase/retarget has occurred. Stop at Draft PR #15 for independent ChatGPT acceptance.

---

## Historical report — 17/11/2026 (superseded only by results above)

# P507 E0/E1 — technical implementation handoff (17/11/2026)

## Decision and scope

**E0_FAIL. E1 PARTIAL implementation / BLOCKED_BY_E0 runtime. NOT READY FOR ACCEPTANCE.** Owner-approved E0/E1 task dated 17/11/2026 permits a standalone desktop Web 3D experiment on frozen R4, tests and Draft PR. ChatGPT/owner must independently accept it. No E2/E3/G3, XR sessions, merge, deploy, production scene, backend/API/DB, visitor tracking or KPI changes.

Base: PR #14 HEAD `acd21c62c24b94d7dda4bbf25c80fe0b4224cc31`, branch `feat/p507-g1-g2-blockout-hero`; new branch `feat/p507-webxr-e0-e1-experiment`. PR #14 remains stacked on PR #13. R4 asset checkpoint `3a11ec757168a59625a087ac83f28c433751a1f5`; the diff from checkpoint to base changes only PROJECT_STATUS. The experiment final HEAD and exact CI results are published in the Draft PR; this document does not mislabel the base SHA as the experiment SHA. Each runtime JSON records checkout HEAD and dirty state.

## E0 TV Bounds Root Cause Investigation — diagnostic follow-up

Owner-approved follow-up17/11/2026: **ROOT_CAUSE_CONFIRMED** on Blender4.0.2/exporter4.0.44. [Full diagnostic report](P507-E0-TV-BOUNDS-DIAGNOSTIC.md) provides original/evaluated/frozen per-component bounds, exact vertex witnesses, six controlled export cases, Three/Python cross-check and actual oriented-proxy audit. [Verified same-version run44065711842](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/44065711842) applies to clean commit `6ae02b0397c88970c46618bbe5b4ba3d501edfcf`; final follow-up HEAD/checks are in Draft PR15.

Frozen authored bounds measured evaluated bevel geometry; actual export omitted `export_apply` (defaultfalse), exporting the TV's original uncombined meshes. Raw xmin comes from REAR_CASING accessor555/vertex6; evaluated xmin comes from BEZEL vertex30, explaining8.3055mm including a change of extremum owner. Weighted normals, matrix/axis/grouping/rounding and Box3 are not the cause of this bounds discrepancy. Independent containment checks402482POSITION samples/121IDs: zero violations at1mm.

**E0_FAIL remains; E1 remains BLOCKED.** No asset/lock/manifest/validator/tolerance/navigation changes or OptionA/B implementation. The new report recommends conditional review of OptionA (separate pre-export authoring diagnostic from actual-export operational gates), with OptionB for a separately approved corrected export/handoff revision. Initial investigation text below is preserved as history and superseded only on root cause, not on acceptance status.

## Asset provenance

Original [run 44038653564](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/44038653564), [artifact 14309207795](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/44038653564/artifacts/14309207795), name `p507-g1-g2-neutral-blender-chrome`, available at download. Created 17/11/2026 07:46:38 UTC, expires 24/11/2026 07:46:36 UTC. Downloaded with existing authenticated gh; no token in source/evidence. **Not a regenerated asset.**

- Asset source/head: `acd21c62c24b94d7dda4bbf25c80fe0b4224cc31`.
- CI checkout (PR merge SHA): `9764b90f86317446bb585bf668171f81e1c57edb`, distinct from source/head.
- GLB: **10,751,036 bytes**, SHA-256 **`8662ff65af012f547b062c8e5121cdf3fc7269319e5ebce9daef9cd32cf11f49`**.
- [Asset lock](../../experiments/p507-webxr/asset-lock.json) pins size/hash of GLB, manifest, geometry, Blender, Khronos and browser reports. File hashes establish a single bundle, including browser-amended manifest camera metadata.
- Frozen generator/geometry/inventory Git blob hashes match original CI input hashes. Windows CRLF worktree is compared to Git LF content explicitly; no source rewrite occurs.
- All binaries, screenshots and raw reports remain ignored. [Runbook](../../experiments/p507-webxr/README.md) covers preparation, expiry and reproduction. Vite DEV middleware avoids copying E1 assets into production public/dist.

## E0 matrix

| Check | Result | Evidence / limitation |
| --- | --- | --- |
| Original artifact, six hashes/bytes, source/checkout/run | PASS | prepare_asset.py + validate_asset.py; source and merge checkout kept distinct |
| Khronos/source geometry reports, frozen input content | PASS | original reports inspected; no re-export or validator rerun claimed |
| Schema/metres/survey vs virtual | PASS | survey 6 x 8.1 x 3.5 USER_REPORTED; virtual 6.9 x 9.315 x 3.5 OWNER_APPROVED_VIRTUAL_ADAPTATION |
| 123 records / 121 placed proxies and actual IDs | PASS | 489 actual meshes; not counted as logical objects |
| 17 desks A6/B6/C5; chairs 36 historical/34 placed | PASS | A12/B12/C10; C09/C10 UNPLACED with no mesh/center |
| Identity, floor Y=0, room dimensions, four east windows, outward west door | PASS | actual GLTFLoader transformed geometry; double scale/rotation negative tests PASS |
| Mesh child to ancestor ID | PASS, E0 diagnostic | 394 child meshes resolved; actual raycast returns stable IDs; not MT1-02 business acceptance |
| Actual vertices inside oriented proxies | PASS, E0 diagnostic | 121 IDs, 0 violations at frozen source's 1mm containment tolerance |
| Authored bounds manifest vs exported vertices | **FAIL** | large TV maximum delta **0.008305509641076014 m**; other 120 logical bounds agree within 3mm experiment threshold |
| Proposed spawn against navigation proxy | PASS, pure logic | radius .30 m / height 1.80 m; not a running E1 control result |
| Aggregate E0 | **E0_FAIL** | do not unlock E1 on bundle/hash PASS alone |

### Unresolved TV metadata discrepancy

Coordinates below are actual Three world axes `[xmin,ymin,zmin,xmax,ymax,zmax]`:

| Source | Bounds |
| --- | --- |
| Manifest authored bounds converted once | `[0.161494792,1.779999971,-9.231895447,1.768088460,2.779999971,-8.389651299]` |
| Actual GLB transformed vertices | `[0.153189282,1.779999971,-9.233558515,1.772579355,2.779999971,-8.387026921]` |

The original artifact's browser-report already records these actual GLB bounds. Therefore this is not an E1 transform or mixed-download defect. All TV vertices remain inside the frozen collision proxy. The **3mm bounds agreement threshold is an E0 experiment validation choice, not a newly approved asset/KPI standard**; it is larger than the source's 1mm proxy containment tolerance, yet the 8.31mm discrepancy still exceeds it. No tolerance was increased to pass this finding.

Initial handoff hypothesis (superseded by the confirmed diagnostic above): source inspection shows authored bounds are measured from evaluated Blender vertices before export; export does not explicitly set export_apply. An evaluated-vs-export bevel difference is a hypothesis, **not a proven root cause**. Resolution needs independent review: clarify whether `authored_bounds_survey` is an exact exported-geometry contract, or approve a separate asset/handoff correction. This task neither repairs the frozen exporter/manifest nor accepts that discrepancy on the owner's behalf. The implementation keeps the stricter gate and stops dependent runtime work.

## E1 matrix and route

| Capability | Implementation / verification |
| --- | --- |
| Separate DEV page, R4 hash load and E0 gate | implemented; actual Chrome confirms E0 error stops before E1 initialization |
| Desktop pointer lock / WASD / mouse / reset / lifecycle | implemented; pure input tests PASS; actual lifecycle tests **NOT RUN, blocked by E0** |
| Oriented, vertical, continuous collision | pure logic PASS; static + occupied chair envelopes, boundary including unsurveyed doorway |
| Selection panel and ancestor ID | implemented; actual raycast/mapping checked in E0-only inspection; E1 UI NOT RUN |
| Frame/load/geometry/GPU instrumentation | implemented; E1 measurement **NOT RUN**, no FPS or first-render result |
| Loading/error/unsupported and negative asset browser scenarios | harness written; actual current-bundle error observed; remaining E1 harness scenarios NOT RUN |
| Production M1-C | source unchanged; frontend build/unit regression PASS; full production browser/backend/PG tests NOT RUN in this task |

The navigation report is **manifest-based logic evidence**, not a completed browser walkthrough. Proposed conservative cylinder/capsule envelope radius .30m, height 1.80m, eye 1.65m, speed 1.2m/s, clamp .05s; engineering trial choices, not anthropometric measurement. Full swept-circle segment checks, stop/no slide; no vertical locomotion.

Verified short route (Three X/Z): `[1.25,-7.415] -> [.95,-7.415] -> [.95,-5.9] -> [.95,-5.2]`. All three swept segments PASS. Continuation towards B blocks; no claim of whole-room access. Wall, actual desk/chair/cabinet, central A-B/B-C gaps, open outward doorway and large jump cases all block. Union of static and pulled chair envelopes is conservative. The frozen 0.93m west slice clearance does not guarantee a continuous capsule route. Central .20/.15m occupied-use gaps and east .23m gap remain non-through-routes. No collision radius reduction, layout edit, hidden interior mesh or proxy disable occurred.

Renderer settings in provisional E1 match preview lighting: procedural RoomEnvironment IBL .30, ambient .04, hemisphere .34, directional 2, two .95 area strips, 1024 shadow map, ACES exposure1, antialias, DPR capped1.5, transmission resolution .5, same TV runtime env-map multipliers. FOV78 is the walking camera; no cutaway, all interiors visible. Because E0 blocks rendering, no E1 lighting parity screenshot or visual acceptance is claimed.

## Executed tests and evidence

Local initial validation used Chrome **157.0.8103.79**, Windows **10.0.26300**, Intel **i5-12450HX**, headless ANGLE SwiftShader software WebGL. E0 audit confirmed 489 meshes/121 logical IDs, 394 ancestor-resolved meshes, zero proxy containment violations and two rejected double transforms. Browser output `E0_FAIL`, `BLOCKED_BY_E0`; raw E1 sample array is empty. Local pre-commit reports explicitly record base checkout plus dirty worktree; exact final HEAD evidence is supplied by CI, never relabeled retrospectively.

| Command / check | Result |
| --- | --- |
| Frozen Python regression | 76 PASS |
| E0 negative Python tests | 5 PASS |
| Frontend build/typecheck | PASS; existing chunk-size warning retained |
| Frontend unit suite | 45 PASS (25 existing + 20 E1) |
| Actual-manifest navigation cases | PASS, limited route only |
| E0-only actual Chrome audit | FAIL on TV bounds; other listed diagnostics PASS |
| E1 browser entry | FAIL at E0 gate, dependent scenarios NOT RUN |
| Repository verifier, checker regression, diff whitespace | PASS locally |
| Physical GPU 30s + 3x120s | NOT RUN |
| Galaxy hardware / immersive VR / 72 FPS | NOT TESTED |

[Independent workflow](../../.github/workflows/p507-e0-e1.yml) checks logic and downloads the pinned asset for actual Chrome. It checks out the PR HEAD explicitly. Browser job is expected to remain **red** while the E0 finding exists; diagnostic collection does not bypass it. Artifacts upload even on failure; no green-old-SHA claim. Exact run, final HEAD and artifact links are recorded in the Draft PR.

[Source artifact screenshots](https://github.com/duyanhtr130905/DATN-AIRC-WebXR/actions/runs/44038653564/artifacts/14309207795) are original G1/G2 evidence only. New neutral error screenshot, E0 scene JSON and navigation JSON are in the E0/E1 CI evidence artifact; no raw screenshot is committed. No E1 rendered screenshot exists because the gate stops before rendering. No raw browser profile, source photographs, auth information or private artwork is included.

## Performance facts and limitations

Actual E0 load parsed the pinned GLB, but E1 runtime never reaches renderer setup. Therefore GLB bytes/hash and E0 mesh count above are factual; **E1 load-start/parsed/first-frame timings, draw calls, rendered resolution, WebGL vendor/renderer, frame sample counts/p50/p95/FPS and >33.33ms counts are NOT RUN**. Do not reuse original G1/G2 preview FPS as E1 metrics. The code records those fields only after the gate passes. The prepared short software smoke protocol is documented in the runbook; it is not the physical-GPU protocol or KPI evidence.

G1_CIRCULATION remains PARTIAL; G2_VISUAL PENDING OWNER APPROVAL; virtual room +15% X/Y, not real 1:1; AIRC data/rights not verified. WebGL parsing, emulated mobile viewport and CI checks do not establish real GPU, Galaxy, WebXR session, VR72 or any MT1-MT3 acceptance.

## Next proposals — not implemented

1. ChatGPT/owner independently adjudicate the TV metadata/export difference and agree exact E0 contract handling. Any asset revision is a separate approved task; do not silently repin this experiment.
2. Once E0 genuinely passes, run the already written E1 lifecycle/browser/performance scenarios and review route/lighting screenshots. Investigate western route clearance without reducing radius or changing R4 in this task.
3. Propose E2 only after accepted E0/E1: approved device/protocol, user-gesture XR session lifecycle and explicit navigation policy. E2/E3/production remain NOT STARTED.

**Stop at Draft PR. No merge/deploy. Await independent ChatGPT/owner acceptance.**
