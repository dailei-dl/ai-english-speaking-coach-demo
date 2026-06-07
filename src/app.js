import {
  assessUtterance,
  createSessionSummary,
  getScenarioById,
  getScenarios,
  nextCoachTurn,
} from "./coachEngine.js";

const state = {
  scenario: getScenarioById("interview"),
  history: [],
  assessments: [],
  startedAt: Date.now(),
  recognizing: false,
  recognition: null,
};

const nodes = {
  scenarioList: document.querySelector("#scenarioList"),
  scenarioRole: document.querySelector("#scenarioRole"),
  scenarioTitle: document.querySelector("#scenarioTitle"),
  goalStrip: document.querySelector("#goalStrip"),
  conversation: document.querySelector("#conversation"),
  correctionMode: document.querySelector("#correctionMode"),
  voiceRate: document.querySelector("#voiceRate"),
  liveStatus: document.querySelector("#liveStatus"),
  manualInput: document.querySelector("#manualInput"),
  micButton: document.querySelector("#micButton"),
  micIcon: document.querySelector("#micIcon"),
  sendButton: document.querySelector("#sendButton"),
  voiceWave: document.querySelector("#voiceWave"),
  scoreGrid: document.querySelector("#scoreGrid"),
  feedbackList: document.querySelector("#feedbackList"),
  summaryPanel: document.querySelector("#summaryPanel"),
  finishButton: document.querySelector("#finishButton"),
  sessionTimer: document.querySelector("#sessionTimer"),
};

renderScenarios();
selectScenario("interview");
setupRecognition();
bindEvents();
setInterval(updateTimer, 1000);

function bindEvents() {
  nodes.micButton.addEventListener("click", toggleMicrophone);
  nodes.sendButton.addEventListener("click", () => submitUserText(nodes.manualInput.value));
  nodes.manualInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) submitUserText(nodes.manualInput.value);
  });
  nodes.finishButton.addEventListener("click", renderSummary);
}

function renderScenarios() {
  nodes.scenarioList.innerHTML = getScenarios()
    .map(
      (scenario) => `
        <button class="scenario-button" data-id="${scenario.id}">
          <span class="scenario-icon">${iconFor(scenario.icon)}</span>
          <span>
            <strong>${scenario.title}</strong>
            <small>${scenario.goals[0]}</small>
          </span>
        </button>
      `
    )
    .join("");

  nodes.scenarioList.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => selectScenario(button.dataset.id));
  });
}

function selectScenario(id) {
  state.scenario = getScenarioById(id);
  state.history = [{ speaker: "coach", text: state.scenario.opening }];
  state.assessments = [];
  state.startedAt = Date.now();
  nodes.scenarioTitle.textContent = state.scenario.title;
  nodes.scenarioRole.textContent = state.scenario.role;
  nodes.goalStrip.innerHTML = state.scenario.goals.map((goal) => `<span>${goal}</span>`).join("");
  nodes.scenarioList.querySelectorAll("button").forEach((button) => {
    button.classList.toggle("active", button.dataset.id === id);
  });
  renderConversation();
  renderScores();
  renderFeedback(["选择场景后，AI 会先提出问题。回答越具体，表达评分越高。"]);
  renderEmptySummary();
  speak(state.scenario.opening);
}

function setupRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    nodes.liveStatus.textContent = "当前浏览器不支持语音识别，可直接输入英文进行完整演示。";
    return;
  }

  state.recognition = new SpeechRecognition();
  state.recognition.lang = "en-US";
  state.recognition.interimResults = true;
  state.recognition.continuous = false;

  let startedAt = Date.now();
  state.recognition.onstart = () => {
    startedAt = Date.now();
    setRecording(true);
    nodes.liveStatus.textContent = "正在聆听，请自然回答...";
  };
  state.recognition.onresult = (event) => {
    const transcript = Array.from(event.results)
      .map((result) => result[0].transcript)
      .join(" ");
    nodes.manualInput.value = transcript;
    if (event.results[event.results.length - 1].isFinal) {
      const confidence = event.results[event.results.length - 1][0].confidence || 0.78;
      submitUserText(transcript, { latencyMs: Date.now() - startedAt, confidence });
    }
  };
  state.recognition.onerror = () => {
    setRecording(false);
    nodes.liveStatus.textContent = "麦克风识别失败，请检查权限，或使用文本输入继续练习。";
  };
  state.recognition.onend = () => setRecording(false);
}

function toggleMicrophone() {
  if (!state.recognition) {
    nodes.manualInput.focus();
    return;
  }

  if (state.recognizing) {
    state.recognition.stop();
  } else {
    state.recognition.start();
  }
}

