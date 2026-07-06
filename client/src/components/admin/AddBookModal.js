import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { FiX, FiUpload, FiFile, FiPlus } from 'react-icons/fi';
import { motion } from 'framer-motion';

const AddBookModal = ({ onClose, onSuccess }) => {
  const [category, setCategory] = useState('mdcat');
  const [mbbsYear, setMbbsYear] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [showNewSubject, setShowNewSubject] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [subjects, setSubjects] = useState([]);
  const [loadingSubjects, setLoadingSubjects] = useState(false);
  const [creatingSubject, setCreatingSubject] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [bookFile, setBookFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [modalError, setModalError] = useState('');

  const fetchSubjects = useCallback(async () => {
    if (category === 'mbbs' && !mbbsYear) {
      setSubjects([]);
      return;
    }

    setLoadingSubjects(true);
    setModalError('');
    try {
      const params = { category };
      if (category === 'mbbs') {
        params.mbbsYear = mbbsYear;
      }
      const { data } = await axios.get('/subjects', { params });
      setSubjects(data.subjects || []);
    } catch (error) {
      const message =
        error.response?.data?.message || 'Failed to load subjects';
      setModalError(message);
      toast.error(message);
    } finally {
      setLoadingSubjects(false);
    }
  }, [category, mbbsYear]);

  useEffect(() => {
    fetchSubjects();
    setSubjectId('');
    setSubjectName('');
    setShowNewSubject(false);
    setNewSubjectName('');
  }, [fetchSubjects]);

  const handleCategoryChange = (newCategory) => {
    setCategory(newCategory);
    if (newCategory === 'mdcat') {
      setMbbsYear('');
    }
  };

  const handleSubjectSelect = (e) => {
    const value = e.target.value;
    if (value === '__new__') {
      setShowNewSubject(true);
      setSubjectId('');
      setSubjectName('');
      return;
    }
    setShowNewSubject(false);
    setNewSubjectName('');
    setSubjectId(value);
    const selected = subjects.find((s) => s._id === value);
    setSubjectName(selected?.name || selected?.subject || '');
  };

  const handleCreateSubject = async () => {
    if (!newSubjectName.trim()) {
      setModalError('Please enter a subject name');
      return;
    }
    if (category === 'mbbs' && !mbbsYear) {
      setModalError('Please select MBBS year before adding a subject');
      return;
    }

    setCreatingSubject(true);
    setModalError('');
    try {
      const payload = { name: newSubjectName.trim(), category };
      if (category === 'mbbs') {
        payload.mbbsYear = parseInt(mbbsYear);
      }
      const { data } = await axios.post('/subjects', payload);
      toast.success(data.message || 'Subject created');
      setSubjectId(data.subject._id);
      setSubjectName(data.subject.name);
      setShowNewSubject(false);
      setNewSubjectName('');
      await fetchSubjects();
    } catch (error) {
      const message =
        error.response?.data?.message || 'Failed to create subject';
      setModalError(message);
      toast.error(message);
    } finally {
      setCreatingSubject(false);
    }
  };

  const ALLOWED_TYPES = [
    'application/pdf',
    'application/epub+zip',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/plain',
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif'
  ];

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    if (!ALLOWED_TYPES.includes(selectedFile.type)) {
      setModalError('Unsupported file type. Allowed: PDF, EPUB, DOC, DOCX, PPT, PPTX, TXT, and images.');
      toast.error('Unsupported file type');
      return;
    }
    if (selectedFile.size > 50 * 1024 * 1024) {
      setModalError('File size must be less than 50MB');
      toast.error('File size must be less than 50MB');
      return;
    }
    setModalError('');
    setBookFile(selectedFile);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setModalError('');

    if (!bookFile) {
      setModalError('Please select a file');
      toast.error('Please select a file');
      return;
    }
    if (!subjectId && !subjectName) {
      setModalError('Please select or create a subject');
      toast.error('Please select or create a subject');
      return;
    }
    if (category === 'mbbs' && !mbbsYear) {
      setModalError('Please select MBBS year');
      toast.error('Please select MBBS year');
      return;
    }

    setUploading(true);
    try {
      const uploadData = new FormData();
      uploadData.append('file', bookFile);
      uploadData.append('title', title);
      uploadData.append('category', category);
      uploadData.append('description', description);
      uploadData.append('subjectId', subjectId);
      uploadData.append('subject', subjectName);

      if (category === 'mbbs') {
        uploadData.append('mbbsYear', mbbsYear);
      }

      const { data } = await axios.post('/notes', uploadData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      toast.success(data.message || 'Book uploaded successfully');
      onSuccess(data.note);
    } catch (error) {
      const message =
        error.response?.data?.errors?.[0]?.message ||
        error.response?.data?.message ||
        'Failed to upload book';
      setModalError(message);
      toast.error(message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-2xl font-bold text-gray-800">Add Book / Resource</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <FiX className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {modalError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
              {modalError}
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Category *</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleCategoryChange('mdcat')}
                className={`p-3 rounded-xl border-2 transition-all ${
                  category === 'mdcat'
                    ? 'border-primary bg-primary text-white'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                MDCAT
              </button>
              <button
                type="button"
                onClick={() => handleCategoryChange('mbbs')}
                className={`p-3 rounded-xl border-2 transition-all ${
                  category === 'mbbs'
                    ? 'border-purple bg-purple text-white'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                MBBS
              </button>
            </div>
          </div>

          {category === 'mbbs' && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">MBBS Year *</label>
              <select
                value={mbbsYear}
                onChange={(e) => setMbbsYear(e.target.value)}
                required
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-purple focus:ring-2 focus:ring-purple/20 transition-all outline-none bg-white"
              >
                <option value="">Select year...</option>
                <option value="1">1st Year</option>
                <option value="2">2nd Year</option>
                <option value="3">3rd Year</option>
                <option value="4">4th Year</option>
                <option value="5">5th Year</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Subject *</label>
            {category === 'mbbs' && !mbbsYear ? (
              <p className="text-sm text-gray-500">Select an MBBS year to load subjects</p>
            ) : (
              <>
                <select
                  value={showNewSubject ? '__new__' : subjectId}
                  onChange={handleSubjectSelect}
                  required={!showNewSubject}
                  disabled={loadingSubjects}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none bg-white"
                >
                  <option value="">
                    {loadingSubjects ? 'Loading subjects...' : 'Select a subject...'}
                  </option>
                  {subjects.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name || s.subject}
                    </option>
                  ))}
                  <option value="__new__">+ Add New Subject</option>
                </select>

                {showNewSubject && (
                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={newSubjectName}
                      onChange={(e) => setNewSubjectName(e.target.value)}
                      placeholder="Enter new subject name"
                      className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleCreateSubject}
                      disabled={creatingSubject}
                      className="px-4 py-3 bg-primary text-white rounded-xl font-semibold hover:bg-primary-dark transition-all disabled:opacity-50 flex items-center gap-2"
                    >
                      <FiPlus className="w-4 h-4" />
                      {creatingSubject ? 'Adding...' : 'Add'}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength="200"
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none"
              placeholder="Enter book title"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Description (Optional)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows="3"
              maxLength="500"
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all outline-none resize-none"
              placeholder="Brief description"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Book / Material File *</label>
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-primary transition-colors">
              <input
                type="file"
                accept=".pdf,.epub,.doc,.docx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.webp,.gif"
                onChange={handleFileChange}
                className="hidden"
                id="book-file-upload"
              />
              <label htmlFor="book-file-upload" className="cursor-pointer">
                {bookFile ? (
                  <div className="flex items-center justify-center space-x-3">
                    <FiFile className="w-8 h-8 text-primary" />
                    <div className="text-left">
                      <p className="font-semibold text-gray-800">{bookFile.name}</p>
                      <p className="text-sm text-gray-600">{(bookFile.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                  </div>
                ) : (
                  <div>
                    <FiUpload className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-700 font-medium">Click to upload file</p>
                    <p className="text-xs text-gray-500 mt-1">PDF, EPUB, DOC, DOCX, PPT, PPTX, TXT, images — max 50MB</p>
                    <p className="text-sm text-gray-500 mt-1">Maximum file size: 50MB</p>
                  </div>
                )}
              </label>
            </div>
          </div>

          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 border-2 border-gray-200 rounded-xl font-semibold text-gray-700 hover:bg-gray-50 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading || (category === 'mbbs' && !mbbsYear)}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-primary to-primary-dark text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {uploading ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white mr-2"></div>
                  Uploading...
                </div>
              ) : (
                'Upload Book'
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export default AddBookModal;
