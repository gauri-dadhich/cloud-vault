import {
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuidv4 } from 'uuid';
import s3Client from '../utils/s3.js';
import File from '../models/File.js';
import {
  extractTextFromFile,
  generateEmbedding,
  generateSummary,
} from '../utils/aiHelper.js';
// UPLOAD FILE
export const uploadFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const { originalname, mimetype, buffer, size } = req.file;
    const folder = req.body.folder || 'root';

    // create unique filename so files never overwrite each other
    const storageName = `${uuidv4()}-${originalname}`;

    // 1 upload to AWS S3
    await s3Client.send(
      new PutObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: storageName,
        Body: buffer,
        ContentType: mimetype,
      })
    );
const extractedText = await extractTextFromFile(buffer, mimetype);

    // 3: generate AI embedding from extracted text
    // we combine filename + text so even images get some context
    const textToEmbed = `${originalname} ${extractedText}`.trim();
    const embedding = await generateEmbedding(textToEmbed);

    //  4: generate short AI summary
    const aiSummary = await generateSummary(extractedText, originalname);

    // save file info to MongoDB
    const file = await File.create({
      userId: req.user._id,
      originalName: originalname,
      storageName,
      mimeType: mimetype,
      size,
      folder,
      extractedText,
      embedding,
      aiSummary,
    });

    res.status(201).json({
      message: 'File uploaded successfully',
       file: {
        _id: file._id,
        originalName: file.originalName,
        mimeType: file.mimeType,
        size: file.size,
        folder: file.folder,
        aiSummary: file.aiSummary,
        createdAt: file.createdAt,
      },
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

//GET ALL FILES (for logged in user)
export const getFiles = async (req, res) => {
  try {
    const files = await File.find({ userId: req.user._id })
      .sort({ createdAt: -1 }); // newest first

    res.json({ files });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

//GET DOWNLOAD LINK FOR A FILE
export const getDownloadUrl = async (req, res) => {
  try {
    const file = await File.findById(req.params.id);

    if (!file) {
      return res.status(404).json({ message: 'File not found' });
    }

    // make sure this file belongs to the logged in user
    if (file.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // generate a temporary download URL valid for 60 seconds
    const url = await getSignedUrl(
      s3Client,
      new GetObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: file.storageName,
      }),
      { expiresIn: 60 }
    );

    res.json({ url });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE FILE
export const deleteFile = async (req, res) => {
  try {
    const file = await File.findById(req.params.id);

    if (!file) {
      return res.status(404).json({ message: 'File not found' });
    }

    // make sure this file belongs to the logged in user
    if (file.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // delete from S3
    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: file.storageName,
      })
    );

    // delete from MongoDB
    await File.findByIdAndDelete(req.params.id);

    res.json({ message: 'File deleted successfully' });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};