const SAMPLE_STUDY_NOTES = `Cellular Respiration and Photosynthesis Overview

Photosynthesis is the biochemical process by which green plants, algae, and certain bacteria convert light energy into chemical energy stored in glucose.
Chlorophyll a is the primary pigment inside chloroplasts that absorbs blue-violet and red light wavelengths while reflecting green light.
The light-dependent reactions take place in the thylakoid membranes and split water molecules to release oxygen gas as a byproduct.
During the light-dependent reactions, solar energy drives the synthesis of ATP and NADPH energy carriers.
The Calvin cycle occurs in the stroma of the chloroplast and uses ATP and NADPH to fix carbon dioxide into organic sugars.
RuBisCO is the key enzyme that catalyzes carbon fixation by attaching atmospheric CO2 to ribulose-1,5-bisphosphate (RuBP).
Stomata are microscopic pores on plant leaves that regulate gas exchange by controlling carbon dioxide intake and water vapor loss.
Cellular respiration is the metabolic pathway that breaks down glucose in mitochondria to generate usable ATP for cellular work.
Glycolysis takes place in the cytoplasm and splits one six-carbon glucose molecule into two three-carbon pyruvate molecules.
In aerobic respiration, the citric acid cycle and oxidative phosphorylation produce roughly 30 to 32 ATP molecules per glucose molecule.`;

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

const ENGINE_LABELS = {
  gemini: 'Google Gemini AI',
  openai: 'OpenAI GPT',
  'local-material-analyzer': 'Study Material Analyzer',
  'local-topic-knowledge': 'Topic Knowledge Engine',
  'local-topic-synthesizer': 'Adaptive Topic Engine',
};

const state = {
  mode: 'topic',
  quiz: null,
  currentIndex: 0,
  answers: {}, // { [questionId]: optionIndex }
  instantCheck: false,
  startedAt: null,
  gradeResult: null,
  reviewFilter: 'all',
};

// DOM References
const setupView = document.getElementById('setupView');
const quizView = document.getElementById('quizView');
const resultsView = document.getElementById('resultsView');

const engineStatusPill = document.getElementById('engineStatusPill');
const quizSetupForm = document.getElementById('quizSetupForm');
const tabButtons = document.querySelectorAll('.tab-btn');
const topicGroup = document.getElementById('topicGroup');
const materialGroup = document.getElementById('materialGroup');
const topicInput = document.getElementById('topicInput');
const materialInput = document.getElementById('materialInput');
const charCountLabel = document.getElementById('charCountLabel');
const clearMaterialBtn = document.getElementById('clearMaterialBtn');
const loadSampleBtn = document.getElementById('loadSampleBtn');
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const uploadedFileBadge = document.getElementById('uploadedFileBadge');
const questionCountInput = document.getElementById('questionCountInput');
const difficultyInput = document.getElementById('difficultyInput');
const instantCheckInput = document.getElementById('instantCheckInput');
const providerSelect = document.getElementById('providerSelect');
const apiKeyInput = document.getElementById('apiKeyInput');
const setupError = document.getElementById('setupError');
const generateBtn = document.getElementById('generateBtn');

const quizTitleHeading = document.getElementById('quizTitleHeading');
const quizDifficultyBadge = document.getElementById('quizDifficultyBadge');
const quizEngineBadge = document.getElementById('quizEngineBadge');
const liveProgressText = document.getElementById('liveProgressText');
const liveScoreText = document.getElementById('liveScoreText');
const quizWarning = document.getElementById('quizWarning');
const progressFill = document.getElementById('progressFill');
const questionNavPills = document.getElementById('questionNavPills');
const questionCounter = document.getElementById('questionCounter');
const questionStatusTag = document.getElementById('questionStatusTag');
const questionPrompt = document.getElementById('questionPrompt');
const optionsList = document.getElementById('optionsList');
const instantExplanationBox = document.getElementById('instantExplanationBox');
const instantResultHeader = document.getElementById('instantResultHeader');
const instantExplanationText = document.getElementById('instantExplanationText');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const submitQuizBtn = document.getElementById('submitQuizBtn');

