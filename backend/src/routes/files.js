import express from 'express';
import {
  uploadFile,
  getFiles,
  getDownloadUrl,
  deleteFile,
} from '../controllers/fileController.js';
import protect from '../middleware/authMiddleware.js';
import upload from '../utils/multer.js';

const router = express.Router();

// protect middleware runs first on all these routes
// then upload.single('file') processes the uploaded file
// then the controller runs

router.post('/upload', protect, upload.single('file'), uploadFile);
router.get('/', protect, getFiles);
router.get('/download/:id', protect, getDownloadUrl);
router.delete('/:id', protect, deleteFile);

export default router;