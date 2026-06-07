const scenarios = [
  {
    id: "interview",
    title: "Job Interview",
    icon: "briefcase",
    role: "You are speaking with a hiring manager for a product operations role.",
    opening:
      "Welcome. I have read your resume, and I would like to learn more about your recent experience. Could you introduce yourself briefly?",
    goals: [
      "Summarize your experience with clear time markers",
      "Explain one measurable achievement",
      "Ask a thoughtful question about the role",
    ],
    coachTurns: [
      "Could you give me a specific example of a challenge you solved?",
      "How did you measure the result of that work?",
      "What kind of team environment helps you do your best work?",
      "Do you have any questions about the role or the team?",
    ],
    keywords: ["experience", "project", "team", "result", "challenge", "role"],
  },
  {
    id: "restaurant",
    title: "Restaurant Ordering",
    icon: "utensils",
    role: "You are ordering dinner in a busy restaurant with a friendly server.",
    opening:
      "Good evening. Welcome in. Would you like a table, or are you ready to order for takeaway?",
    goals: [
      "Ask for a table or menu naturally",
      "Order food with preferences and restrictions",
      "Handle follow-up questions politely",
    ],
    coachTurns: [
      "Would you like to hear today's specials before ordering?",
      "What would you like to drink with that?",
      "Do you have any allergies or dietary preferences I should know about?",
      "Would you like dessert or the check?",
    ],
    keywords: ["table", "menu", "order", "drink", "allergy", "check"],
  },
  {
    id: "meeting",
    title: "Business Meeting",
    icon: "users",
    role: "You are joining a project sync with international teammates.",
    opening:
      "Thanks for joining the meeting. Could you give us a quick update on your progress and any blockers?",
    goals: [
      "Share progress using concise business English",
      "Clarify numbers, owners, and deadlines",
      "Disagree or ask follow-up questions respectfully",
    ],
    coachTurns: [
      "What is the biggest risk we should discuss today?",
      "Who should own the next action item?",
      "Can you clarify the timeline for the launch plan?",
      "Do you agree with that priority, or would you adjust it?",
    ],
    keywords: ["update", "deadline", "budget", "risk", "owner", "launch", "meeting"],
  },
  {
    id: "travel",
    title: "Travel Help Desk",
    icon: "plane",
    role: "You are asking airport staff for help with a delayed flight.",
    opening:
      "Hello. How can I help you with your trip today?",
    goals: [
      "Describe a travel problem clearly",
      "Ask for options and next steps",
      "Confirm times, locations, and documents",
    ],
    coachTurns: [
      "Could you tell me your flight number and destination?",
      "Would you prefer the earliest flight or a more comfortable connection?",
      "Do you need help with baggage or hotel arrangements?",
      "Can I confirm your email for the updated itinerary?",
    ],
    keywords: ["flight", "delay", "ticket", "baggage", "hotel", "gate"],
  },
];

const grammarRules = [
  { pattern: /\bi has\b/gi, original: "I has", suggestion: "I have", reason: "Use 'have' with the subject 'I'." },
  { pattern: /\bthree year\b/gi, original: "three year", suggestion: "three years", reason: "Use plural nouns after numbers greater than one." },
  { pattern: /\bi am work\b/gi, original: "I am work", suggestion: "I work", reason: "Use a finite verb after the subject." },
  { pattern: /\bcan you repeat again\b/gi, original: "repeat again", suggestion: "repeat that", reason: "'Repeat again' is redundant in this context." },
  { pattern: /\bmore better\b/gi, original: "more better", suggestion: "better", reason: "Use one comparative form." },
  { pattern: /\bi want order\b/gi, original: "I want order", suggestion: "I'd like to order", reason: "Use an infinitive and a polite restaurant phrase." },
];

const fillerPattern = /\b(um+|uh+|er+|like|you know)\b/gi;

export function getScenarios() {
  return scenarios;
}

export function getScenarioById(id) {
  return scenarios.find((scenario) => scenario.id === id) || scenarios[0];
}

export function assessUtterance(text, scenario, options = {}) {
  const cleanText = (text || "").trim();
  const words = cleanText ? cleanText.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const corrections = findCorrections(cleanText);
  const fillerCount = (cleanText.match(fillerPattern) || []).length;
  const keywordHits = scenario.keywords.filter((keyword) =>
    new RegExp(`\\b${keyword}\\b`, "i").test(cleanText)
  ).length;
  const latencyMs = Number.isFinite(options.latencyMs) ? options.latencyMs : 2500;
  const confidence = Number.isFinite(options.confidence) ? options.confidence : estimateConfidence(cleanText);

  const grammar = clamp(96 - corrections.length * 18 - sentencePenalty(cleanText), 35, 99);
  const expression = clamp(58 + keywordHits * 8 + Math.min(wordCount, 28) * 1.15 - fillerCount * 4, 35, 98);
  const fluency = clamp(92 - fillerCount * 9 - Math.max(0, latencyMs - 1800) / 85 + Math.min(wordCount, 24) * 0.5, 40, 99);
  const pronunciation = clamp(45 + confidence * 52 - shortAnswerPenalty(wordCount), 35, 99);

  return {
    text: cleanText,
    wordCount,
    corrections,
    feedback: buildFeedback({ corrections, fillerCount, keywordHits, wordCount, scenario }),
    scores: {
      fluency: Math.round(fluency),
      pronunciation: Math.round(pronunciation),
      grammar: Math.round(grammar),
      expression: Math.round(expression),
    },
    metrics: {
      latencyMs,
      confidence: Number(confidence.toFixed(2)),
      fillerCount,
      keywordHits,
    },
  };
}