const scoreRing = document.getElementById('scoreRing');
const finalPercentText = document.getElementById('finalPercentText');
const finalFractionText = document.getElementById('finalFractionText');
const performanceBadge = document.getElementById('performanceBadge');
const performanceHeadline = document.getElementById('performanceHeadline');
const performanceRecommendation = document.getElementById('performanceRecommendation');
const statCorrect = document.getElementById('statCorrect');
const statIncorrect = document.getElementById('statIncorrect');
const statTime = document.getElementById('statTime');
const retakeBtn = document.getElementById('retakeBtn');
const backToDashboardBtn = document.getElementById('backToDashboardBtn');
const exportBtn = document.getElementById('exportBtn');
const exportPdfBtn = document.getElementById('exportPdfBtn');
const exportWordBtn = document.getElementById('exportWordBtn');
const exportImageBtn = document.getElementById('exportImageBtn');
const newQuizBtn = document.getElementById('newQuizBtn');
const reviewList = document.getElementById('reviewList');
const filterButtons = document.querySelectorAll('.filter-btn');

let backendAvailable = false;

function isStaticOnlyOrigin() {
  return (
    window.location.protocol === 'file:' ||
    window.location.hostname.endsWith('.github.io')
  );
}

const backendReadyPromise = (async function detectBackend() {
  if (isStaticOnlyOrigin()) {
    engineStatusPill.textContent = 'Built-in Quiz Engine Ready';
    return false;
  }
  try {
    const res = await fetch('./api/health');
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      engineStatusPill.textContent = 'Built-in Quiz Engine Ready';
      return false;
    }
    const data = await res.json();
    backendAvailable = data && data.status === 'ok';
    engineStatusPill.textContent = data.llmConfigured
      ? 'External LLM + Built-in Ready'
      : 'Built-in Quiz Engine Ready';
    return backendAvailable;
  } catch {
    engineStatusPill.textContent = 'Built-in Quiz Engine Ready';
    return false;
  }
})();

async function postJsonOrFallback(endpoint, payload, localFallback) {
  await backendReadyPromise;
  if (backendAvailable) {
    let response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch {
      backendAvailable = false;
      return localFallback();
    }

    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Request failed.');
      }
      return data;
    }
    backendAvailable = false;
  }
  return localFallback();
}

function showView(viewName) {
  setupView.classList.toggle('hidden', viewName !== 'setup');
  quizView.classList.toggle('hidden', viewName !== 'quiz');
  resultsView.classList.toggle('hidden', viewName !== 'results');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function setMode(mode) {
  state.mode = mode;
  tabButtons.forEach((btn) => {
    const isActive = btn.dataset.mode === mode;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', String(isActive));
  });
  topicGroup.classList.toggle('hidden', mode === 'material');
  materialGroup.classList.toggle('hidden', mode === 'topic');
  hideSetupError();
}

function showSetupError(message) {
  setupError.textContent = message;
  setupError.classList.remove('hidden');
}

function hideSetupError() {
  setupError.textContent = '';
  setupError.classList.add('hidden');
}

function updateCharCount() {
  const len = materialInput.value.trim().length;
  charCountLabel.textContent = `${len.toLocaleString()} characters`;
  clearMaterialBtn.classList.toggle('hidden', len === 0);
}

tabButtons.forEach((btn) => {
  btn.addEventListener('click', () => setMode(btn.dataset.mode));
});

document.querySelectorAll('.chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    topicInput.value = chip.dataset.topic;
    topicInput.focus();
    hideSetupError();
  });
});

loadSampleBtn.addEventListener('click', () => {
  materialInput.value = SAMPLE_STUDY_NOTES;
  uploadedFileBadge.textContent = 'Loaded: Sample Biology & Respiration Notes';
  uploadedFileBadge.classList.remove('hidden');
  updateCharCount();
  hideSetupError();
});

clearMaterialBtn.addEventListener('click', () => {
  materialInput.value = '';
  fileInput.value = '';
  uploadedFileBadge.classList.add('hidden');
  updateCharCount();
});

materialInput.addEventListener('input', updateCharCount);

// File upload & drag-drop handling
dropZone.addEventListener('click', () => fileInput.click());
dropZone.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    fileInput.click();
  }
});

dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => {
  dropZone.classList.remove('dragover');
});

dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('dragover');
  const file = e.dataTransfer?.files?.[0];
  if (file) handleFileUpload(file);
});

fileInput.addEventListener('change', () => {
  const file = fileInput.files?.[0];
  if (file) handleFileUpload(file);
});

async function handleFileUpload(file) {
  hideSetupError();
  uploadedFileBadge.textContent = `Uploading "${file.name}"...`;
  uploadedFileBadge.classList.remove('hidden');

  try {
    await backendReadyPromise;
    let data = null;

    if (backendAvailable) {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('./api/upload', {
        method: 'POST',
        body: formData,
      });
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || 'Failed to read uploaded file.');
        }
      } else {
        backendAvailable = false;
      }
    }

    if (!data) {
      data = await window.QuizTextExtractor.extractTextFromBrowserFile(file);
    }

    materialInput.value = data.text;
    uploadedFileBadge.textContent = `Uploaded: ${data.filename} (${data.characterCount.toLocaleString()} chars extracted)`;
    updateCharCount();
  } catch (err) {
    uploadedFileBadge.classList.add('hidden');
    showSetupError(err.message);
  }
}

// Form submission -> Generate Quiz
quizSetupForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideSetupError();

  const useTopic = state.mode === 'topic' || state.mode === 'both';
  const useMaterial = state.mode === 'material' || state.mode === 'both';

  const topic = useTopic ? topicInput.value.trim() : '';
  const studyMaterial = useMaterial ? materialInput.value.trim() : '';

  if (useTopic && !useMaterial && !topic) {
    return showSetupError('Please enter a topic or switch to "Upload / Paste Material".');
  }
  if (useMaterial && !useTopic && studyMaterial.length < 30) {
    return showSetupError('Please upload a study file or paste at least a short paragraph of study material.');
  }
  if (useTopic && useMaterial && !topic && !studyMaterial) {
    return showSetupError('Please provide a topic or study material.');
  }

  const provider = providerSelect.value;
  const apiKey = apiKeyInput.value.trim();
  const payload = {
    topic,
    studyMaterial,
    questionCount: Number(questionCountInput.value),
    difficulty: difficultyInput.value,
    provider,
  };

  if (apiKey) {
    if (provider === 'openai' || (provider === 'auto' && apiKey.startsWith('sk-'))) {
      payload.openaiApiKey = apiKey;
    } else {
      payload.geminiApiKey = apiKey;
    }
  }

  generateBtn.disabled = true;
  generateBtn.textContent = 'Generating Quiz...';

  try {
    const quiz = await postJsonOrFallback('./api/generate', payload, () =>
      window.QuizGenerator.generateQuiz(payload)
    );

    startQuizSession(quiz);
  } catch (err) {
    showSetupError(err.message);
  } finally {
    generateBtn.disabled = false;
    generateBtn.textContent = 'Generate Quiz';
  }
});

function startQuizSession(quiz) {
  state.quiz = quiz;
  state.currentIndex = 0;
  state.answers = {};
  state.instantCheck = instantCheckInput.checked;
  state.startedAt = Date.now();
  state.gradeResult = null;
  state.reviewFilter = 'all';

  quizTitleHeading.textContent = quiz.title;
  quizDifficultyBadge.textContent =
    quiz.difficulty.charAt(0).toUpperCase() + quiz.difficulty.slice(1);
  quizEngineBadge.textContent = ENGINE_LABELS[quiz.engine] || quiz.engine;

  if (quiz.warning) {
    quizWarning.textContent = quiz.warning;
    quizWarning.classList.remove('hidden');
  } else {
    quizWarning.classList.add('hidden');
  }

  showView('quiz');
  renderQuizState();
}

