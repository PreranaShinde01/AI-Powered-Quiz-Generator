(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.VisualExportCore = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

  function escapeXml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function truncateLabel(str, maxLen = 46) {
    const clean = String(str || '').replace(/\s+/g, ' ').trim();
    if (clean.length <= maxLen) return clean;
    const slice = clean.slice(0, maxLen - 1);
    const space = slice.lastIndexOf(' ');
    return (space > 14 ? slice.slice(0, space) : slice).trim() + '…';
  }

  /**
   * Analyze a question, its options, correct answer, and explanation to produce
   * structured concept-visual metadata for diagrams (flow, mindmap, or contrast).
   * @param {object} item Graded breakdown item
   */
  function extractConceptDiagramData(item) {
    const question = String(item.question || '');
    const explanation = String(item.explanation || '');
    const correctAnswer = String(item.correctAnswer || '');
    const combined = `${question} ${explanation}`.toLowerCase();

    // Extract a short central concept label
    const conceptLabel = truncateLabel(correctAnswer, 34);

    // Detect cause-effect / process flow patterns
    const isProcessFlow =
      /\b(convert|converts|produce|produces|cause|causes|lead|leads|result|results|cycle|step|phase|split|splits|translate|translates|guarantee|guarantees|power|powers|drive|drives)\b/.test(
        combined
      );

    // Extract a short cue from the question prompt
    const cleanQuestionCue = question
      .replace(/^Based on the study material, which option best completes the statement\?\s*/i, '')
      .replace(/^Which of the following statements is directly supported by the study material\?\s*/i, 'Supported Fact')
      .replace(/^Which term from the study material is described as:\s*/i, '')
      .replace(/["?]/g, '')
      .trim();

    // Find top distractors for contrast/elimination memory
    const distractors = (item.options || [])
      .filter((_, idx) => idx !== item.correctIndex)
      .slice(0, 2)
      .map((opt) => truncateLabel(opt, 28));

    if (isProcessFlow) {
      // Build a 3-stage process / cause-effect visual flow
      const inputCue = truncateLabel(cleanQuestionCue, 34);
      const outcomeCue = truncateLabel(
        explanation.replace(/^According to the source text:\s*/i, '').replace(/^The study material states:\s*/i, ''),
        42
      );
      return {
        diagramType: 'flow',
        diagramTitle: 'Concept Flow Visual',
        centerConcept: conceptLabel,
        nodes: [
          { role: 'Question Cue', text: inputCue || 'Core Prompt' },
          { role: 'Key Mechanism', text: conceptLabel },
          { role: 'Memory Outcome', text: outcomeCue },
        ],
        distractors,
        memoryHook: truncateLabel(explanation, 110),
      };
    }

    if (item.selectedIndex !== null && !item.isCorrect) {
      // Contrast & misconception-buster diagram when student missed this question
      return {
        diagramType: 'contrast',
        diagramTitle: 'Concept Correction Visual',
        centerConcept: conceptLabel,
        nodes: [
          { role: 'Trap / Selected', text: truncateLabel(item.selectedAnswer || 'Missed', 32) },
          { role: 'Right Concept', text: conceptLabel },
          { role: 'Why It Wins', text: truncateLabel(explanation, 42) },
        ],
        distractors,
        memoryHook: truncateLabel(explanation, 110),
      };
    }

    // Default: Concept Mind-Map linking Question Cue <-> Core Concept <-> Memory Hook + Distractor contrast
    return {
      diagramType: 'mindmap',
      diagramTitle: 'Concept Memory Map',
      centerConcept: conceptLabel,
      nodes: [
        { role: 'Prompt Cue', text: truncateLabel(cleanQuestionCue, 36) },
        { role: 'Core Answer', text: conceptLabel },
        { role: 'Why True', text: truncateLabel(explanation, 42) },
      ],
      distractors,
      memoryHook: truncateLabel(explanation, 110),
    };
  }

  /**
   * Convert a base64 string into Uint8Array cleanly in both browser and Node.
   * @param {string} base64
   * @returns {Uint8Array}
   */
  function base64ToUint8Array(base64) {
    const clean = base64.includes(',') ? base64.split(',')[1] : base64;
    if (typeof Buffer !== 'undefined') {
      return new Uint8Array(Buffer.from(clean, 'base64'));
    }
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }

  function encodeUtf8(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(str);
    }
    return new Uint8Array(Buffer.from(str, 'utf8'));
  }

  function concatUint8Arrays(arrays) {
    let total = 0;
    for (const arr of arrays) total += arr.length;
    const out = new Uint8Array(total);
    let offset = 0;
    for (const arr of arrays) {
      out.set(arr, offset);
      offset += arr.length;
    }
    return out;
  }

  /**
   * Build a valid multi-page PDF 1.4 binary embedding JPEG-encoded visual pages.
   * @param {Array<{ jpegBytes: Uint8Array, width: number, height: number }>} pages
   * @returns {Uint8Array}
   */
  function buildPdfFromJpegs(pages) {
    if (!Array.isArray(pages) || pages.length === 0) {
      throw new Error('At least one page is required to build a PDF.');
    }

    const pageWidthPt = 595.28; // A4 width in pt
    const pageHeightPt = 841.89; // A4 height in pt

    const chunks = [];
    let byteOffset = 0;
    const offsets = [0]; // object 0 is free

    function pushBytes(bytes) {
      chunks.push(bytes);
      byteOffset += bytes.length;
    }

    function pushText(text) {
      pushBytes(encodeUtf8(text));
    }

    pushText('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

    // Reserve IDs: 1 = Catalog, 2 = Pages, then 3 objects per page (img, content, page)
    const pageObjIds = [];
    for (let i = 0; i < pages.length; i++) {
      pageObjIds.push(3 + i * 3 + 2);
    }

    // Object 1: Catalog
    offsets[1] = byteOffset;
    pushText('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    // Object 2: Pages
    offsets[2] = byteOffset;
    pushText(
      `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>\nendobj\n`
    );

    // Page objects
    pages.forEach((page, i) => {
      const imgId = 3 + i * 3;
      const contentId = imgId + 1;
      const pageId = imgId + 2;

      // Preserve aspect ratio within A4 page
      const scale = Math.min(pageWidthPt / page.width, pageHeightPt / page.height);
      const drawW = (page.width * scale).toFixed(2);
      const drawH = (page.height * scale).toFixed(2);
      const offsetX = ((pageWidthPt - Number(drawW)) / 2).toFixed(2);
      const offsetY = (pageHeightPt - Number(drawH)).toFixed(2);

      // Image XObject
      offsets[imgId] = byteOffset;
      pushText(
        `${imgId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpegBytes.length} >>\nstream\n`
      );
      pushBytes(page.jpegBytes);
      pushText('\nendstream\nendobj\n');

      // Content Stream
      const streamBody = `q\n${drawW} 0 0 ${drawH} ${offsetX} ${offsetY} cm\n/Im0 Do\nQ\n`;
      offsets[contentId] = byteOffset;
      pushText(`${contentId} 0 obj\n<< /Length ${streamBody.length} >>\nstream\n${streamBody}endstream\nendobj\n`);

      // Page Object
      offsets[pageId] = byteOffset;
      pushText(
        `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidthPt} ${pageHeightPt}] /Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
      );
    });

    const xrefStart = byteOffset;
    const totalObjects = offsets.length;
    pushText(`xref\n0 ${totalObjects}\n`);
    pushText('0000000000 65535 f \n');
    for (let id = 1; id < totalObjects; id++) {
      pushText(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
    }

    pushText(
      `trailer\n<< /Size ${totalObjects} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`
    );

    return concatUint8Arrays(chunks);
  }

  // --- CRC32 & Minimal STORE ZIP Builder for Genuine .docx Export ---
  const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) {
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      }
      table[n] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  function u16(val) {
    return new Uint8Array([val & 0xff, (val >>> 8) & 0xff]);
  }

  function u32(val) {
    return new Uint8Array([
      val & 0xff,
      (val >>> 8) & 0xff,
      (val >>> 16) & 0xff,
      (val >>> 24) & 0xff,
    ]);
  }

  function buildZip(entries) {
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const entry of entries) {
      const nameBytes = encodeUtf8(entry.name);
      const data = entry.data instanceof Uint8Array ? entry.data : encodeUtf8(entry.data);
      const crc = crc32(data);

      const localHeader = concatUint8Arrays([
        u32(0x04034b50),
        u16(20), // version needed
        u16(0x0800), // UTF-8 flag
        u16(0), // STORE
        u16(0), // mod time
        u16(0x5421), // mod date
        u32(crc),
        u32(data.length),
        u32(data.length),
        u16(nameBytes.length),
        u16(0), // extra len
        nameBytes,
      ]);

      localParts.push(localHeader, data);

      const centralHeader = concatUint8Arrays([
        u32(0x02014b50),
        u16(20),
        u16(20),
        u16(0x0800),
        u16(0),
        u16(0),
        u16(0x5421),
        u32(crc),
        u32(data.length),
        u32(data.length),
        u16(nameBytes.length),
        u16(0),
        u16(0),
        u16(0),
        u16(0),
        u32(0),
        u32(offset),
        nameBytes,
      ]);

      centralParts.push(centralHeader);
      offset += localHeader.length + data.length;
    }

    const centralDir = concatUint8Arrays(centralParts);
    const eocd = concatUint8Arrays([
      u32(0x06054b50),
      u16(0),
      u16(0),
      u16(entries.length),
      u16(entries.length),
      u32(centralDir.length),
      u32(offset),
      u16(0),
    ]);

    return concatUint8Arrays([...localParts, centralDir, eocd]);
  }

  function docxParagraph(text, opts = {}) {
    const color = opts.color ? `<w:color w:val="${opts.color}"/>` : '';
    const size = opts.size ? `<w:sz w:val="${opts.size}"/><w:szCs w:val="${opts.size}"/>` : '';
    const bold = opts.bold ? '<w:b/>' : '';
    const italic = opts.italic ? '<w:i/>' : '';
    const spacingAfter = opts.after !== undefined ? opts.after : 120;
    return `<w:p><w:pPr><w:spacing w:after="${spacingAfter}"/></w:pPr><w:r><w:rPr>${bold}${italic}${size}${color}</w:rPr><w:t xml:space="preserve">${escapeXml(
      text
    )}</w:t></w:r></w:p>`;
  }

  function docxImageParagraph(relId, docPrId, widthPx, heightPx) {
    // Fit nicely inside standard 6.2 inch Word content width (5669280 EMU)
    const maxWidthEmu = 5669280;
    const cx = maxWidthEmu;
    const cy = Math.round((heightPx / widthPx) * maxWidthEmu);

    return `<w:p><w:pPr><w:spacing w:before="80" w:after="200"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${docPrId}" name="ConceptDiagram${docPrId}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${docPrId}" name="concept_${docPrId}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${relId}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
  }

  /**
   * Build a genuine .docx Word document with score summary, question breakdown,
   * explanations, and embedded PNG concept visuals for every question.
   * @param {object} params
   */
  function buildDocxPackage({ quizTitle, difficulty, gradeResult, durationText, conceptImages }) {
    const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

    const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

    const relEntries = [];
    const mediaEntries = [];
    const bodyParagraphs = [];

    bodyParagraphs.push(
      docxParagraph(`Quiz Visual Study Guide: ${quizTitle}`, { bold: true, size: 36, color: '1E1B4B', after: 100 }),
      docxParagraph(
        `Difficulty: ${difficulty.toUpperCase()}   |   Final Score: ${gradeResult.correctCount} / ${gradeResult.totalQuestions} (${gradeResult.percentage}%)   |   Time: ${durationText}`,
        { bold: true, size: 22, color: '4F46E5', after: 120 }
      ),
      docxParagraph(
        `Performance Feedback: ${gradeResult.feedback.badge} — ${gradeResult.feedback.headline}`,
        { bold: true, size: 22, color: '0F172A', after: 80 }
      ),
      docxParagraph(gradeResult.feedback.recommendation, { size: 20, color: '475569', after: 260 })
    );

    gradeResult.breakdown.forEach((item, idx) => {
      const statusText = item.isCorrect ? 'CORRECT' : item.selectedIndex === null ? 'NOT ANSWERED' : 'INCORRECT';
      const statusColor = item.isCorrect ? '059669' : 'DC2626';
      const selectedLabel =
        item.selectedIndex !== null
          ? `${OPTION_LETTERS[item.selectedIndex]}) ${item.selectedAnswer}`
          : 'No option selected';

      bodyParagraphs.push(
        docxParagraph(`Question ${item.id}  [${statusText}]`, { bold: true, size: 26, color: statusColor, after: 80 }),
        docxParagraph(item.question, { bold: true, size: 22, color: '0F172A', after: 80 }),
        docxParagraph(`Your Answer: ${selectedLabel}`, { size: 20, color: '334155', after: 60 }),
        docxParagraph(`Correct Answer: ${OPTION_LETTERS[item.correctIndex]}) ${item.correctAnswer}`, {
          bold: true,
          size: 20,
          color: '059669',
          after: 80,
        }),
        docxParagraph(`Explanation & Memory Key: ${item.explanation}`, {
          italic: true,
          size: 20,
          color: '475569',
          after: 100,
        })
      );

      const img = conceptImages && conceptImages[idx];
      if (img && img.pngBytes) {
        const relId = `rId${idx + 1}`;
        const fileName = `concept_${idx + 1}.png`;
        relEntries.push(
          `<Relationship Id="${relId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${fileName}"/>`
        );
        mediaEntries.push({ name: `word/media/${fileName}`, data: img.pngBytes });
        bodyParagraphs.push(docxImageParagraph(relId, idx + 1, img.width, img.height));
      }
    });

    const docRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${relEntries.join('\n  ')}
</Relationships>`;

    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    ${bodyParagraphs.join('\n    ')}
    <w:sectPr>
      <w:pgSz w:w="12240" w:h="15840"/>
      <w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080"/>
    </w:sectPr>
  </w:body>
</w:document>`;

    return buildZip([
      { name: '[Content_Types].xml', data: contentTypesXml },
      { name: '_rels/.rels', data: rootRelsXml },
      { name: 'word/_rels/document.xml.rels', data: docRelsXml },
      { name: 'word/document.xml', data: documentXml },
      ...mediaEntries,
    ]);
  }

  return {
    OPTION_LETTERS,
    extractConceptDiagramData,
    base64ToUint8Array,
    buildPdfFromJpegs,
    buildDocxPackage,
    buildZip,
  };
});
