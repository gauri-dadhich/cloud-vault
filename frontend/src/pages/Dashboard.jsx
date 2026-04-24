import { useState,  useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { useCallback } from 'react';
export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [files, setFiles] = useState([]);
  const [searchResults, setSearchResults] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [uploading, setUploading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [message, setMessage] = useState('');
  const [preview, setPreview] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [stats, setStats] = useState({ totalFiles: 0, totalSize: 0 });
  const fileInputRef = useRef();

  // useEffect(() => {
  //   fetchFiles();
  // }, []);

  const calculateStats = (fileList) => {
    const totalSize = fileList.reduce((sum, f) => sum + (f.size || 0), 0);
    setStats({ totalFiles: fileList.length, totalSize });
  };

  const fetchFiles = useCallback(async () => {
    try {
      const res = await api.get('/files');
      setFiles(res.data.files);
      calculateStats(res.data.files);
    } catch (err) {
      console.error('Failed to fetch files');
    }
  },[]);

  const handleUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    setMessage('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      await api.post('/files/upload', formData);
      setMessage('✅ File uploaded successfully!');
      fetchFiles();
    } catch (err) {
      setMessage('❌ Upload failed: ' + (err.response?.data?.message || 'Unknown error'));
    } finally {
      setUploading(false);
    }
  };

  const handleFileInput = (e) => {
    const file = e.target.files[0];
    if (file) handleUpload(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleUpload(file);
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const res = await api.get(`/search?query=${searchQuery}`);
      setSearchResults(res.data.results);
    } catch (err) {
      console.error('Search failed');
    } finally {
      setSearching(false);
    }
  };

  const handleDownload = async (fileId) => {
    try {
      const res = await api.get(`/files/download/${fileId}`);
      window.open(res.data.url, '_blank');
    } catch (err) {
      alert('Download failed');
    }
  };

  const handlePreview = async (file) => {
    try {
      const res = await api.get(`/files/download/${file._id}`);
      setPreview({
        url: res.data.url,
        mimeType: file.mimeType,
        name: file.originalName,
      });
    } catch (err) {
      alert('Preview failed');
    }
  };

  const handleCopyLink = async (fileId) => {
    try {
      const res = await api.get(`/files/download/${fileId}`);
      await navigator.clipboard.writeText(res.data.url);
      setCopiedId(fileId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      alert('Could not copy link');
    }
  };

  const handleDelete = async (fileId) => {
    if (!window.confirm('Delete this file?')) return;
    try {
      await api.delete(`/files/${fileId}`);
      setFiles(files.filter(f => f._id !== fileId));
      if (searchResults) {
        setSearchResults(searchResults.filter(f => f._id !== fileId));
      }
    } catch (err) {
      alert('Delete failed');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const getFileIcon = (mimeType) => {
    if (mimeType?.includes('pdf')) return '📄';
    if (mimeType?.includes('image')) return '🖼️';
    if (mimeType?.includes('text')) return '📝';
    if (mimeType?.includes('word')) return '📘';
    return '📁';
  };

  const displayFiles = searchResults !== null ? searchResults : files;

  return (
    <div className="min-h-screen bg-gray-950 text-white">

      {/* Navbar */}
      <nav className="bg-gray-900 border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-2xl">☁️</span>
          <span className="font-bold text-lg">Cloud Vault</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-gray-400 text-sm">👤 {user?.name}</span>
          <button
            onClick={handleLogout}
            className="text-sm bg-gray-800 hover:bg-gray-700 px-4 py-2 rounded-lg transition"
          >
            Logout
          </button>
        </div>
      </nav>

      {/* Storage Stats Bar */}
      <div className="bg-gray-900 border-b border-gray-800 px-6 py-3">
        <div className="max-w-5xl mx-auto flex items-center gap-8">
          <div className="flex items-center gap-2">
            <span className="text-gray-400 text-sm">📁 Total Files:</span>
            <span className="text-white font-semibold text-sm">{stats.totalFiles}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-gray-400 text-sm">💾 Storage Used:</span>
            <span className="text-white font-semibold text-sm">{formatSize(stats.totalSize)}</span>
          </div>
          <div className="flex-1 max-w-xs">
            <div className="flex justify-between text-xs text-gray-500 mb-1">
              <span>{formatSize(stats.totalSize)} used</span>
              <span>5 GB free tier</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-1.5">
              <div
                className="bg-blue-500 h-1.5 rounded-full transition-all"
                style={{
                  width: `${Math.min((stats.totalSize / (5 * 1024 * 1024 * 1024)) * 100, 100)}%`
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-8">

        {/* AI Search */}
        <div className="mb-8">
          <form onSubmit={handleSearch} className="flex gap-3">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (e.target.value === '') setSearchResults(null);
              }}
              placeholder="🔍 Search files using AI — try 'resume' or 'diabetes report'"
              className="flex-1 bg-gray-900 border border-gray-700 text-white px-5 py-3 rounded-xl focus:outline-none focus:border-blue-500 transition"
            />
            <button
              type="submit"
              disabled={searching}
              className="bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-xl font-semibold transition disabled:opacity-50"
            >
              {searching ? 'Searching...' : 'Search'}
            </button>
            {searchResults !== null && (
              <button
                type="button"
                onClick={() => { setSearchResults(null); setSearchQuery(''); }}
                className="bg-gray-700 hover:bg-gray-600 px-4 py-3 rounded-xl transition"
              >
                ✕
              </button>
            )}
          </form>
          {searchResults !== null && (
            <p className="text-gray-400 text-sm mt-2 ml-1">
              {searchResults.length} result{searchResults.length !== 1 ? 's' : ''} for "{searchQuery}"
            </p>
          )}
        </div>

        {/* Upload Area */}
        <div
          onDrop={handleDrop}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onClick={() => fileInputRef.current.click()}
          className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition mb-8
            ${dragOver
              ? 'border-blue-500 bg-blue-500/10'
              : 'border-gray-700 hover:border-gray-500 bg-gray-900'
            }`}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileInput}
            className="hidden"
            accept=".pdf,.txt,.doc,.docx,.png,.jpg,.jpeg,.gif"
          />
          {uploading ? (
            <div>
              <div className="text-3xl mb-2 animate-bounce">⏳</div>
              <p className="text-gray-400">Uploading and processing...</p>
            </div>
          ) : (
            <div>
              <div className="text-4xl mb-3">📤</div>
              <p className="text-white font-semibold">Drop file here or click to upload</p>
              <p className="text-gray-500 text-sm mt-1">PDF, TXT, DOC, Images up to 10MB</p>
            </div>
          )}
        </div>

        {/* Message */}
        {message && (
          <div className={`mb-6 px-4 py-3 rounded-lg text-sm ${
            message.startsWith('✅')
              ? 'bg-green-500/10 border border-green-500/30 text-green-400'
              : 'bg-red-500/10 border border-red-500/30 text-red-400'
          }`}>
            {message}
          </div>
        )}

        {/* Files List */}
        <div>
          <h2 className="text-lg font-semibold mb-4 text-gray-200">
            {searchResults !== null ? '🔍 Search Results' : '📁 Your Files'}
            <span className="text-gray-500 text-sm font-normal ml-2">
              ({displayFiles.length} {displayFiles.length === 1 ? 'file' : 'files'})
            </span>
          </h2>

          {displayFiles.length === 0 ? (
            <div className="text-center py-16 text-gray-600">
              <div className="text-5xl mb-4">📭</div>
              <p className="text-lg">
                {searchResults !== null ? 'No files match your search' : 'No files yet'}
              </p>
              <p className="text-sm mt-1">
                {searchResults === null && 'Upload your first file above'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {displayFiles.map((file) => (
                <div
                  key={file._id}
                  className="bg-gray-900 border border-gray-800 rounded-xl px-5 py-4 flex items-center gap-4 hover:border-gray-600 transition"
                >
                  <span className="text-3xl">{getFileIcon(file.mimeType)}</span>

                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-white truncate">{file.originalName}</p>
                    <p className="text-gray-500 text-xs mt-0.5">
                      {formatSize(file.size)} • {new Date(file.createdAt).toLocaleDateString()}
                      {file.score !== undefined && (
                        <span className="ml-2 text-blue-400">
                          Match: {Math.round(file.score * 100)}%
                        </span>
                      )}
                    </p>
                    {file.aiSummary && (
                      <p className="text-gray-400 text-xs mt-1 truncate">
                        💡 {file.aiSummary}
                      </p>
                    )}
                  </div>

                  <div className="flex gap-2 shrink-0">
                    <button
                      onClick={() => handlePreview(file)}
                      className="bg-gray-600/20 hover:bg-gray-600/40 text-gray-300 px-3 py-1.5 rounded-lg text-sm transition"
                    >
                      👁 Preview
                    </button>
                    <button
                      onClick={() => handleCopyLink(file._id)}
                      className="bg-green-600/20 hover:bg-green-600/40 text-green-400 px-3 py-1.5 rounded-lg text-sm transition"
                    >
                      {copiedId === file._id ? '✅ Copied!' : '🔗 Copy Link'}
                    </button>
                    <button
                      onClick={() => handleDownload(file._id)}
                      className="bg-blue-600/20 hover:bg-blue-600/40 text-blue-400 px-3 py-1.5 rounded-lg text-sm transition"
                    >
                      ⬇ Download
                    </button>
                    <button
                      onClick={() => handleDelete(file._id)}
                      className="bg-red-600/20 hover:bg-red-600/40 text-red-400 px-3 py-1.5 rounded-lg text-sm transition"
                    >
                      🗑 Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Preview Modal */}
      {preview && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
          onClick={() => setPreview(null)}
        >
          <div
            className="bg-gray-900 rounded-2xl p-4 max-w-3xl w-full max-h-screen overflow-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <p className="text-white font-medium truncate">{preview.name}</p>
              <button
                onClick={() => setPreview(null)}
                className="text-gray-400 hover:text-white text-xl ml-4"
              >
                ✕
              </button>
            </div>

            {preview.mimeType?.includes('image') ? (
              <img
                src={preview.url}
                alt={preview.name}
                className="w-full rounded-lg"
              />
            ) : preview.mimeType?.includes('pdf') ? (
              <iframe
                src={preview.url}
                title={preview.name}
                className="w-full rounded-lg"
                style={{ height: '70vh' }}
              />
            ) : (
              <div className="text-center py-12">
                <div className="text-5xl mb-4">📄</div>
                <p className="text-gray-400">Preview not available for this file type</p>
                <button
                  onClick={() => window.open(preview.url, '_blank')}
                  className="mt-4 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition"
                >
                  Download to view
                </button>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}