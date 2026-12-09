(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.QuizGrader = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  /**
   * Grade student quiz responses and compute tiered performance feedback.
   * @param {Array<{ id: number, question: string, options: string[], correctIndex: number, explanation: string }>} questions
   * @param {Record<string|number, number|null|undefined>} answers Map of questionId -> selected option index (0..3)
   * @returns {object}
   */
  function gradeQuiz(questions, answers = {}) {
    if (!Array.isArray(questions) || questions.length === 0) {
      throw new Error('Cannot grade an empty quiz.');
    }

    let correctCount = 0;
    let answeredCount = 0;

    const breakdown = questions.map((q) => {
      const rawSelection = answers[q.id] !== undefined ? answers[q.id] : answers[String(q.id)];
      const selectedIndex =
        rawSelection === null || rawSelection === undefined || rawSelection === ''
          ? null
          : Number(rawSelection);
      const hasAnswered = Number.isInteger(selectedIndex) && selectedIndex >= 0 && selectedIndex < 4;
      if (hasAnswered) answeredCount += 1;

      const isCorrect = hasAnswered && selectedIndex === q.correctIndex;
      if (isCorrect) correctCount += 1;

      return {
        id: q.id,
        question: q.question,
        options: q.options,
        selectedIndex: hasAnswered ? selectedIndex : null,
        selectedAnswer: hasAnswered ? q.options[selectedIndex] : null,
        correctIndex: q.correctIndex,
        correctAnswer: q.options[q.correctIndex],
        isCorrect,
        explanation: q.explanation,
      };
    });

    const totalQuestions = questions.length;
    const percentage = Math.round((correctCount / totalQuestions) * 100);
    const feedback = buildPerformanceFeedback(percentage, correctCount, totalQuestions, breakdown);

    return {
      correctCount,
      totalQuestions,
      answeredCount,
      percentage,
      feedback,
      breakdown,
    };
  }

  /**
   * Generate performance tier, headline, summary, and study recommendations.
   * @param {number} percentage
   * @param {number} correctCount
   * @param {number} totalQuestions
   * @param {Array<object>} breakdown
   */
  function buildPerformanceFeedback(percentage, correctCount, totalQuestions, breakdown) {
    const missed = breakdown.filter((item) => !item.isCorrect);

    if (percentage >= 90) {
      return {
        tier: 'excellent',
        badge: 'Outstanding Mastery',
        headline: 'Exceptional work! You have a strong command of this material.',
        recommendation:
          missed.length === 0
            ? 'You answered every question accurately. Try increasing the difficulty to Hard or testing a deeper subtopic next.'
            : `You scored ${correctCount}/${totalQuestions}. Review the single missed explanation below to achieve 100% mastery.`,
      };
    }

    if (percentage >= 75) {
      return {
        tier: 'good',
        badge: 'Great Job',
        headline: 'Solid understanding! You grasped most of the core concepts.',
        recommendation: `You answered ${correctCount} out of ${totalQuestions} correctly. Review the ${missed.length} missed question(s) and their explanations below to close the remaining gaps.`,
      };
    }

    if (percentage >= 50) {
      return {
        tier: 'developing',
        badge: 'Good Effort',
        headline: 'You are on the right track, with room to strengthen key details.',
        recommendation: `Focus on the ${missed.length} question(s) you missed below, read each explanation carefully, and retake the quiz to reinforce retention.`,
      };
    }

    return {
      tier: 'needs-review',
      badge: 'Needs Review',
      headline: 'Keep going! Revisiting the study material will boost your score quickly.',
      recommendation:
        'Review each correct answer and explanation below carefully, summarize the key concepts in your own words, and try another quiz round.',
    };
  }

  return {
    gradeQuiz,
    buildPerformanceFeedback,
  };
});