function renderQuizState() {
  const { quiz, currentIndex, answers, instantCheck } = state;
  const total = quiz.questions.length;
  const q = quiz.questions[currentIndex];
  const selectedIdx = answers[q.id];
  const hasAnswered = selectedIdx !== undefined;

  // Progress & Live Score
  const answeredCount = Object.keys(answers).length;
  liveProgressText.textContent = `${answeredCount} / ${total} Answered`;
  progressFill.style.width = `${Math.round((answeredCount / total) * 100)}%`;

  if (instantCheck && answeredCount > 0) {
    let correctSoFar = 0;
    for (const item of quiz.questions) {
      if (answers[item.id] === item.correctIndex) correctSoFar += 1;
    }
    liveScoreText.textContent = `Live Score: ${correctSoFar} / ${answeredCount}`;
    liveScoreText.classList.remove('hidden');
  } else {
    liveScoreText.classList.add('hidden');
  }

  // Question Navigator Pills
  questionNavPills.innerHTML = '';
  quiz.questions.forEach((item, idx) => {
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'q-pill';
    pill.textContent = String(idx + 1);
    pill.setAttribute('aria-label', `Go to question ${idx + 1}`);

    if (idx === currentIndex) pill.classList.add('current');
    if (answers[item.id] !== undefined) {
      if (instantCheck) {
        pill.classList.add(answers[item.id] === item.correctIndex ? 'correct' : 'incorrect');
      } else {
        pill.classList.add('answered');
      }
    }

    pill.addEventListener('click', () => {
      state.currentIndex = idx;
      renderQuizState();
    });
    questionNavPills.appendChild(pill);
  });

  // Question Content
  questionCounter.textContent = `Question ${currentIndex + 1} of ${total}`;
  if (!hasAnswered) {
    questionStatusTag.textContent = 'Unanswered';
  } else if (instantCheck) {
    questionStatusTag.textContent =
      selectedIdx === q.correctIndex ? 'Correct' : 'Incorrect';
  } else {
    questionStatusTag.textContent = `Selected: ${OPTION_LETTERS[selectedIdx]}`;
  }
  questionPrompt.textContent = q.question;

  // Options
  optionsList.innerHTML = '';
  q.options.forEach((optionText, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'option-btn';
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(selectedIdx === idx));

    if (instantCheck && hasAnswered) {
      if (idx === q.correctIndex) {
        btn.classList.add('correct');
      } else if (idx === selectedIdx) {
        btn.classList.add('incorrect');
      }
      btn.disabled = true;
    } else if (idx === selectedIdx) {
      btn.classList.add('selected');
    }

    const letterSpan = document.createElement('span');
    letterSpan.className = 'option-letter';
    letterSpan.textContent = OPTION_LETTERS[idx];

    const textSpan = document.createElement('span');
    textSpan.textContent = optionText;

    btn.appendChild(letterSpan);
    btn.appendChild(textSpan);

    btn.addEventListener('click', () => {
      if (instantCheck && hasAnswered) return;
      state.answers[q.id] = idx;
      renderQuizState();
    });

    optionsList.appendChild(btn);
  });

  // Instant Explanation Box
  if (instantCheck && hasAnswered) {
    const isCorrect = selectedIdx === q.correctIndex;
    instantExplanationBox.className = `explanation-box ${isCorrect ? 'correct' : 'incorrect'}`;
    instantResultHeader.textContent = isCorrect
      ? `Correct! (${OPTION_LETTERS[q.correctIndex]})`
      : `Incorrect — Correct Answer: ${OPTION_LETTERS[q.correctIndex]}) ${q.correctAnswer}`;
    instantExplanationText.textContent = q.explanation;
  } else {
    instantExplanationBox.className = 'explanation-box hidden';
  }

  // Footer navigation
  prevBtn.disabled = currentIndex === 0;
  nextBtn.classList.toggle('hidden', currentIndex === total - 1);
  submitQuizBtn.textContent =
    answeredCount === total
      ? 'Submit Quiz & View Score'
      : `Submit Quiz (${answeredCount}/${total} answered)`;
}

prevBtn.addEventListener('click', () => {
  if (state.currentIndex > 0) {
    state.currentIndex -= 1;
    renderQuizState();
  }
});

nextBtn.addEventListener('click', () => {
  if (state.quiz && state.currentIndex < state.quiz.questions.length - 1) {
    state.currentIndex += 1;
    renderQuizState();
  }
});

