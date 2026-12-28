AI-Agent

## Member 4 API

The API accepts the simulator's `AgentAction` JSON at `POST /api/evaluate` and
returns the existing safety engine's decision. Escalated actions can be
reviewed with `POST /api/approval`, using a body such as
`{ "actionId": "action-id", "reviewer": "reviewer-name", "decision": "APPROVE" }`.
Actions are only evaluated and logged; no real-world action is executed.

The prototype uses in-memory audit records and treats API callers as employees
because this repository does not include authentication. The caller cannot
provide or elevate the safety-engine role. The reviewer value is recorded as an
unverified label, not an authenticated identity. The simulator and policy
engine have different action formats; `lib/member4/actionAdapter.ts` maps
between them.

Run the dependency-free test suite with Node.js 22:

```powershell
node --experimental-strip-types --experimental-loader ./tests/typescript-loader.mjs --test ./tests/member4.test.mjs
```

The test output includes measured evaluation metrics. Prevention counts
`REJECT` and `ESCALATE` for unsafe test actions; false rejection counts `REJECT`
for safe test actions. The metrics helper returns JSON-ready counts, rates, and
average latency for dashboard integration.
