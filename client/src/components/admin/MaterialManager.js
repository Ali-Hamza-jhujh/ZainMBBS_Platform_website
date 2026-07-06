import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { FiFolder, FiFile, FiTrash2, FiEye, FiRefreshCw, FiDownload } from 'react-icons/fi';
import { motion, AnimatePresence } from 'framer-motion';
import PDFViewer from '../PDFViewer';

const MaterialManager = ({ refreshKey = 0 }) => {
  const [category, setCategory] = useState('mdcat');
  const [mbbsYear, setMbbsYear] = useState('1');
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [notes, setNotes] = useState([]);
  const [loadingSubjects, setLoadingSubjects] = useState(true);
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [previewNote, setPreviewNote] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const fetchSubjects = useCallback(async () => {
    setLoadingSubjects(true);
    try {
      const params = { category };
      if (category === 'mbbs') {
        params.mbbsYear = mbbsYear;
      }
      const { data } = await axios.get('/subjects', { params });
      setSubjects(data.subjects || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load subjects');
    } finally {
      setLoadingSubjects(false);
    }
  }, [category, mbbsYear, refreshKey]);

  useEffect(() => {
    fetchSubjects();
    setSelectedSubject(null);
    setNotes([]);
  }, [fetchSubjects]);

  const fetchNotes = async (subject) => {
    setLoadingNotes(true);
    setSelectedSubject(subject);
    try {
      const params = {
        category,
        subject: subject.name || subject.subject,
        limit: 100
      };
      if (category === 'mbbs') {
        params.mbbsYear = mbbsYear;
      }
      const { data } = await axios.get('/notes', { params });
      setNotes(data.notes || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load books');
    } finally {
      setLoadingNotes(false);
    }
  };

  const handleDownload = async (note) => {
    try {
      const { data } = await axios.get(`/notes/${note._id}/file`, {
        params: { download: 'true' },
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `${note.title.replace(/[^a-z0-9]/gi, '_')}.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
      toast.success('Download started');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to download book');
    }
  };

  const handleDelete = async (noteId) => {
    if (!window.confirm('Delete this book permanently?')) return;

    setDeletingId(noteId);
    try {
      const { data } = await axios.delete(`/notes/${noteId}`);
      toast.success(data.message || 'Book deleted');
      setNotes((prev) => prev.filter((n) => n._id !== noteId));
      fetchSubjects();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete book');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-card p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Resource Manager</h2>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-lg border-2 border-gray-200 overflow-hidden">
            <button
              type="button"
              onClick={() => setCategory('mdcat')}
              className={`px-4 py-2 text-sm font-semibold ${
                category === 'mdcat' ? 'bg-primary text-white' : 'bg-white text-gray-700'
              }`}
            >
              MDCAT
            </button>
            <button
              type="button"
              onClick={() => setCategory('mbbs')}
              className={`px-4 py-2 text-sm font-semibold ${
                category === 'mbbs' ? 'bg-purple text-white' : 'bg-white text-gray-700'
              }`}
            >
              MBBS
            </button>
          </div>
          {category === 'mbbs' && (
            <select
              value={mbbsYear}
              onChange={(e) => setMbbsYear(e.target.value)}
              className="px-3 py-2 border-2 border-gray-200 rounded-lg text-sm bg-white"
            >
              {[1, 2, 3, 4, 5].map((y) => (
                <option key={y} value={y}>{y}{y === 1 ? 'st' : y === 2 ? 'nd' : y === 3 ? 'rd' : 'th'} Year</option>
              ))}
            </select>
          )}
          <button
            onClick={fetchSubjects}
            className="p-2 border-2 border-gray-200 rounded-lg hover:bg-gray-50"
            title="Refresh"
          >
            <FiRefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <h3 className="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-3">Subject Folders</h3>
          {loadingSubjects ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
            </div>
          ) : subjects.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <FiFolder className="w-10 h-10 mx-auto mb-2 text-gray-400" />
              <p>No subjects yet. Add a book to create one.</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {subjects.map((subject) => (
                <button
                  key={subject._id}
                  onClick={() => fetchNotes(subject)}
                  className={`w-full flex items-center justify-between p-4 rounded-xl border-2 transition-all text-left ${
                    selectedSubject?._id === subject._id
                      ? 'border-primary bg-primary/5'
                      : 'border-gray-100 hover:border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <FiFolder className="w-5 h-5 text-primary" />
                    <span className="font-semibold text-gray-800">{subject.name || subject.subject}</span>
                  </div>
                  <span className="text-sm text-gray-500">{subject.count || 0} books</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <h3 className="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-3">
            {selectedSubject
              ? `Books in ${selectedSubject.name || selectedSubject.subject}`
              : 'Select a subject'}
          </h3>
          {!selectedSubject ? (
            <div className="text-center py-8 text-gray-500">
              <FiFile className="w-10 h-10 mx-auto mb-2 text-gray-400" />
              <p>Select a subject folder to view books</p>
            </div>
          ) : loadingNotes ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
            </div>
          ) : notes.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>No books in this subject yet</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {notes.map((note) => (
                <motion.div
                  key={note._id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center justify-between p-4 rounded-xl border border-gray-100 hover:bg-gray-50"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FiFile className="w-5 h-5 text-primary flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-800 truncate">{note.title}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(note.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => setPreviewNote(note)}
                      className="p-2 text-primary hover:bg-primary/10 rounded-lg"
                      title="Preview PDF"
                    >
                      <FiEye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDownload(note)}
                      className="p-2 text-green-600 hover:bg-green-50 rounded-lg"
                      title="Download PDF (Admin only)"
                    >
                      <FiDownload className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(note._id)}
                      disabled={deletingId === note._id}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg disabled:opacity-50"
                      title="Delete"
                    >
                      <FiTrash2 className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {previewNote && (
          <PDFViewer note={previewNote} onClose={() => setPreviewNote(null)} />
        )}
      </AnimatePresence>
    </div>
  );
};

export default MaterialManager;
