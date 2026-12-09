const test = require('node:test');
const assert = require('node:assert/strict');
const {
  extractConceptDiagramData,
  buildPdfFromJpegs,
  buildDocxPackage,
} = require('../public/visualExportCore');

test('extractConceptDiagramData selects flow, contrast, and mindmap visuals accurately', () => {
  const flowItem = {
    id: 1,
    question: 'What gas is released when water molecules are split during photosynthesis?',
    options: ['Oxygen (O2)', 'Nitrogen (N2)', 'Methane', 'Argon'],
    selectedIndex: 0,
    selectedAnswer: 'Oxygen (O2)',
    correctIndex: 0,
    correctAnswer: 'Oxygen (O2)',
    isCorrect: true,
    explanation: 'Photolysis splits H2O molecules and produces O2 gas as a byproduct.',
  };
  const flow = extractConceptDiagramData(flowItem);
  assert.equal(flow.diagramType, 'flow');
  assert.equal(flow.nodes.length, 3);
  assert.ok(flow.distractors.length >= 2);

  const contrastItem = {
    id: 2,
    question: 'Which data structure follows LIFO order?',
    options: ['Stack', 'Queue', 'Heap', 'Graph'],
    selectedIndex: 1,
    selectedAnswer: 'Queue',
    correctIndex: 0,
    correctAnswer: 'Stack',
    isCorrect: false,
    explanation: 'A stack pushes and pops from the top.',
  };
  const contrast = extractConceptDiagramData(contrastItem);
  assert.equal(contrast.diagramType, 'contrast');
  assert.equal(contrast.nodes[0].text, 'Queue');
  assert.equal(contrast.nodes[1].text, 'Stack');

  const mindmapItem = {
    id: 3,
    question: 'Which organelle contains chlorophyll?',
    options: ['Chloroplast', 'Ribosome', 'Lysosome', 'Nucleus'],
    selectedIndex: 0,
    selectedAnswer: 'Chloroplast',
    correctIndex: 0,
    correctAnswer: 'Chloroplast',
    isCorrect: true,
    explanation: 'Chloroplasts house chlorophyll pigments inside plant cells.',
  };
  const mindmap = extractConceptDiagramData(mindmapItem);
  assert.equal(mindmap.diagramType, 'mindmap');
  assert.equal(mindmap.centerConcept, 'Chloroplast');
});

test('buildPdfFromJpegs outputs valid PDF 1.4 structure with xref and EOF', () => {
  const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]);
  const pdfBytes = buildPdfFromJpegs([
    { jpegBytes: fakeJpeg, width: 1240, height: 1754 },
    { jpegBytes: fakeJpeg, width: 1240, height: 1754 },
  ]);

  const text = Buffer.from(pdfBytes).toString('latin1');
  assert.ok(text.startsWith('%PDF-1.4\n'));
  assert.match(text, /\/Type \/Catalog/);
  assert.match(text, /\/Count 2/);
  assert.match(text, /\/Filter \/DCTDecode/);
  assert.match(text, /xref\n0 9\n/);
  assert.ok(text.trimEnd().endsWith('%%EOF'));
});

test('buildDocxPackage outputs valid ZIP archive with Word XML and concept PNGs', () => {
  const fakePng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const gradeResult = {
    correctCount: 1,
    totalQuestions: 1,
    percentage: 100,
    feedback: {
      badge: 'Outstanding Mastery',
      headline: 'Exceptional work!',
      recommendation: 'Keep going!',
    },
    breakdown: [
      {
        id: 1,
        question: 'Which organelle is the site of photosynthesis?',
        options: ['Chloroplast', 'Mitochondria', 'Golgi', 'Nucleus'],
        selectedIndex: 0,
        selectedAnswer: 'Chloroplast',
        correctIndex: 0,
        correctAnswer: 'Chloroplast',
        isCorrect: true,
        explanation: 'Chloroplasts carry out photosynthesis.',
      },
    ],
  };

  const docxBytes = buildDocxPackage({
    quizTitle: 'Photosynthesis Quiz',
    difficulty: 'medium',
    gradeResult,
    durationText: '12s',
    conceptImages: [{ pngBytes: fakePng, width: 820, height: 192 }],
  });

  // Check ZIP Local File Header & End of Central Directory signatures
  assert.equal(docxBytes[0], 0x50); // P
  assert.equal(docxBytes[1], 0x4b); // K
  assert.equal(docxBytes[2], 0x03);
  assert.equal(docxBytes[3], 0x04);

  const raw = Buffer.from(docxBytes).toString('utf8');
  assert.match(raw, /\[Content_Types\]\.xml/);
  assert.match(raw, /word\/document\.xml/);
  assert.match(raw, /word\/_rels\/document\.xml\.rels/);
  assert.match(raw, /word\/media\/concept_1\.png/);
  assert.match(raw, /Photosynthesis Quiz/);
  assert.match(raw, /Chloroplasts carry out photosynthesis\./);
  assert.ok(
    docxBytes[docxBytes.length - 22] === 0x50 &&
      docxBytes[docxBytes.length - 21] === 0x4b &&
      docxBytes[docxBytes.length - 20] === 0x05 &&
      docxBytes[docxBytes.length - 19] === 0x06,
    'End of Central Directory signature PK\\x05\\x06 expected'
  );
});
