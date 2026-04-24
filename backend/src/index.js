import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './utils/db.js';
import authRoutes from './routes/auth.js';
import fileRoutes from './routes/files.js';
import searchRoutes from './routes/search.js';
dotenv.config();
connectDB();
const app = express();

app.use(cors());
app.use(cors({
  origin: [
    'http://localhost:3000',
    'https://cloud-vault-coral.vercel.app',
  ],
  credentials: true,
}));
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/search', searchRoutes);
app.get('/', (req, res) => {
  res.json({ message: 'Cloud Vault API is running!' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});