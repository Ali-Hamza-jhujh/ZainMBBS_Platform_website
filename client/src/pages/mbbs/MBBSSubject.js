import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FiArrowLeft, FiSearch, FiEye } from 'react-icons/fi';
import { motion, AnimatePresence } from 'framer-motion';
import MaterialViewer from '../../components/MaterialViewer';
import MBBSSidebar from '../../components/MBBSSidebar';
import { useAuth } from '../../context/AuthContext';

const MBBSSubject = () => {
  const { yearNumber, subjectName } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [notes, setNotes] = useState([]);
  const [filteredNotes, setFilteredNotes] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNote, setSelectedNote] = useState(null);
  const [loading, setLoading] = useState(true);
  const userYear = user?.mbbsYear || 1;

  useEffect(() => {
    if (parseInt(yearNumber, 10) !== userYear) {
      navigate(`/mbbs/year/${userYear}/subject/${encodeURIComponent(subjectName)}`, { replace: true });
    }
  }, [yearNumber, userYear, subjectName, navigate]);

  useEffect(() => {
    fetchNotes();
  }, [yearNumber, subjectName]);

  useEffect(() => {
    if (searchQuery) {
      const filtered = notes.filter(note =>
        note.title.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredNotes(filtered);
    } else {
      setFilteredNotes(notes);
    }
  }, [searchQuery, notes]);

  const fetchNotes = async () => {
    try {
      const { data } = await axios.get('/notes', {
        params: {
          category: 'mbbs',
          mbbsYear: yearNumber,
          subject: subjectName
        }
      });
      setNotes(data.notes);
      setFilteredNotes(data.notes);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching notes:', error);
      setLoading(false);
    }
  };

  const openNote = (note) => {
    setSelectedNote(note);
  };

  const closeViewer = () => {
    setSelectedNote(null);
  };

  const getYearName = (year) => {
    const names = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year'];
    return names[year - 1];
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-purple"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <MBBSSidebar userYear={userYear} />

      {/* Main Content */}
      <div className="flex-1">
        {/* Header */}
        <div className="bg-white shadow-sm border-b">
          <div className="px-8 py-6">
            <div className="flex items-center space-x-4 mb-4">
              <button
                onClick={() => navigate('/mbbs/dashboard')}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <FiArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <div className="flex items-center space-x-3">
                  <h1 className="text-2xl font-bold text-gray-800">{subjectName}</h1>
                  <span className="px-3 py-1 bg-purple/10 text-purple text-sm font-semibold rounded-full">
                    {getYearName(parseInt(yearNumber))}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mt-1">{filteredNotes.length} notes available</p>
              </div>
            </div>

            {/* Search Bar */}
            <div className="relative">
              <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notes by title..."
                className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:border-purple focus:ring-2 focus:ring-purple/20 transition-all outline-none"
              />
            </div>
          </div>
        </div>

        {/* Notes List */}
        <div className="p-8">
          {filteredNotes.length === 0 ? (
            <div className="bg-white rounded-xl shadow-card p-12 text-center">
              <div className="text-6xl mb-4">📚</div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">No notes found</h3>
              <p className="text-gray-600">
                {searchQuery ? 'Try a different search term' : 'Notes will be added soon'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredNotes.map((note, index) => (
                <motion.div
                  key={note._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 * index }}
                  onClick={() => openNote(note)}
                  className="bg-white rounded-xl shadow-card p-6 cursor-pointer hover:shadow-lg transition-all group"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 bg-purple/10 rounded-lg flex items-center justify-center">
                      <span className="text-2xl">📄</span>
                    </div>
                    <span className="px-3 py-1 bg-purple/10 text-purple text-xs font-semibold rounded-full uppercase">
                      {note.fileType || 'pdf'}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-gray-800 mb-2 line-clamp-2 group-hover:text-purple transition-colors">
                    {note.title}
                  </h3>
                  {note.description && (
                    <p className="text-sm text-gray-600 mb-4 line-clamp-2">{note.description}</p>
                  )}
                  <div className="flex items-center justify-between text-sm text-gray-500">
                    <div className="flex items-center space-x-1">
                      <FiEye className="w-4 h-4" />
                      <span>{note.views || 0} views</span>
                    </div>
                    <span>{new Date(note.createdAt).toLocaleDateString()}</span>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* PDF Viewer Modal */}
      <AnimatePresence>
        {selectedNote && (
          <MaterialViewer note={selectedNote} onClose={closeViewer} />
        )}
      </AnimatePresence>
    </div>
  );
};

export default MBBSSubject;