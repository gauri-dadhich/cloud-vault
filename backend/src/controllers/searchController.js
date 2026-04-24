import { generateEmbedding, cosineSimilarity } from '../utils/aiHelper.js';
import File from '../models/File.js';

export const searchFiles = async (req, res) => {
  try {
    const { query } = req.query;

    if (!query || query.trim().length === 0) {
      return res.status(400).json({ message: 'Search query is required' });
    }

    const queryEmbedding = await generateEmbedding(query);

    const files = await File.find({ userId: req.user._id }).limit(50);

    if (files.length === 0) {
      return res.json({ results: [] });
    }

    const results = files
      .map((file) => {
        let score = 0;

        if (file.embedding && file.embedding.length > 0) {
          score = cosineSimilarity(file.embedding, queryEmbedding);
        }

        const nameMatch = file.originalName
          .toLowerCase()
          .includes(query.toLowerCase());
        if (nameMatch) score = Math.max(score, 0.5);

        if (file.aiSummary) {
          const summaryMatch = file.aiSummary
            .toLowerCase()
            .includes(query.toLowerCase());
          if (summaryMatch) score = Math.max(score, 0.4);
        }

        return {
          _id: file._id,
          originalName: file.originalName,
          mimeType: file.mimeType,
          size: file.size,
          folder: file.folder,
          aiSummary: file.aiSummary,
          createdAt: file.createdAt,
          score: parseFloat(score.toFixed(4)),
        };
      })
      .filter((file) => file.score > 0.1)
      .sort((a, b) => b.score - a.score);

    res.json({ results });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};