submitQuizBtn.addEventListener('click', async () => {
  if (!state.quiz) return;
  submitQuizBtn.disabled = true;
  submitQuizBtn.textContent = 'Calculating Score...';

  try {
    const result = await postJsonOrFallback(
      './api/grade',
      {
        questions: state.quiz.questions,
        answers: state.answers,
      },
      () => window.QuizGrader.gradeQuiz(state.quiz.questions, state.answers)
    );
    state.gradeResult = result;
    renderResultsView();
    showView('results');
  } catch (err) {
    alert(err.message);
  } finally {
    submitQuizBtn.disabled = false;
    submitQuizBtn.textContent = 'Submit Quiz & View Score';
  }
});

function formatDuration(ms) {
  const seconds = Math.max(1, Math.round(ms / 1000));
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return `${mins}m ${rem}s`;
}

function renderResultsView() {
  const res = state.gradeResult;
  if (!res) return;

  finalPercentText.textContent = `${res.percentage}%`;
  finalFractionText.textContent = `${res.correctCount} / ${res.totalQuestions}`;

  const ringColor =
    res.percentage >= 75
      ? '#059669'
      : res.percentage >= 50
      ? '#d97706'
      : '#dc2626';
  scoreRing.style.background = `conic-gradient(${ringColor} ${res.percentage}%, #e2e8f0 ${res.percentage}%)`;

  performanceBadge.textContent = res.feedback.badge;
  performanceBadge.className = `tier-badge tier-${res.feedback.tier}`;
  performanceHeadline.textContent = res.feedback.headline;
  performanceRecommendation.textContent = res.feedback.recommendation;

  statCorrect.textContent = String(res.correctCount);
  statIncorrect.textContent = String(res.totalQuestions - res.correctCount);
  state.durationText = formatDuration(Date.now() - state.startedAt);
  statTime.textContent = state.durationText;

  renderReviewList();
}

function renderReviewList() {
  const res = state.gradeResult;
  if (!res) return;

  const filtered = res.breakdown.filter((item) => {
    if (state.reviewFilter === 'correct') return item.isCorrect;
    if (state.reviewFilter === 'incorrect') return !item.isCorrect;
    return true;
  });

  reviewList.innerHTML = '';

  if (filtered.length === 0) {
    const emptyMsg = document.createElement('p');
    emptyMsg.className = 'helper-text';
    emptyMsg.textContent = 'No questions match this filter.';
    reviewList.appendChild(emptyMsg);
    return;
  }

  filtered.forEach((item) => {
    const card = document.createElement('div');
    card.className = `review-item ${item.isCorrect ? 'correct' : 'incorrect'}`;

    const head = document.createElement('div');
    head.className = 'review-item-head';
    head.innerHTML = `
      <span>Question ${item.id}</span>
      <span class="${item.isCorrect ? 'tag-correct' : 'tag-incorrect'}">
        ${item.isCorrect ? 'Correct' : item.selectedIndex === null ? 'Not Answered' : 'Incorrect'}
      </span>
    `;

    const qText = document.createElement('p');
    qText.className = 'review-question';
    qText.textContent = item.question;

    const answersDiv = document.createElement('div');
    answersDiv.className = 'review-answers';

    const yourAnswerLine = document.createElement('div');
    const selectedLabel =
      item.selectedIndex !== null
        ? `${OPTION_LETTERS[item.selectedIndex]}) ${item.selectedAnswer}`
        : 'No option selected';
    yourAnswerLine.innerHTML = `<strong>Your Answer:</strong> `;
    yourAnswerLine.appendChild(document.createTextNode(selectedLabel));

    const correctAnswerLine = document.createElement('div');
    correctAnswerLine.innerHTML = `<strong>Correct Answer:</strong> `;
    correctAnswerLine.appendChild(
      document.createTextNode(`${OPTION_LETTERS[item.correctIndex]}) ${item.correctAnswer}`)
    );

    answersDiv.appendChild(yourAnswerLine);
    answersDiv.appendChild(correctAnswerLine);

    const exp = document.createElement('p');
    exp.className = 'review-explanation';
    exp.innerHTML = `<strong>Explanation:</strong> `;
    exp.appendChild(document.createTextNode(item.explanation));

    const visualWrap = document.createElement('div');
    visualWrap.className = 'concept-visual-preview';
    if (window.VisualCanvasRenderer) {
      const rendered = window.VisualCanvasRenderer.renderConceptDiagramPng(item);
      const visualImg = document.createElement('img');
      visualImg.src = rendered.dataUrl;
      visualImg.alt = `Concept visual diagram for Question ${item.id}`;
      visualWrap.appendChild(visualImg);
    }

    card.appendChild(head);
    card.appendChild(qText);
    card.appendChild(answersDiv);
    card.appendChild(visualWrap);
    card.appendChild(exp);
    reviewList.appendChild(card);
  });
}

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    state.reviewFilter = btn.dataset.filter;
    filterButtons.forEach((b) => b.classList.toggle('active', b === btn));
    renderReviewList();
  });
});

