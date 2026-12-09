const zlib = require('node:zlib');
const path = require('node:path');
const {
  SUPPORTED_EXTENSIONS,
  stripHtml,
  extractPdfTextOperators,
  findPdfStreams,
  normalizeText,
  finalizeTextByExtension,
} = require('../public/core/textExtractor');

/**
 * Lightweight PDF text extraction supporting uncompressed and FlateDecode streams.
 * @param {Buffer} buffer
 * @returns {string}
 */
function extractPdfText(buffer) {
  const latin = buffer.toString('latin1');
  const collected = [];

  for (const item of findPdfStreams(latin)) {
    let decodedText = item.rawLatin;
    if (item.isFlate) {
      const rawStream = Buffer.from(item.rawLatin, 'latin1');
      try {
        decodedText = zlib.inflateSync(rawStream).toString('latin1');
      } catch {
        try {
          decodedText = zlib.inflateRawSync(rawStream).toString('latin1');
        } catch {
          continue;
        }
      }
    }

    const ops = extractPdfTextOperators(decodedText);
    if (ops.length > 0) {
      collected.push(ops.join(' '));
    }
  }

  if (collected.length === 0) {
    const direct = extractPdfTextOperators(latin);
    if (direct.length > 0) {
      collected.push(direct.join(' '));
    }
  }

  return collected.join('\n').replace(/[^\x20-\x7E\n]/g, ' ');
}

/**
 * Extract plain study text from an uploaded file buffer.
 * @param {string} filename
 * @param {Buffer} buffer
 * @returns {{ text: string, extension: string }}
 */
function extractTextFromFile(filename, buffer) {
  if (!filename || !Buffer.isBuffer(buffer)) {
    throw new Error('Invalid file upload payload.');
  }
  const ext = path.extname(filename).toLowerCase() || '.txt';
  if (!SUPPORTED_EXTENSIONS.has(ext)) {
    throw new Error(
      `Unsupported file type "${ext}". Supported formats: ${Array.from(SUPPORTED_EXTENSIONS).join(', ')}.`
    );
  }

  if (ext === '.pdf') {
    return finalizeTextByExtension(ext, extractPdfText(buffer), true);
  }
  return finalizeTextByExtension(ext, buffer.toString('utf8'), false);
}

module.exports = {
  SUPPORTED_EXTENSIONS,
  extractTextFromFile,
  normalizeText,
  stripHtml,
};
