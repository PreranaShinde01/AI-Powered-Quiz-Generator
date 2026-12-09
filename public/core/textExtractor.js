(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.QuizTextExtractor = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  const SUPPORTED_EXTENSIONS = new Set(['.txt', '.md', '.csv', '.json', '.html', '.htm', '.pdf']);
  const MAX_BROWSER_FILE_BYTES = 5 * 1024 * 1024;

  function getFileExtension(filename) {
    const base = String(filename || '').split(/[\\/]/).pop() || '';
    const dotIdx = base.lastIndexOf('.');
    return dotIdx > 0 ? base.slice(dotIdx).toLowerCase() : '.txt';
  }

  /**
   * Strip HTML tags and decode common entities to plain text.
   * @param {string} html
   * @returns {string}
   */
  function stripHtml(html) {
    return html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'");
  }

  /**
   * Flatten JSON data into readable prose sentences for study material analysis.
   * @param {string} raw
   * @returns {string}
   */
  function flattenJson(raw) {
    const parsed = JSON.parse(raw);
    const lines = [];

    function walk(node, prefix = '') {
      if (node === null || node === undefined) return;
      if (Array.isArray(node)) {
        node.forEach((item) => walk(item, prefix));
        return;
      }
      if (typeof node === 'object') {
        for (const [k, v] of Object.entries(node)) {
          const label = prefix ? `${prefix} ${k}` : k;
          if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
            lines.push(`${label}: ${v}.`);
          } else {
            walk(v, label);
          }
        }
        return;
      }
      lines.push(prefix ? `${prefix}: ${node}.` : `${node}.`);
    }

    walk(parsed);
    return lines.join('\n');
  }

  function unescapePdfLiteral(str) {
    return str
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, ' ')
      .replace(/\\t/g, ' ')
      .replace(/\\\(/g, '(')
      .replace(/\\\)/g, ')')
      .replace(/\\\\/g, '\\');
  }

  /**
   * Decode PDF literal strings inside BT...ET text objects.
   * @param {string} content
   * @returns {string[]}
   */
  function extractPdfTextOperators(content) {
    const chunks = [];
    const btBlocks = content.match(/BT[\s\S]*?ET/g) || [content];

    for (const block of btBlocks) {
      const tjMatches = block.match(/\((?:\\.|[^\\)])*\)\s*Tj/g) || [];
      for (const m of tjMatches) {
        const inner = m.replace(/\)\s*Tj$/, '').slice(1);
        chunks.push(unescapePdfLiteral(inner));
      }

      const tjArrayMatches = block.match(/\[([\s\S]*?)\]\s*TJ/g) || [];
      for (const arr of tjArrayMatches) {
        const parts = arr.match(/\((?:\\.|[^\\)])*\)/g) || [];
        const joined = parts.map((p) => unescapePdfLiteral(p.slice(1, -1))).join('');
        if (joined.trim()) chunks.push(joined);
      }
    }
    return chunks;
  }

  /**
   * Parse PDF stream segments so Node and Browser can inflate FlateDecode streams with their native primitives.
   * @param {string} latin
   * @returns {Array<{ isFlate: boolean, rawLatin: string }>}
   */
  function findPdfStreams(latin) {
    const streams = [];
    const streamRegex = /<<([\s\S]*?)>>\s*stream\r?\n([\s\S]*?)\r?\nendstream/g;
    let match;
    while ((match = streamRegex.exec(latin)) !== null) {
      streams.push({
        isFlate: /\/FlateDecode/.test(match[1]),
        rawLatin: match[2],
      });
    }
    return streams;
  }

  /**
   * Normalize extracted study material text.
   * @param {string} text
   * @returns {string}
   */
  function normalizeText(text) {
    return String(text || '')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  function finalizeTextByExtension(ext, utf8OrPdfText, isPreExtractedPdf = false) {
    let rawText = '';
    if (ext === '.pdf') {
      rawText = isPreExtractedPdf ? utf8OrPdfText : '';
      if (normalizeText(rawText).length < 40) {
        throw new Error(
          'Could not extract readable text from this PDF (it may be scanned/image-only or encrypted). Please paste the text or upload a .txt/.md file.'
        );
      }
    } else if (ext === '.html' || ext === '.htm') {
      rawText = stripHtml(utf8OrPdfText);
    } else if (ext === '.json') {
      try {
        rawText = flattenJson(utf8OrPdfText);
      } catch {
        rawText = utf8OrPdfText;
      }
    } else {
      rawText = utf8OrPdfText;
    }

    const normalized = normalizeText(rawText);
    if (!normalized) {
      throw new Error('The uploaded file appears to be empty.');
    }
    return { text: normalized, extension: ext };
  }

  function bytesToLatin1(bytes) {
    let out = '';
    for (let i = 0; i < bytes.length; i++) {
      out += String.fromCharCode(bytes[i]);
    }
    return out;
  }

  function latin1ToBytes(str) {
    const bytes = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) {
      bytes[i] = str.charCodeAt(i) & 0xff;
    }
    return bytes;
  }

  async function inflateInBrowser(bytes) {
    if (typeof DecompressionStream === 'undefined') return '';
    for (const format of ['deflate', 'deflate-raw']) {
      try {
        const ds = new DecompressionStream(format);
        const stream = new Blob([bytes]).stream().pipeThrough(ds);
        const buf = await new Response(stream).arrayBuffer();
        return bytesToLatin1(new Uint8Array(buf));
      } catch {
        // Try next deflate framing
      }
    }
    return '';
  }

  async function extractPdfTextBrowser(arrayBuffer) {
    const latin = bytesToLatin1(new Uint8Array(arrayBuffer));
    const streams = findPdfStreams(latin);
    const collected = [];

    for (const item of streams) {
      let decoded = item.rawLatin;
      if (item.isFlate) {
        decoded = await inflateInBrowser(latin1ToBytes(item.rawLatin));
        if (!decoded) continue;
      }
      const ops = extractPdfTextOperators(decoded);
      if (ops.length > 0) collected.push(ops.join(' '));
    }

    if (collected.length === 0) {
      const direct = extractPdfTextOperators(latin);
      if (direct.length > 0) collected.push(direct.join(' '));
    }

    return collected.join('\n').replace(/[^\x20-\x7E\n]/g, ' ');
  }

  /**
   * Extract study text directly in the browser from a File object (used when deployed as static site).
   * @param {File} file
   * @returns {Promise<{ filename: string, extension: string, characterCount: number, text: string }>}
   */
  async function extractTextFromBrowserFile(file) {
    if (!file || !file.name) {
      throw new Error('Invalid file upload payload.');
    }
    if (file.size > MAX_BROWSER_FILE_BYTES) {
      throw new Error('Request payload exceeds 5 MB limit.');
    }
    const ext = getFileExtension(file.name);
    if (!SUPPORTED_EXTENSIONS.has(ext)) {
      throw new Error(
        `Unsupported file type "${ext}". Supported formats: ${Array.from(SUPPORTED_EXTENSIONS).join(', ')}.`
      );
    }

    let extracted;
    if (ext === '.pdf') {
      const pdfText = await extractPdfTextBrowser(await file.arrayBuffer());
      extracted = finalizeTextByExtension(ext, pdfText, true);
    } else {
      const textContent = await file.text();
      extracted = finalizeTextByExtension(ext, textContent, false);
    }

    return {
      filename: file.name,
      extension: extracted.extension,
      characterCount: extracted.text.length,
      text: extracted.text,
    };
  }

  return {
    SUPPORTED_EXTENSIONS,
    getFileExtension,
    stripHtml,
    flattenJson,
    extractPdfTextOperators,
    unescapePdfLiteral,
    findPdfStreams,
    normalizeText,
    finalizeTextByExtension,
    extractTextFromBrowserFile,
  };
});
