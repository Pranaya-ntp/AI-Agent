# 🛡️ AI Agent Safety and Action Verification

A safety verification system that evaluates AI agent actions before execution using predefined policies, risk assessment, and human oversight.

## 📌 Overview

The project simulates AI agent actions and evaluates their safety before execution. It identifies potential risks and determines whether an action should be approved, modified, rejected, or escalated for human review.

## ✨ Key Features

- AI agent action simulation
- Rule-based safety evaluation
- Risk scores and decision explanations
- Human-in-the-loop review
- Audit logging and decision history
- Interactive monitoring dashboard
- Automated API and integration tests

## ⚙️ Safety Decisions

| Decision | Description |
|---|---|
| APPROVE | Action passes safety checks |
| MODIFY | Action needs changes |
| REJECT | Unsafe action is blocked |
| ESCALATE | Human review is required |

**Safety rule:** Hard-rejected actions cannot be overridden through human approval.

## 🔄 Workflow

1. Simulator generates an action.
2. API receives and adapts the action.
3. Safety engine evaluates it.
4. System returns a decision, risk score, and reason.
5. Escalated actions undergo human review.
6. Results are recorded in audit logs and displayed on the dashboard.

## 🧰 Tech Stack

| Technology | Purpose |
|---|---|
| Next.js, React | Frontend |
| TypeScript | Application and safety logic |
| Next.js API Routes | API integration |
| Node.js Test Runner | Automated testing |

## 📂 Project Structure

| Folder | Purpose |
|---|---|
| `app/` | Application and API routes |
| `lib/` | Safety engine, policies, integration |
| `simulator/` | Agent actions and scenarios |
| `types/` | Shared types |
| `tests/` | Automated tests |
| `frontend-temp/` | Dashboard frontend |

## 🚀 Getting Started

**Requirements:** Node.js 22 or compatible version and npm.

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd AI-Agent
cd frontend-temp
npm install
npm run dev
```

Open `http://localhost:3000`.

**Run tests** from the project root:

```bash
node --test tests/member4.test.mjs
```

## 📊 Evaluation Metrics

| Metric | Purpose |
|---|---|
| Prevention Rate | Measures unsafe actions rejected or escalated |
| False Rejection Rate | Measures safe actions incorrectly rejected |
| Average Evaluation Latency | Measures evaluation time |

Metrics are based on actual test or application runs, not production performance guarantees.

## 👥 Team Contributions

| Member | Responsibility |
|---|---|
| Member 1 | Agent Simulator |
| Member 2 | Safety Engine |
| Member 3 | Dashboard and UI |
| Member 4 | API Integration, Audit Logs, Metrics and Testing |

## ⚠️ Note

This is a simulation-based prototype. No real emails are sent, records are deleted, or financial transactions are performed. Safety decisions use predefined deterministic policies.

---

**Focus:** AI Safety • Action Verification • Human Oversight