retakeBtn.addEventListener('click', () => {
  if (!state.quiz) return;
  startQuizSession(state.quiz);
});

backToDashboardBtn.addEventListener('click', () => {
  window.location.href = './';
});

newQuizBtn.addEventListener('click', () => {
  showView('setup');
});

function getExportContext() {
  return {
    quizTitle: state.quiz.title,
    difficulty: state.quiz.difficulty,
    gradeResult: state.gradeResult,
    durationText: state.durationText || '1s',
  };
}

exportPdfBtn.addEventListener('click', () => {
  if (!state.quiz || !state.gradeResult || !window.VisualCanvasRenderer) return;
  window.VisualCanvasRenderer.exportVisualPdf(getExportContext());
});

exportWordBtn.addEventListener('click', () => {
  if (!state.quiz || !state.gradeResult || !window.VisualCanvasRenderer) return;
  window.VisualCanvasRenderer.exportVisualDocx(getExportContext());
});

exportImageBtn.addEventListener('click', () => {
  if (!state.quiz || !state.gradeResult || !window.VisualCanvasRenderer) return;
  window.VisualCanvasRenderer.exportVisualPosterPng(getExportContext());
});

exportBtn.addEventListener('click', () => {
  if (!state.quiz || !state.gradeResult) return;
  const r = state.gradeResult;
  const lines = [
    `AI-Powered Quiz Results: ${state.quiz.title}`,
    `Difficulty: ${state.quiz.difficulty}`,
    `Score: ${r.correctCount} / ${r.totalQuestions} (${r.percentage}%)`,
    `Performance: ${r.feedback.badge} - ${r.feedback.headline}`,
    `Recommendation: ${r.feedback.recommendation}`,
    '',
    '--- Question Review ---',
  ];

  r.breakdown.forEach((item) => {
    const selected =
      item.selectedIndex !== null
        ? `${OPTION_LETTERS[item.selectedIndex]}) ${item.selectedAnswer}`
        : 'Not answered';
    lines.push(
      `\nQ${item.id}: ${item.question}`,
      `Your Answer: ${selected} [${item.isCorrect ? 'CORRECT' : 'INCORRECT'}]`,
      `Correct Answer: ${OPTION_LETTERS[item.correctIndex]}) ${item.correctAnswer}`,
      `Explanation: ${item.explanation}`
    );
  });

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'quiz-results.txt';
  a.click();
  URL.revokeObjectURL(url);
});

// Keyboard shortcuts during quiz (1-4 or A-D to select option, Left/Right arrows to navigate)
document.addEventListener('keydown', (e) => {
  if (quizView.classList.contains('hidden') || !state.quiz) return;
  const key = e.key.toUpperCase();
  const keyMap = { '1': 0, '2': 1, '3': 2, '4': 3, A: 0, B: 1, C: 2, D: 3 };

  if (key in keyMap) {
    const q = state.quiz.questions[state.currentIndex];
    const hasAnswered = state.answers[q.id] !== undefined;
    if (state.instantCheck && hasAnswered) return;
    state.answers[q.id] = keyMap[key];
    renderQuizState();
  } else if (e.key === 'ArrowLeft' && state.currentIndex > 0) {
    state.currentIndex -= 1;
    renderQuizState();
  } else if (e.key === 'ArrowRight' && state.currentIndex < state.quiz.questions.length - 1) {
    state.currentIndex += 1;
    renderQuizState();
  }
});
