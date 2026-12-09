(function (root) {
  const {
    OPTION_LETTERS,
    extractConceptDiagramData,
    base64ToUint8Array,
    buildPdfFromJpegs,
    buildDocxPackage,
  } = root.VisualExportCore;

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxWidth, maxLines = 4) {
    const words = String(text || '').replace(/\s+/g, ' ').trim().split(' ');
    const lines = [];
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
        if (lines.length === maxLines) break;
      }
    }
    if (current && lines.length < maxLines) lines.push(current);
    if (lines.length === maxLines && words.length > 0) {
      const last = lines[maxLines - 1];
      if (ctx.measureText(last).width > maxWidth - 10) {
        lines[maxLines - 1] = last.slice(0, Math.max(0, last.length - 3)) + '…';
      }
    }
    return lines;
  }

  function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
    const lines = wrapLines(ctx, text, maxWidth, maxLines);
    lines.forEach((line, idx) => {
      ctx.fillText(line, x, y + idx * lineHeight);
    });
    return lines.length * lineHeight;
  }

  function drawArrow(ctx, x1, y1, x2, y2, color = '#6366f1') {
    const headLen = 9;
    const angle = Math.atan2(y2 - y1, x2 - x1);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawNodeBox(ctx, { x, y, w, h, title, body, fill, stroke, titleColor, bodyColor = '#0f172a' }) {
    ctx.save();
    drawRoundedRect(ctx, x, y, w, h, 12);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = stroke;
    ctx.stroke();

    ctx.font = 'bold 12px "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = titleColor;
    ctx.fillText(title.toUpperCase(), x + 12, y + 20);

    ctx.font = '600 14px "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = bodyColor;
    drawWrappedText(ctx, body, x + 12, y + 41, w - 24, 18, 3);
    ctx.restore();
  }

  /**
   * Draw the concept visual diagram for a single graded question inside a given rectangle.
   */
  function drawConceptDiagramOnCtx(ctx, item, x, y, width, height) {
    const data = extractConceptDiagramData(item);

    // Subtle visual container background
    ctx.save();
    drawRoundedRect(ctx, x, y, width, height, 14);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#cbd5e1';
    ctx.stroke();

    // Diagram header bar
    ctx.font = 'bold 12px "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#4f46e5';
    ctx.fillText(`VISUAL MEMORY MAP  •  ${data.diagramTitle.toUpperCase()}`, x + 16, y + 24);

    const innerX = x + 16;
    const innerY = y + 38;
    const innerW = width - 32;
    const boxH = 104;

    if (data.diagramType === 'flow') {
      const gap = 28;
      const boxW = (innerW - gap * 2) / 3;
      const b1x = innerX;
      const b2x = innerX + boxW + gap;
      const b3x = innerX + (boxW + gap) * 2;
      const midY = innerY + boxH / 2;

      drawNodeBox(ctx, {
        x: b1x,
        y: innerY,
        w: boxW,
        h: boxH,
        title: `1. ${data.nodes[0].role}`,
        body: data.nodes[0].text,
        fill: '#eef2ff',
        stroke: '#818cf8',
        titleColor: '#4338ca',
      });

      drawArrow(ctx, b1x + boxW + 4, midY, b2x - 4, midY, '#6366f1');

      drawNodeBox(ctx, {
        x: b2x,
        y: innerY,
        w: boxW,
        h: boxH,
        title: `2. ${data.nodes[1].role} ✓`,
        body: data.nodes[1].text,
        fill: '#ecfdf5',
        stroke: '#10b981',
        titleColor: '#047857',
      });

      drawArrow(ctx, b2x + boxW + 4, midY, b3x - 4, midY, '#10b981');

      drawNodeBox(ctx, {
        x: b3x,
        y: innerY,
        w: boxW,
        h: boxH,
        title: `3. ${data.nodes[2].role}`,
        body: data.nodes[2].text,
        fill: '#eff6ff',
        stroke: '#38bdf8',
        titleColor: '#0369a1',
      });
    } else if (data.diagramType === 'contrast') {
      const gap = 28;
      const boxW = (innerW - gap * 2) / 3;
      const b1x = innerX;
      const b2x = innerX + boxW + gap;
      const b3x = innerX + (boxW + gap) * 2;
      const midY = innerY + boxH / 2;

      drawNodeBox(ctx, {
        x: b1x,
        y: innerY,
        w: boxW,
        h: boxH,
        title: `✗ ${data.nodes[0].role}`,
        body: data.nodes[0].text,
        fill: '#fef2f2',
        stroke: '#f87171',
        titleColor: '#b91c1c',
      });

      drawArrow(ctx, b1x + boxW + 4, midY, b2x - 4, midY, '#059669');

      drawNodeBox(ctx, {
        x: b2x,
        y: innerY,
        w: boxW,
        h: boxH,
        title: `✓ ${data.nodes[1].role}`,
        body: data.nodes[1].text,
        fill: '#ecfdf5',
        stroke: '#10b981',
        titleColor: '#047857',
      });

      drawArrow(ctx, b2x + boxW + 4, midY, b3x - 4, midY, '#4f46e5');

      drawNodeBox(ctx, {
        x: b3x,
        y: innerY,
        w: boxW,
        h: boxH,
        title: `★ ${data.nodes[2].role}`,
        body: data.nodes[2].text,
        fill: '#fffbeb',
        stroke: '#f59e0b',
        titleColor: '#b45309',
      });
    } else {
      // Mind-map layout: Left cue -> Center hub -> Right proof
      const gap = 28;
      const sideW = (innerW - gap * 2) * 0.31;
      const centerW = innerW - sideW * 2 - gap * 2;
      const leftX = innerX;
      const centerX = innerX + sideW + gap;
      const rightX = centerX + centerW + gap;
      const midY = innerY + boxH / 2;

      drawNodeBox(ctx, {
        x: leftX,
        y: innerY + 6,
        w: sideW,
        h: boxH - 12,
        title: data.nodes[0].role,
        body: data.nodes[0].text,
        fill: '#ffffff',
        stroke: '#94a3b8',
        titleColor: '#475569',
      });

      drawArrow(ctx, leftX + sideW + 4, midY, centerX - 4, midY, '#6366f1');

      drawNodeBox(ctx, {
        x: centerX,
        y: innerY,
        w: centerW,
        h: boxH,
        title: `★ ${data.nodes[1].role}`,
        body: data.nodes[1].text,
        fill: '#ecfdf5',
        stroke: '#059669',
        titleColor: '#047857',
      });

      drawArrow(ctx, centerX + centerW + 4, midY, rightX - 4, midY, '#059669');

      drawNodeBox(ctx, {
        x: rightX,
        y: innerY + 6,
        w: sideW,
        h: boxH - 12,
        title: data.nodes[2].role,
        body: data.nodes[2].text,
        fill: '#eef2ff',
        stroke: '#818cf8',
        titleColor: '#4338ca',
      });
    }

    // Bottom distractor-avoidance strip
    if (data.distractors.length > 0) {
      const stripY = innerY + boxH + 12;
      ctx.font = 'bold 12px "Segoe UI", Roboto, sans-serif';
      ctx.fillStyle = '#64748b';
      ctx.fillText('AVOID CONFUSING WITH:', innerX, stripY + 14);

      let tagX = innerX + 165;
      data.distractors.forEach((d) => {
        const label = `✕ ${d}`;
        ctx.font = '600 12px "Segoe UI", Roboto, sans-serif';
        const tagW = Math.min(240, ctx.measureText(label).width + 20);
        if (tagX + tagW <= x + width - 16) {
          drawRoundedRect(ctx, tagX, stripY - 2, tagW, 22, 999);
          ctx.fillStyle = '#f1f5f9';
          ctx.fill();
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = '#475569';
          ctx.fillText(label, tagX + 10, stripY + 13);
          tagX += tagW + 8;
        }
      });
    }

    ctx.restore();
  }

  /**
   * Render a standalone concept diagram PNG for a single question (used inline and in .docx).
   */
  function renderConceptDiagramPng(item) {
    const width = 820;
    const height = 192;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    drawConceptDiagramOnCtx(ctx, item, 4, 4, width - 8, height - 8);

    const dataUrl = canvas.toDataURL('image/png');
    return {
      width,
      height,
      dataUrl,
      pngBytes: base64ToUint8Array(dataUrl),
    };
  }

  /**
   * Draw a complete question visual card (header + question + answers + concept diagram + explanation)
   * onto a canvas context at (x, y) and return height consumed.
   */
  function drawQuestionStudyCard(ctx, item, x, y, width) {
    const cardHeight = 365;
    const isCorrect = item.isCorrect;
    const accent = isCorrect ? '#059669' : '#dc2626';
    const badgeBg = isCorrect ? '#ecfdf5' : '#fef2f2';
    const statusLabel = isCorrect
      ? 'CORRECT'
      : item.selectedIndex === null
      ? 'NOT ANSWERED'
      : 'INCORRECT';

    ctx.save();
    drawRoundedRect(ctx, x, y, width, cardHeight, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#e2e8f0';
    ctx.stroke();

    // Left status accent stripe
    drawRoundedRect(ctx, x, y, 8, cardHeight, 6);
    ctx.fillStyle = accent;
    ctx.fill();

    // Question header + status pill
    ctx.font = 'bold 16px "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(`Question ${item.id}`, x + 24, y + 30);

    ctx.font = 'bold 12px "Segoe UI", Roboto, sans-serif';
    const pillW = ctx.measureText(statusLabel).width + 22;
    drawRoundedRect(ctx, x + width - pillW - 20, y + 13, pillW, 24, 999);
    ctx.fillStyle = badgeBg;
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillText(statusLabel, x + width - pillW - 9, y + 29);

    // Question prompt
    ctx.font = '600 15px "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#1e293b';
    const qUsed = drawWrappedText(ctx, item.question, x + 24, y + 58, width - 48, 21, 2);

    // Your Answer vs Correct Answer line
    const ansY = y + 58 + qUsed + 6;
    const selectedText =
      item.selectedIndex !== null
        ? `${OPTION_LETTERS[item.selectedIndex]}) ${item.selectedAnswer}`
        : 'No option selected';
    const correctText = `${OPTION_LETTERS[item.correctIndex]}) ${item.correctAnswer}`;

    ctx.font = '600 13px "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = isCorrect ? '#047857' : '#b91c1c';
    ctx.fillText(`Your Answer: ${selectedText.slice(0, 52)}`, x + 24, ansY);

    ctx.fillStyle = '#047857';
    ctx.fillText(`Correct Answer: ${correctText.slice(0, 52)}`, x + width / 2, ansY);

    // Embedded visual concept diagram
    const diagramY = ansY + 14;
    drawConceptDiagramOnCtx(ctx, item, x + 22, diagramY, width - 44, 184);

    // Memory explanation footer
    const expY = diagramY + 202;
    ctx.font = 'bold 13px "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#4f46e5';
    ctx.fillText('Remember:', x + 24, expY);

    ctx.font = '13px "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#334155';
    drawWrappedText(ctx, item.explanation, x + 102, expY, width - 126, 17, 2);

    ctx.restore();
    return cardHeight;
  }

  /**
   * Draw top banner with quiz title, score ring, and performance feedback.
   */
  function drawSummaryHeader(ctx, { quizTitle, difficulty, gradeResult, durationText }, x, y, width) {
    const headerH = 186;
    ctx.save();
    const grad = ctx.createLinearGradient(x, y, x + width, y + headerH);
    grad.addColorStop(0, '#312e81');
    grad.addColorStop(1, '#4f46e5');
    drawRoundedRect(ctx, x, y, width, headerH, 18);
    ctx.fillStyle = grad;
    ctx.fill();

    // Score circle on left
    const cx = x + 92;
    const cy = y + 93;
    const radius = 58;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 12;
    ctx.stroke();

    const endAngle = -Math.PI / 2 + (Math.PI * 2 * gradeResult.percentage) / 100;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, -Math.PI / 2, endAngle);
    ctx.strokeStyle = gradeResult.percentage >= 75 ? '#34d399' : gradeResult.percentage >= 50 ? '#fbbf24' : '#f87171';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = 'bold 28px "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${gradeResult.percentage}%`, cx, cy + 5);
    ctx.font = '600 14px "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#e0e7ff';
    ctx.fillText(`${gradeResult.correctCount} / ${gradeResult.totalQuestions}`, cx, cy + 27);
    ctx.textAlign = 'left';

    // Title & Feedback text on right
    const tx = x + 178;
    const tw = width - 202;
    ctx.font = 'bold 12px "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#a5f3fc';
    ctx.fillText(
      `AI-POWERED QUIZ VISUAL STUDY GUIDE  •  ${difficulty.toUpperCase()}  •  TIME: ${durationText.toUpperCase()}`,
      tx,
      y + 34
    );

    ctx.font = 'bold 24px "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#ffffff';
    drawWrappedText(ctx, quizTitle, tx, y + 66, tw, 28, 1);

    ctx.font = 'bold 15px "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#fde68a';
    ctx.fillText(`${gradeResult.feedback.badge}: ${gradeResult.feedback.headline}`, tx, y + 102);

    ctx.font = '14px "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#e0e7ff';
    drawWrappedText(ctx, gradeResult.feedback.recommendation, tx, y + 130, tw, 19, 2);

    ctx.restore();
    return headerH;
  }

  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /**
   * Export full visual poster as a single high-resolution PNG image.
   */
  function exportVisualPosterPng(context) {
    const { gradeResult } = context;
    const width = 1200;
    const pad = 36;
    const headerH = 186;
    const cardH = 365;
    const cardGap = 22;
    const totalHeight =
      pad + headerH + 28 + gradeResult.breakdown.length * (cardH + cardGap) + pad;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = totalHeight;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, width, totalHeight);

    drawSummaryHeader(ctx, context, pad, pad, width - pad * 2);

    let cursorY = pad + headerH + 28;
    for (const item of gradeResult.breakdown) {
      drawQuestionStudyCard(ctx, item, pad, cursorY, width - pad * 2);
      cursorY += cardH + cardGap;
    }

    canvas.toBlob((blob) => {
      if (blob) triggerBlobDownload(blob, 'quiz-visual-summary.png');
    }, 'image/png');
  }

  /**
   * Export multi-page visual PDF document (.pdf) with embedded concept diagrams.
   */
  function exportVisualPdf(context) {
    const { gradeResult } = context;
    const pageW = 1240;
    const pageH = 1754; // A4 @ 150 DPI
    const pad = 42;
    const contentW = pageW - pad * 2;
    const items = gradeResult.breakdown;
    const pages = [];

    // Page 1 holds summary banner + up to 3 cards; subsequent pages hold up to 4 cards
    let index = 0;
    let pageNumber = 1;

    while (index < items.length) {
      const canvas = document.createElement('canvas');
      canvas.width = pageW;
      canvas.height = pageH;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(0, 0, pageW, pageH);

      let cursorY = pad;
      let maxCardsOnPage = 4;

      if (pageNumber === 1) {
        const headerH = drawSummaryHeader(ctx, context, pad, cursorY, contentW);
        cursorY += headerH + 26;
        maxCardsOnPage = 3;
      }

      let drawn = 0;
      while (index < items.length && drawn < maxCardsOnPage) {
        const cardH = drawQuestionStudyCard(ctx, items[index], pad, cursorY, contentW);
        cursorY += cardH + 20;
        index += 1;
        drawn += 1;
      }

      // Page footer
      ctx.font = '14px "Segoe UI", Roboto, sans-serif';
      ctx.fillStyle = '#64748b';
      ctx.fillText(`AI-Powered Quiz Generator — Visual Study Guide  |  Page ${pageNumber}`, pad, pageH - 22);

      const jpegUrl = canvas.toDataURL('image/jpeg', 0.92);
      pages.push({
        jpegBytes: base64ToUint8Array(jpegUrl),
        width: pageW,
        height: pageH,
      });
      pageNumber += 1;
    }

    const pdfBytes = buildPdfFromJpegs(pages);
    triggerBlobDownload(new Blob([pdfBytes], { type: 'application/pdf' }), 'quiz-visual-summary.pdf');
  }

  /**
   * Export genuine Word (.docx) document with embedded PNG concept diagrams for every question.
   */
  function exportVisualDocx(context) {
    const conceptImages = context.gradeResult.breakdown.map((item) => renderConceptDiagramPng(item));
    const docxBytes = buildDocxPackage({
      quizTitle: context.quizTitle,
      difficulty: context.difficulty,
      gradeResult: context.gradeResult,
      durationText: context.durationText,
      conceptImages,
    });

    triggerBlobDownload(
      new Blob([docxBytes], {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      }),
      'quiz-study-guide.docx'
    );
  }

  root.VisualCanvasRenderer = {
    renderConceptDiagramPng,
    exportVisualPosterPng,
    exportVisualPdf,
    exportVisualDocx,
  };
})(typeof window !== 'undefined' ? window : globalThis);
