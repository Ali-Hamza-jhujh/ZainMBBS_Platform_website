import React, { useEffect } from 'react';
import { FiX, FiMaximize2 } from 'react-icons/fi';
import { motion } from 'framer-motion';

const PDFViewer = ({ note, onClose }) => {
  useEffect(() => {
    // Disable right-click
    const handleContextMenu = (e) => {
      e.preventDefault();
      return false;
    };

    // Disable Ctrl+S (Save)
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'p')) {
        e.preventDefault();
        return false;
      }
    };

    // Disable print shortcut
    const handleBeforePrint = (e) => {
      e.preventDefault();
      return false;
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('beforeprint', handleBeforePrint);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('beforeprint', handleBeforePrint);
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex-1">
            <h2 className="text-xl font-bold text-gray-800 truncate">{note.title}</h2>
            <p className="text-sm text-gray-600 mt-1">{note.subject}</p>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <FiX className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* PDF Embed */}
        <div className="flex-1 overflow-hidden" onContextMenu={(e) => e.preventDefault()}>
          <iframe
            src={`${note.fileUrl}#toolbar=0&navpanes=0&scrollbar=1`}
            className="w-full h-full"
            title={note.title}
            style={{
              border: 'none',
              userSelect: 'none',
              WebkitUserSelect: 'none',
              MozUserSelect: 'none',
              msUserSelect: 'none'
            }}
          />
        </div>

        {/* Footer Warning */}
        <div className="p-3 bg-amber/10 border-t border-amber/20">
          <p className="text-sm text-amber text-center font-medium">
            🔒 This document is view-only. Download and print functions are disabled.
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default PDFViewer;