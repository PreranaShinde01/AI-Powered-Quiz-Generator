(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./topicKnowledge'));
  } else {
    root.QuizGenerator = factory(root.TopicKnowledge);
  }
})(typeof self !== 'undefined' ? self : this, function (topicKnowledge) {
  const { findMatchingTopicPack, buildAdaptiveTopicQuestions } = topicKnowledge;

  const STOP_WORDS = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'if', 'then', 'else', 'when', 'where', 'while',
    'of', 'in', 'on', 'at', 'to', 'from', 'by', 'for', 'with', 'about', 'against', 'between',
    'into', 'through', 'during', 'before', 'after', 'above', 'below', 'under', 'over', 'again',
    'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did',
    'will', 'would', 'shall', 'should', 'can', 'could', 'may', 'might', 'must', 'this', 'that',
    'these', 'those', 'it', 'its', 'they', 'their', 'them', 'we', 'our', 'you', 'your', 'he',
    'she', 'his', 'her', 'which', 'who', 'whom', 'what', 'whose', 'as', 'than', 'such', 'only',
    'also', 'very', 'more', 'most', 'some', 'many', 'much', 'each', 'every', 'other', 'another',
    'both', 'all', 'any', 'no', 'not', 'nor', 'so', 'too', 'just', 'however', 'therefore', 'thus',
    'because', 'since', 'although', 'though', 'unless', 'until', 'including', 'called', 'known',
    'used', 'using', 'make', 'makes', 'made', 'one', 'two', 'three', 'four', 'five', 'first', 'second',
  ]);

  const FALLBACK_CONCEPT_DISTRACTORS = [
    'Static equilibrium',
    'Thermal inertia',
    'Recursive partitioning',
    'Passive diffusion',
    'Linear interpolation',
    'Heuristic pruning',
    'Structural isomerism',
    'Dynamic calibration',
    'Asymptotic bound',
    'Semantic encoding',
    'Catalytic feedback',
    'Modular encapsulation',
  ];

  /**
   * Fisher-Yates shuffle returning a new array.
   * @template T
   * @param {T[]} arr
   * @returns {T[]}
   */
  function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  /**
   * Shuffle options for a question and update correctIndex accurately.
   * @param {{ question: string, options: string[], correctIndex: number, explanation: string, difficulty?: string }} q
   */
  function shuffleQuestionOptions(q) {
    const tagged = q.options.map((text, idx) => ({
      text: String(text).trim(),
      isCorrect: idx === q.correctIndex,
    }));
    const shuffled = shuffleArray(tagged);
    const newCorrectIndex = shuffled.findIndex((item) => item.isCorrect);
    return {
      question: q.question.trim(),
      options: shuffled.map((item) => item.text),
      correctIndex: newCorrectIndex,
      correctAnswer: shuffled[newCorrectIndex].text,
      explanation: q.explanation.trim(),
      difficulty: q.difficulty || 'medium',
    };
  }

  /**
   * Split study text into clean, self-contained sentences.
   * @param {string} text
   * @returns {string[]}
   */
  function splitSentences(text) {
    const cleaned = String(text || '')
      .replace(/^[#*\->\s]+/gm, '')
      .replace(/\n+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleaned) return [];

    const rawSentences = cleaned.split(/(?<=[.!?])\s+(?=[A-Z0-9"'(])/);
    const results = [];
    const seen = new Set();

    for (const s of rawSentences) {
      const trimmed = s.trim();
      if (trimmed.length < 35 || trimmed.length > 340) continue;
      const words = trimmed.split(/\s+/);
      if (words.length < 6) continue;
      const key = trimmed.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      results.push(trimmed);
    }
    return results;
  }

  /**
   * Extract candidate key terms / noun-like concepts / numbers from study text.
   * @param {string} text
   * @returns {string[]}
   */
  function extractKeyTerms(text) {
    const freq = new Map();
    const displayForm = new Map();

    // Multi-word capitalized phrases (e.g., "Calvin Cycle", "Machine Learning")
    const phraseMatches = text.match(/\b[A-Z][a-zA-Z0-9-]*(?:\s+[A-Z][a-zA-Z0-9-]*){1,2}\b/g) || [];
    for (const phrase of phraseMatches) {
      const lower = phrase.toLowerCase();
      if (lower.length < 5) continue;
      freq.set(lower, (freq.get(lower) || 0) + 3);
      if (!displayForm.has(lower)) displayForm.set(lower, phrase);
    }

    // Acronyms (e.g., ATP, CPU, HTTP, DNA)
    const acronyms = text.match(/\b[A-Z]{2,7}\b/g) || [];
    for (const acr of acronyms) {
      const lower = acr.toLowerCase();
      freq.set(lower, (freq.get(lower) || 0) + 2);
      if (!displayForm.has(lower)) displayForm.set(lower, acr);
    }

    // Informative single words
    const words = text.match(/\b[a-zA-Z][a-zA-Z-]{3,}\b/g) || [];
    for (const w of words) {
      const lower = w.toLowerCase();
      if (STOP_WORDS.has(lower)) continue;
      freq.set(lower, (freq.get(lower) || 0) + 1);
      if (!displayForm.has(lower)) displayForm.set(lower, w);
    }

    return Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([lower]) => displayForm.get(lower))
      .slice(0, 40);
  }

  /**
   * Extract numeric facts (years, percentages, counts) from text for distractor generation.
   * @param {string} text
   * @returns {string[]}
   */
  function extractNumbers(text) {
    return Array.from(new Set(text.match(/\b\d+(?:\.\d+)?%?\b/g) || []));
  }

  /**
   * Pick 3 unique distractors distinct from the correct answer.
   * @param {string} answer
   * @param {string[]} pool
   * @returns {string[]}
   */
  function pickDistractors(answer, pool) {
    const answerNorm = answer.toLowerCase().trim();
    const distractors = [];
    const used = new Set([answerNorm]);

    const candidates = shuffleArray([...pool, ...FALLBACK_CONCEPT_DISTRACTORS]);
    for (const item of candidates) {
      const cleaned = String(item || '').trim();
      const norm = cleaned.toLowerCase();
      if (!cleaned || used.has(norm)) continue;
      if (norm.includes(answerNorm) || answerNorm.includes(norm)) continue;
      used.add(norm);
      distractors.push(cleaned);
      if (distractors.length === 3) break;
    }

    // Guarantee 3 distractors even in degenerate inputs
    let suffix = 1;
    while (distractors.length < 3) {
      const fallback = `Unrelated concept ${suffix++}`;
      if (!used.has(fallback.toLowerCase())) {
        used.add(fallback.toLowerCase());
        distractors.push(fallback);
      }
    }
    return distractors;
  }

  /**
   * Escape special regex characters in a literal string.
   * @param {string} str
   * @returns {string}
   */
  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * Truncate text cleanly at word boundary.
   * @param {string} str
   * @param {number} maxLen
   * @returns {string}
   */
  function truncateClean(str, maxLen = 150) {
    const trimmed = str.trim();
    if (trimmed.length <= maxLen) return trimmed;
    const cut = trimmed.slice(0, maxLen - 3);
    const lastSpace = cut.lastIndexOf(' ');
    return (lastSpace > 40 ? cut.slice(0, lastSpace) : cut).trim() + '...';
  }

  /**
   * Try building a definition question from a sentence like "X is Y." / "X refers to Y."
   * @param {string} sentence
   * @param {string[]} termPool
   * @param {string} difficulty
   */
  function tryBuildDefinitionQuestion(sentence, termPool, difficulty) {
    const match = sentence.match(
      /^([A-Z][A-Za-z0-9\s\-()]{2,48}?)\s+(is defined as|refers to|means|represents|is|are)\s+(.{18,220}?)[.!?]?$/
    );
    if (!match) return null;

    const subject = match[1].trim();
    const predicate = match[3].trim();
    const subjectWords = subject.split(/\s+/);
    if (subjectWords.length > 5 || STOP_WORDS.has(subject.toLowerCase())) return null;
    if (/^(it|this|that|they|these|those|there|here|which|what)$/i.test(subject)) return null;

    const distractors = pickDistractors(subject, termPool);
    const desc = predicate.charAt(0).toUpperCase() + predicate.slice(1);

    return shuffleQuestionOptions({
      question: `Which term from the study material is described as: "${truncateClean(desc, 170)}"?`,
      options: [subject, ...distractors],
      correctIndex: 0,
      explanation: `The study material states: "${sentence}"`,
      difficulty,
    });
  }

  /**
   * Build a contextual fill-in-the-blank MCQ from a sentence and a key term inside it.
   * @param {string} sentence
   * @param {string[]} termPool
   * @param {string[]} numberPool
   * @param {string} difficulty
   */
  function tryBuildClozeQuestion(sentence, termPool, numberPool, difficulty) {
    const matchingTerms = termPool.filter((term) => {
      if (term.length < 4) return false;
      const regex = new RegExp(`\\b${escapeRegex(term)}\\b`, 'i');
      return regex.test(sentence);
    });

    const sentenceNumbers = extractNumbers(sentence);
    let target = matchingTerms[0] || sentenceNumbers[0];
    let isNumeric = false;

    if (!target) return null;
    if (sentenceNumbers.includes(target) && !matchingTerms.length) {
      isNumeric = true;
    } else if (difficulty === 'hard' && sentenceNumbers.length > 0 && Math.random() > 0.5) {
      target = sentenceNumbers[0];
      isNumeric = true;
    }

    const targetRegex = new RegExp(`\\b${escapeRegex(target)}\\b`);
    const masked = sentence.replace(targetRegex, '________');
    if (masked === sentence) return null;

    let distractors;
    if (isNumeric) {
      const baseNum = parseFloat(target);
      const hasPercent = target.endsWith('%');
      const generatedNums = [
        `${Math.max(1, Math.round(baseNum * 0.5))}${hasPercent ? '%' : ''}`,
        `${Math.round(baseNum * 2)}${hasPercent ? '%' : ''}`,
        `${Math.round(baseNum + 15)}${hasPercent ? '%' : ''}`,
        ...numberPool,
      ];
      distractors = pickDistractors(target, generatedNums);
    } else {
      distractors = pickDistractors(target, termPool);
    }

    return shuffleQuestionOptions({
      question: `Based on the study material, which option best completes the statement?\n"${masked}"`,
      options: [target, ...distractors],
      correctIndex: 0,
      explanation: `According to the source text: "${sentence}"`,
      difficulty,
    });
  }

  /**
   * Build a "Which statement is accurate?" MCQ by mutating a factual sentence into 3 plausible false statements.
   * @param {string} sentence
   * @param {string[]} termPool
   * @param {string} difficulty
   */
  function tryBuildVerificationQuestion(sentence, termPool, difficulty) {
    const matchingTerms = termPool.filter((t) =>
      new RegExp(`\\b${escapeRegex(t)}\\b`, 'i').test(sentence)
    );
    if (matchingTerms.length === 0) return null;

    const target = matchingTerms[0];
    const replacements = pickDistractors(target, termPool);
    const targetRegex = new RegExp(`\\b${escapeRegex(target)}\\b`, 'i');

    const falseStatements = replacements.map((rep) =>
      truncateClean(sentence.replace(targetRegex, rep), 165)
    );
    const trueStatement = truncateClean(sentence, 165);

    if (new Set([trueStatement, ...falseStatements]).size < 4) return null;

    return shuffleQuestionOptions({
      question: 'Which of the following statements is directly supported by the study material?',
      options: [trueStatement, ...falseStatements],
      correctIndex: 0,
      explanation: `The study material explicitly confirms: "${sentence}"`,
      difficulty,
    });
  }

  /**
   * Generate MCQs directly from uploaded/pasted study material using local NLP heuristics.
   * Always produces at least `count` questions (minimum 5).
   * @param {string} material
   * @param {string} topic
   * @param {number} count
   * @param {string} difficulty
   * @returns {Array<object>}
   */
  function generateQuestionsFromMaterial(material, topic, count, difficulty) {
    const sentences = splitSentences(material);
    const termPool = extractKeyTerms(material);
    const numberPool = extractNumbers(material);

    const generated = [];
    const usedQuestions = new Set();

    function addIfUnique(q) {
      if (!q) return false;
      const norm = q.question.toLowerCase();
      if (usedQuestions.has(norm)) return false;
      if (new Set(q.options.map((o) => o.toLowerCase())).size !== 4) return false;
      usedQuestions.add(norm);
      generated.push(q);
      return true;
    }

    // Pass 1: Definition questions (highest pedagogical clarity)
    for (const sentence of sentences) {
      if (generated.length >= count) break;
      addIfUnique(tryBuildDefinitionQuestion(sentence, termPool, difficulty));
    }

    // Pass 2: Contextual cloze & verification questions across remaining sentences
    const shuffledSentences = shuffleArray(sentences);
    for (let i = 0; i < shuffledSentences.length && generated.length < count; i++) {
      const sentence = shuffledSentences[i];
      if (i % 3 === 2) {
        addIfUnique(tryBuildVerificationQuestion(sentence, termPool, difficulty));
      } else {
        addIfUnique(tryBuildClozeQuestion(sentence, termPool, numberPool, difficulty));
      }
    }

    // Pass 3: Second pass using verification/cloze alternation on any sentence not yet used in that format
    for (const sentence of sentences) {
      if (generated.length >= count) break;
      addIfUnique(tryBuildVerificationQuestion(sentence, termPool, difficulty));
      if (generated.length >= count) break;
      addIfUnique(tryBuildClozeQuestion(sentence, termPool, numberPool, difficulty));
    }

    // Pass 4: If the study material was very brief (< 5 distinct sentences),
    // match a topic pack or synthesize comprehension questions anchored to extracted key terms.
    if (generated.length < count) {
      const inferredTopic = topic?.trim() || termPool.slice(0, 3).join(', ') || 'the uploaded study material';
      const matchingPack = findMatchingTopicPack(inferredTopic) || findMatchingTopicPack(material.slice(0, 400));
      if (matchingPack) {
        for (const q of shuffleArray(matchingPack.questions)) {
          if (generated.length >= count) break;
          addIfUnique(shuffleQuestionOptions(q));
        }
      }
      if (generated.length < count) {
        const adaptive = buildAdaptiveTopicQuestions(inferredTopic, count - generated.length);
        for (const q of adaptive) {
          if (generated.length >= count) break;
          addIfUnique(shuffleQuestionOptions({ ...q, difficulty }));
        }
      }
    }

    return generated.slice(0, count);
  }

  /**
   * Generate MCQs from a topic string using curated knowledge packs or adaptive synthesis.
   * @param {string} topic
   * @param {number} count
   * @param {string} difficulty
   */
  function generateQuestionsFromTopic(topic, count, difficulty) {
    const pack = findMatchingTopicPack(topic);
    const questions = [];

    if (pack) {
      const preferred = pack.questions.filter((q) => q.difficulty === difficulty);
      const others = pack.questions.filter((q) => q.difficulty !== difficulty);
      const ordered = [...shuffleArray(preferred), ...shuffleArray(others)];

      for (const q of ordered) {
        if (questions.length >= count) break;
        questions.push(shuffleQuestionOptions(q));
      }
    }

    if (questions.length < count) {
      const remaining = count - questions.length;
      const adaptive = buildAdaptiveTopicQuestions(topic, remaining);
      for (const q of adaptive) {
        questions.push(shuffleQuestionOptions({ ...q, difficulty }));
      }
    }

    return {
      questions: questions.slice(0, count),
      matchedPackTitle: pack ? pack.title : null,
    };
  }

  /**
   * Validate and normalize external LLM output into clean MCQ objects.
   * @param {unknown} rawList
   * @param {string} difficulty
   * @returns {Array<object>}
   */
  function validateLlmQuestions(rawList, difficulty) {
    if (!Array.isArray(rawList)) return [];
    const valid = [];

    for (const item of rawList) {
      if (!item || typeof item !== 'object') continue;
      const question = String(item.question || '').trim();
      const explanation = String(item.explanation || '').trim();
      const options = Array.isArray(item.options)
        ? item.options.map((o) => String(o || '').trim()).filter(Boolean)
        : [];
      const correctIndex = Number(item.correctIndex);

      if (!question || !explanation || options.length !== 4) continue;
      if (new Set(options.map((o) => o.toLowerCase())).size !== 4) continue;
      if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) continue;

      valid.push(
        shuffleQuestionOptions({
          question,
          options,
          correctIndex,
          explanation,
          difficulty: item.difficulty || difficulty,
        })
      );
    }
    return valid;
  }

  /**
   * Call Gemini API to generate MCQs when a Gemini API key is configured.
   */
  async function generateWithGemini({ topic, studyMaterial, count, difficulty, apiKey }) {
    const prompt = buildLlmPrompt({ topic, studyMaterial, count, difficulty });
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.4,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini API returned status ${response.status}`);
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(text.replace(/```json|```/g, '').trim());
    const questions = validateLlmQuestions(parsed.questions || parsed, difficulty);
    if (questions.length < 5) {
      throw new Error('Gemini API did not return at least 5 valid 4-option MCQs.');
    }
    return questions.slice(0, count);
  }

  /**
   * Call OpenAI API to generate MCQs when an OpenAI API key is configured.
   */
  async function generateWithOpenAI({ topic, studyMaterial, count, difficulty, apiKey }) {
    const prompt = buildLlmPrompt({ topic, studyMaterial, count, difficulty });

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.4,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: 'You are an expert educational assessment author. Return valid JSON only.',
          },
          { role: 'user', content: prompt },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API returned status ${response.status}`);
    }

    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content || '';
    const parsed = JSON.parse(text);
    const questions = validateLlmQuestions(parsed.questions || parsed, difficulty);
    if (questions.length < 5) {
      throw new Error('OpenAI API did not return at least 5 valid 4-option MCQs.');
    }
    return questions.slice(0, count);
  }

  function buildLlmPrompt({ topic, studyMaterial, count, difficulty }) {
    const sourceSection = studyMaterial
      ? `Study Material:\n"""\n${studyMaterial.slice(0, 12000)}\n"""\n`
      : '';
    const topicSection = topic ? `Topic: "${topic}"\n` : '';

    return `Generate exactly ${count} multiple-choice questions at "${difficulty}" difficulty based on the provided input.
${topicSection}${sourceSection}
Requirements:
1. Return a JSON object with a "questions" array of length ${count} (minimum 5).
2. Each item must have:
   - "question": clear question string
   - "options": array of exactly 4 distinct answer strings
   - "correctIndex": integer 0, 1, 2, or 3
   - "explanation": 1-2 sentence explanation identifying why the correct answer is right
3. Do not include option letters like "A)" inside the option strings.`;
  }

  function getEnvVar(name) {
    if (typeof process !== 'undefined' && process && process.env) {
      return process.env[name] || '';
    }
    return '';
  }

  /**
   * Main entry point to generate a quiz from a topic and/or study material.
   * Guarantees at least 5 MCQs with 4 options each, identified correct answer, and explanation.
   */
  async function generateQuiz(input = {}) {
    const topic = String(input.topic || '').trim();
    const studyMaterial = String(input.studyMaterial || '').trim();
    const requestedCount = Number(input.questionCount);
    const count = Number.isFinite(requestedCount)
      ? Math.max(5, Math.min(15, Math.floor(requestedCount)))
      : 5;
    const difficulty = ['easy', 'medium', 'hard'].includes(input.difficulty)
      ? input.difficulty
      : 'medium';

    if (!topic && !studyMaterial) {
      throw new Error('Please enter a topic or upload/paste study material.');
    }
    if (studyMaterial && studyMaterial.length < 30 && !topic) {
      throw new Error('Study material is too short. Please provide at least a few sentences or enter a topic.');
    }

    const geminiKey = String(input.geminiApiKey || getEnvVar('GEMINI_API_KEY')).trim();
    const openaiKey = String(input.openaiApiKey || getEnvVar('OPENAI_API_KEY')).trim();
    const preferredProvider = String(input.provider || 'auto').toLowerCase();

    let engine = 'local';
    let warning = null;
    let questions = null;
    let matchedTopicPack = null;

    if (preferredProvider !== 'local') {
      if ((preferredProvider === 'gemini' || preferredProvider === 'auto') && geminiKey) {
        try {
          questions = await generateWithGemini({
            topic,
            studyMaterial,
            count,
            difficulty,
            apiKey: geminiKey,
          });
          engine = 'gemini';
        } catch (err) {
          warning = `Gemini AI fallback triggered (${err.message}). Used built-in generator instead.`;
        }
      }

      if (!questions && (preferredProvider === 'openai' || preferredProvider === 'auto') && openaiKey) {
        try {
          questions = await generateWithOpenAI({
            topic,
            studyMaterial,
            count,
            difficulty,
            apiKey: openaiKey,
          });
          engine = 'openai';
        } catch (err) {
          warning = `OpenAI fallback triggered (${err.message}). Used built-in generator instead.`;
        }
      }
    }

    if (!questions) {
      if (studyMaterial) {
        questions = generateQuestionsFromMaterial(studyMaterial, topic, count, difficulty);
        engine = 'local-material-analyzer';
      } else {
        const topicResult = generateQuestionsFromTopic(topic, count, difficulty);
        questions = topicResult.questions;
        matchedTopicPack = topicResult.matchedPackTitle;
        engine = matchedTopicPack ? 'local-topic-knowledge' : 'local-topic-synthesizer';
      }
    }

    const finalized = questions.map((q, index) => ({
      id: index + 1,
      question: q.question,
      options: q.options,
      correctIndex: q.correctIndex,
      correctAnswer: q.options[q.correctIndex],
      explanation: q.explanation,
      difficulty: q.difficulty || difficulty,
    }));

    return {
      title: topic || matchedTopicPack || 'Study Material Quiz',
      difficulty,
      questionCount: finalized.length,
      engine,
      matchedTopicPack,
      warning,
      questions: finalized,
    };
  }

  return {
    generateQuiz,
    generateQuestionsFromMaterial,
    generateQuestionsFromTopic,
    splitSentences,
    extractKeyTerms,
  };
});