function submitUserText(text, recognitionMeta = {}) {
  const trimmed = text.trim();
  if (!trimmed) return;

  const assessment = assessUtterance(trimmed, state.scenario, recognitionMeta);
  state.assessments.push(assessment);
  state.history.push({ speaker: "user", text: trimmed, assessment });
  renderScores(assessment.scores);
  renderFeedback(assessment.feedback);

  const coachTurn = nextCoachTurn(state.scenario, state.history, {
    correctionMode: nodes.correctionMode.value,
  });
  state.history.push({ speaker: "coach", text: coachTurn.text, interruptsFlow: coachTurn.interruptsFlow });
  nodes.manualInput.value = "";
  nodes.liveStatus.textContent = coachTurn.interruptsFlow
    ? "AI 已插入一次短纠错，然后继续追问。"
    : "AI 正在继续推进对话。";
  renderConversation();
  speak(coachTurn.text);
}

function renderConversation() {
  nodes.conversation.innerHTML = state.history
    .map(
      (turn) => `
        <article class="message ${turn.speaker}">
          <div class="message-avatar">${turn.speaker === "coach" ? "AI" : "You"}</div>
          <div class="message-body">
            <p>${escapeHtml(turn.text)}</p>
            ${turn.assessment ? renderMiniAssessment(turn.assessment) : ""}
          </div>
        </article>
      `
    )
    .join("");
  nodes.conversation.scrollTop = nodes.conversation.scrollHeight;
}

function renderMiniAssessment(assessment) {
  return `
    <div class="mini-assessment">
      <span>Fluency ${assessment.scores.fluency}</span>
      <span>Pronunciation ${assessment.scores.pronunciation}</span>
      <span>Grammar ${assessment.scores.grammar}</span>
      <span>Expression ${assessment.scores.expression}</span>
    </div>
  `;
}

function renderScores(scores = { fluency: 0, pronunciation: 0, grammar: 0, expression: 0 }) {
  const labels = {
    fluency: "流利度",
    pronunciation: "发音",
    grammar: "语法",
    expression: "表达",
  };
  nodes.scoreGrid.innerHTML = Object.entries(labels)
    .map(([key, label]) => {
      const value = scores[key] || 0;
      return `
        <div class="score-tile">
          <div class="score-ring" style="--score:${value}">${value}</div>
          <span>${label}</span>
        </div>
      `;
    })
    .join("");
}

function renderFeedback(items) {
  nodes.feedbackList.innerHTML = items.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
}

function renderEmptySummary() {
  nodes.summaryPanel.innerHTML = `
    <p class="muted">完成至少两轮回答后生成总结，可查看 WPM、填充词比例、目标覆盖数和下一步练习计划。</p>
  `;
}

function renderSummary() {
  const minutes = Math.max((Date.now() - state.startedAt) / 60000, 1);
  const summary = createSessionSummary(state.scenario, state.assessments, minutes);
  nodes.summaryPanel.innerHTML = `
    <div class="overall-score">
      <strong>${summary.overallScore}</strong>
      <span>Overall</span>
    </div>
    <div class="metric-row"><span>回答轮次</span><strong>${summary.turnCount}</strong></div>
    <div class="metric-row"><span>语速 WPM</span><strong>${summary.metrics.wordsPerMinute}</strong></div>
    <div class="metric-row"><span>填充词比例</span><strong>${summary.metrics.fillerRate}%</strong></div>
    <div class="metric-row"><span>目标覆盖</span><strong>${summary.metrics.coveredGoals}/${state.scenario.goals.length}</strong></div>
    <ol class="practice-plan">
      ${summary.practicePlan.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
    </ol>
  `;
}

function speak(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.rate = Number(nodes.voiceRate.value);
  utterance.pitch = 1;
  window.speechSynthesis.speak(utterance);
}

function setRecording(active) {
  state.recognizing = active;
  nodes.voiceWave.classList.toggle("active", active);
  nodes.micButton.classList.toggle("recording", active);
  nodes.micIcon.textContent = active ? "■" : "●";
}

function updateTimer() {
  const elapsed = Math.floor((Date.now() - state.startedAt) / 1000);
  const minutes = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const seconds = String(elapsed % 60).padStart(2, "0");
  nodes.sessionTimer.textContent = `${minutes}:${seconds}`;
}

function iconFor(name) {
  return {
    briefcase: "▣",
    utensils: "◐",
    users: "◎",
    plane: "✈",
  }[name];
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
