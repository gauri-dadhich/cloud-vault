import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

const STOPWORDS = new Set([
  'the','a','an','and','or','but','in','on','at','to','for',
  'of','with','by','from','is','it','this','that','was','are',
  'be','as','we','our','your','my','their','have','has','had',
  'not','do','did','will','would','can','could','should','may',
  'i','you','he','she','they','we','what','which','who','how'
]);

const tokenize = (text) => {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 2)
    .filter(w => !STOPWORDS.has(w));
};

const stem = (word) => {
  if (word.length <= 4) return word;
  return word
    .replace(/tion$/, '')
    .replace(/ing$/, '')
    .replace(/ness$/, '')
    .replace(/ment$/, '')
    .replace(/ed$/, '')
    .replace(/ly$/, '');
};

export const extractTextFromFile = async (buffer, mimeType) => {
  try {
    // PDF files
    if (mimeType === 'application/pdf') {
      try {
        const pdfData = await pdfParse(buffer);
        if (pdfData.text && pdfData.text.trim().length > 0) {
          return pdfData.text;
        }
      } catch (e) {
        console.error('PDF parse error:', e.message);
      }
      return '';
    }

    // DOCX files
    if (
      mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      mimeType === 'application/msword'
    ) {
      try {
        const result = await mammoth.extractRawText({ buffer });
        return result.value || '';
      } catch (e) {
        console.error('DOCX parse error:', e.message);
      }
      return '';
    }

    // Plain text
    if (mimeType === 'text/plain') {
      return buffer.toString('utf-8');
    }

    return '';
  } catch (error) {
    console.error('Text extraction error:', error.message);
    return '';
  }
};

export const generateEmbedding = async (text) => {
  try {
    if (!text || text.trim().length === 0) return [];
    const words = tokenize(text.slice(0, 8000));
    const stemmed = words.map(stem);
    const wordFreq = {};
    stemmed.forEach(word => {
      if (word.length > 1) {
        wordFreq[word] = (wordFreq[word] || 0) + 1;
      }
    });
    return Object.entries(wordFreq);
  } catch (error) {
    console.error('Embedding error:', error.message);
    return [];
  }
};

export const generateSummary = async (text, filename) => {
  try {
    if (!text || text.trim().length === 0) {
      return `File: ${filename}`;
    }
    const sentences = text
      .replace(/\n+/g, ' ')
      .split(/[.!?]+/)
      .map(s => s.trim())
      .filter(s => s.length > 40);
    const summary = sentences.slice(0, 3).join('. ');
    return summary ? summary + '.' : `File: ${filename}`;
  } catch (error) {
    console.error('Summary error:', error.message);
    return `File: ${filename}`;
  }
};

export const cosineSimilarity = (fileEmbedding, queryEmbedding) => {
  try {
    if (!fileEmbedding.length || !queryEmbedding.length) return 0;

    const fileMap = Object.fromEntries(fileEmbedding);
    const fileWords = Object.keys(fileMap);
    let score = 0;

    for (const [word] of queryEmbedding) {
      if (fileMap[word]) {
        score += 1;
        continue;
      }
      if (word.length > 4) {
        const found = fileWords.find(
          fw => fw.includes(word) || word.includes(fw)
        );
        if (found) score += 0.5;
      }
    }

    return queryEmbedding.length > 0 ? score / queryEmbedding.length : 0;
  } catch (error) {
    return 0;
  }
};