import mongoose from 'mongoose';

const fileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    originalName: {
      type: String,
      required: true,
    },
    storageName: {
      type: String,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
      required: true,
    },
    folder: {
      type: String,
      default: 'root',
    },
    aiSummary: {
      type: String,
      default: '',
    },

    // NEW — stores the embedding (list of numbers representing meaning)
    // change this field
embedding: {
  type: mongoose.Schema.Types.Mixed, // stores any type now
  default: [],
},

    // NEW — stores extracted text from PDF/text files
    extractedText: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('File', fileSchema);