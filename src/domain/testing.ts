import type { Integration, Run, TestCheck, TestCheckResult } from "@/domain/types";

export const checkKindLabel: Record<TestCheck["kind"], string> = {
  completes: "Run completes successfully",
  "within-turns": "Finishes within a number of turns",
  "output-includes": "Result mentions a word or phrase",
  "uses-tool": "Uses a connected app",
};

export function describeCheck(check: TestCheck, integrations: Integration[]) {
  switch (check.kind) {
    case "completes":
      return "Run completes successfully";
    case "within-turns":
      return `Finishes within ${check.value ?? "?"} turns`;
    case "output-includes":
      return `Result mentions “${check.value ?? ""}”`;
    case "uses-tool": {
      const name = integrations.find((item) => item.id === check.value)?.name ?? check.value;
      return `Uses ${name ?? "an app"}`;
    }
  }
}

const statusWords: Record<Run["status"], string> = {
  completed: "completed",
  failed: "failed",
  stopped: "was stopped",
  "turn-limit": "hit the turn limit",
};

/** Proposal Module D: evaluate saved checks against a run and explain every result. */
export function evaluateChecks(
  run: Run,
  checks: TestCheck[],
  integrations: Integration[],
): TestCheckResult[] {
  return checks.map((check) => {
    const label = describeCheck(check, integrations);
    switch (check.kind) {
      case "completes": {
        const passed = run.status === "completed";
        return {
          checkId: check.id,
          label,
          passed,
          reason: passed
            ? "The run reached an Output step."
            : `The run ${statusWords[run.status]}${run.failure ? `: ${run.failure.title}.` : "."}`,
        };
      }
      case "within-turns": {
        const limit = Number(check.value ?? 0);
        const passed = run.status === "completed" && run.turnsUsed <= limit;
        return {
          checkId: check.id,
          label,
          passed,
          reason:
            run.status !== "completed"
              ? `The run didn’t finish, after ${run.turnsUsed} turns.`
              : `Used ${run.turnsUsed} of ${limit} allowed turns.`,
        };
      }
      case "output-includes": {
        const phrase = (check.value ?? "").trim().toLowerCase();
        const found = Boolean(phrase) && (run.output ?? "").toLowerCase().includes(phrase);
        return {
          checkId: check.id,
          label,
          passed: found,
          reason: found
            ? "Found in the final result."
            : run.output
              ? "The final result doesn’t mention it."
              : "There was no final result to check.",
        };
      }
      case "uses-tool": {
        const name =
          integrations.find((item) => item.id === check.value)?.name ?? check.value ?? "";
        const call = run.events.find(
          (event) => event.kind === "tool-result" && event.from.name === name,
        );
        const attempted = run.events.some(
          (event) => event.kind === "tool-call" && event.to?.name === name,
        );
        return {
          checkId: check.id,
          label,
          passed: Boolean(call),
          reason: call
            ? `${name} returned a result.`
            : attempted
              ? `${name} was called but didn’t return a result.`
              : `${name} was never called.`,
        };
      }
    }
  });
}
