/**
 * Client-side bulk MCQ parser (mirrors server mcqParser.js)
 */
const ANSWER_MAP = { A: 0, B: 1, C: 2, D: 3, '0': 0, '1': 1, '2': 2, '3': 3 };

const parseCorrectIndex = (raw) => {
  if (raw === undefined || raw === null || raw === '') return null;
  const key = String(raw).trim().toUpperCase();
  if (ANSWER_MAP[key] !== undefined) return ANSWER_MAP[key];
  const num = parseInt(key, 10);
  if (num >= 0 && num <= 3) return num;
  return null;
};

const parseBlockFormat = (text) => {
  const blocks = text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  const questions = [];

  for (let i = 0; i < blocks.length; i++) {
    const lines = blocks[i].split('\n').map((l) => l.trim()).filter(Boolean);
    let questionText = '';
    const options = ['', '', '', ''];
    let correctAnswerIndex = null;

    for (const line of lines) {
      const qMatch = line.match(/^(?:Q(?:uestion)?[\s.:]*\d*[\s.:]*)(.+)/i);
      const optMatch = line.match(/^([A-Da-d])[\s.)]\s*(.+)/);
      const ansMatch = line.match(/^Answer[\s.:]*([A-Da-d0-3])/i);

      if (qMatch) questionText = qMatch[1].trim();
      else if (optMatch) options[ANSWER_MAP[optMatch[1].toUpperCase()]] = optMatch[2].trim();
      else if (ansMatch) correctAnswerIndex = parseCorrectIndex(ansMatch[1]);
      else if (!questionText) questionText = line;
    }

    if (!questionText) throw new Error(`Block ${i + 1}: missing question text`);
    if (options.some((o) => !o)) throw new Error(`Block ${i + 1}: all 4 options (A–D) required`);
    if (correctAnswerIndex === null) throw new Error(`Block ${i + 1}: missing Answer (A–D)`);

    questions.push({ questionText, options, correctAnswerIndex });
  }

  return questions;
};

const parseCsvFormat = (text) => {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const startIdx = /^question/i.test(lines[0]) ? 1 : 0;
  const questions = [];

  for (let i = startIdx; i < lines.length; i++) {
    const parts = lines[i].split(',').map((p) => p.trim().replace(/^"|"$/g, ''));
    if (parts.length < 6) {
      throw new Error(`Row ${i + 1}: need Question, 4 options, Correct (6 columns)`);
    }
    const correctAnswerIndex = parseCorrectIndex(parts[5]);
    if (correctAnswerIndex === null) throw new Error(`Row ${i + 1}: invalid correct answer`);
    questions.push({
      questionText: parts[0],
      options: [parts[1], parts[2], parts[3], parts[4]],
      correctAnswerIndex
    });
  }

  return questions;
};

export const parseBulkMcqs = (text) => {
  const trimmed = text.trim();
  if (!trimmed) throw new Error('Please paste MCQ content');

  const hasBlockMarkers = /^(?:Q(?:uestion)?|Answer|[A-Da-d][\s.)])/im.test(trimmed);
  const questions = hasBlockMarkers ? parseBlockFormat(trimmed) : parseCsvFormat(trimmed);

  if (questions.length === 0) throw new Error('No valid questions found');
  return questions;
};

export const BULK_MCQ_EXAMPLE = `Q: What is the capital of Pakistan?
A) Lahore
B) Karachi
C) Islamabad
D) Peshawar
Answer: C

Q: Normal human body temperature is?
A) 36°C
B) 37°C
C) 38°C
D) 39°C
Answer: B`;