export function nextCoachTurn(scenario, history, options = {}) {
  const userTurns = history.filter((turn) => turn.speaker === "user");
  const latest = userTurns[userTurns.length - 1]?.assessment;
  const correctionMode = options.correctionMode || "balanced";
  const shouldCorrect =
    correctionMode === "instant" ||
    (correctionMode === "balanced" && latest?.corrections?.length && userTurns.length % 2 === 0);

  if (shouldCorrect) {
    const correction = latest.corrections[0];
    return {
      text: `Quick note: say "${correction.suggestion}" instead of "${correction.original}". Now, ${pickCoachPrompt(scenario, userTurns.length)}`,
      interruptsFlow: true,
    };
  }

  return {
    text: pickCoachPrompt(scenario, userTurns.length),
    interruptsFlow: false,
  };
}

export function createSessionSummary(scenario, assessments, durationMinutes = 5) {
  const safeAssessments = assessments.filter(Boolean);
  const averages = averageScores(safeAssessments);
  const totalWords = safeAssessments.reduce((sum, item) => sum + item.wordCount, 0);
  const totalFillers = safeAssessments.reduce((sum, item) => sum + item.metrics.fillerCount, 0);
  const allCorrections = safeAssessments.flatMap((item) => item.corrections);
  const overallScore = Math.round(
    averages.fluency * 0.25 + averages.pronunciation * 0.25 + averages.grammar * 0.25 + averages.expression * 0.25
  );

  return {
    scenario: scenario.title,
    turnCount: safeAssessments.length,
    overallScore,
    scoreBreakdown: averages,
    strengths: pickStrengths(averages),
    corrections: allCorrections.slice(0, 5),
    practicePlan: buildPracticePlan(scenario, averages, allCorrections),
    metrics: {
      wordsPerMinute: Math.round(totalWords / Math.max(durationMinutes, 1)),
      fillerRate: totalWords ? Number(((totalFillers / totalWords) * 100).toFixed(1)) : 0,
      coveredGoals: countCoveredGoals(scenario, safeAssessments),
    },
  };
}

function findCorrections(text) {
  return grammarRules
    .filter((rule) => rule.pattern.test(text))
    .map(({ original, suggestion, reason }) => ({ original, suggestion, reason }));
}

function buildFeedback({ corrections, fillerCount, keywordHits, wordCount, scenario }) {
  const feedback = [];
  if (corrections.length) {
    feedback.push(`Grammar: try "${corrections[0].suggestion}" for a more accurate sentence.`);
  } else {
    feedback.push("Grammar: your sentence structure is clear enough for real conversation.");
  }

  if (keywordHits > 0) {
    feedback.push(`Relevance: you used ${keywordHits} useful ${scenario.title.toLowerCase()} keyword${keywordHits > 1 ? "s" : ""}.`);
  } else {
    feedback.push(`Expression: add a scenario phrase such as "${scenario.keywords[0]}" to sound more specific.`);
  }

  if (fillerCount > 1) {
    feedback.push("Fluency: pause silently instead of using repeated fillers.");
  }

  if (wordCount < 6) {
    feedback.push("Depth: expand with one reason, example, or follow-up question.");
  }

  return feedback;
}

function pickCoachPrompt(scenario, userTurnCount) {
  return scenario.coachTurns[(Math.max(userTurnCount, 1) - 1) % scenario.coachTurns.length];
}

function averageScores(assessments) {
  const fallback = { fluency: 0, pronunciation: 0, grammar: 0, expression: 0 };
  if (!assessments.length) return fallback;

  return Object.fromEntries(
    Object.keys(fallback).map((key) => [
      key,
      Math.round(assessments.reduce((sum, item) => sum + item.scores[key], 0) / assessments.length),
    ])
  );
}

function pickStrengths(scores) {
  return Object.entries(scores)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([key, value]) => `${labelForScore(key)} is your strongest area today (${value}).`);
}

function buildPracticePlan(scenario, scores, corrections) {
  const weakest = Object.entries(scores).sort((a, b) => a[1] - b[1])[0]?.[0] || "fluency";
  const plan = [
    `Repeat 5 ${scenario.title.toLowerCase()} answers with one clear reason and one example.`,
    `Practice the next ${scenario.title.toLowerCase()} prompt: "${scenario.coachTurns[0]}"`,
  ];

  if (corrections.length) {
    plan.unshift(`Fix this pattern first: "${corrections[0].original}" -> "${corrections[0].suggestion}".`);
  } else {
    plan.unshift(`Push ${labelForScore(weakest).toLowerCase()} by recording a 45-second answer without stopping.`);
  }

  return plan;
}

function countCoveredGoals(scenario, assessments) {
  const text = assessments.map((item) => item.text).join(" ").toLowerCase();
  return scenario.goals.filter((goal) =>
    goal
      .toLowerCase()
      .split(/\W+/)
      .some((token) => token.length > 5 && text.includes(token))
  ).length;
}

function estimateConfidence(text) {
  if (!text) return 0.45;
  const longWords = text.split(/\s+/).filter((word) => word.length > 7).length;
  return clamp(0.62 + longWords * 0.025, 0.45, 0.92);
}

function sentencePenalty(text) {
  if (!text) return 28;
  return /[.!?]$/.test(text) ? 0 : 4;
}

function shortAnswerPenalty(wordCount) {
  return wordCount < 5 ? 12 : 0;
}

function labelForScore(key) {
  return {
    fluency: "Fluency",
    pronunciation: "Pronunciation",
    grammar: "Grammar",
    expression: "Expression",
  }[key];
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
