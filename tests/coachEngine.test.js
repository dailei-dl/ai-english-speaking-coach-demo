import test from "node:test";
import assert from "node:assert/strict";

import {
  assessUtterance,
  createSessionSummary,
  getScenarioById,
  nextCoachTurn,
} from "../src/coachEngine.js";

test("loads scenario goals and role context", () => {
  const scenario = getScenarioById("interview");

  assert.equal(scenario.title, "Job Interview");
  assert.ok(scenario.goals.some((goal) => goal.includes("experience")));
  assert.ok(scenario.opening.length > 20);
});

test("assessUtterance scores fluency, grammar, expression, and pronunciation", () => {
  const result = assessUtterance(
    "I has three year experience and I am good at teamwork",
    getScenarioById("interview"),
    { latencyMs: 1480, confidence: 0.76 }
  );

  assert.equal(result.corrections[0].original, "I has");
  assert.equal(result.corrections[0].suggestion, "I have");
  assert.ok(result.scores.grammar < result.scores.expression);
  assert.ok(result.scores.fluency >= 70);
  assert.ok(result.feedback.length >= 2);
});

test("nextCoachTurn advances naturally and avoids correcting every turn", () => {
  const scenario = getScenarioById("restaurant");
  const history = [
    { speaker: "coach", text: scenario.opening },
    { speaker: "user", text: "I would like a table for two near the window." },
  ];

  const response = nextCoachTurn(scenario, history, { correctionMode: "balanced" });

  assert.match(response.text, /menu|drink|order|today/i);
  assert.equal(response.interruptsFlow, false);
});

test("createSessionSummary returns measurable progress and prioritized practice items", () => {
  const scenario = getScenarioById("meeting");
  const turns = [
    assessUtterance("I think we can finish the launch plan this Friday.", scenario, {
      latencyMs: 900,
      confidence: 0.88,
    }),
    assessUtterance("Can you repeat the budget number please?", scenario, {
      latencyMs: 1200,
      confidence: 0.82,
    }),
  ];

  const summary = createSessionSummary(scenario, turns, 7);

  assert.ok(summary.overallScore >= 75);
  assert.equal(summary.turnCount, 2);
  assert.ok(summary.practicePlan.some((item) => item.includes("meeting")));
  assert.ok(summary.metrics.wordsPerMinute > 0);
});
