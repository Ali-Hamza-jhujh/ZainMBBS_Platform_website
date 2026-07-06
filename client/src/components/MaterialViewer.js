import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FiX, FiChevronLeft, FiChevronRight, FiExternalLink } from 'react-icons/fi';
import { motion } from 'framer-motion';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';

pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

const FILE_LABELS = {
  pdf: 'PDF',
  epub: 'EPUB',
  doc: 'DOC',
  docx: 'DOCX',
  ppt: 'PPT',
  pptx: 'PPTX',
  txt: 'Text',
  image: 'Image',
  other: 'File'
};

const MaterialViewer = ({ note, onClose }) => {
  const [fileUrl, setFileUrl] = useState(null);
  const [textContent, setTextContent] = useState('');
  const [numPages, setNumPages] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fileType = note?.fileType || 'pdf';
  const label = FILE_LABELS[fileType] || 'File';

  useEffect(() => {
    const loadFile = async () => {
      try {
        const token = localStorage.getItem('token');
        const base = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
        const url = `${base}/notes/${note._id}/file`;

        if (fileType === 'txt') {
          const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
          if (!res.ok) throw new Error('Failed to load file');
          setTextContent(await res.text());
        } else if (fileType === 'image') {
          const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
          if (!res.ok) throw new Error('Failed to load image');
          const blob = await res.blob();
          setFileUrl(URL.createObjectURL(blob));
        }
        setLoading(false);
      } catch (err) {
        setError('Failed to load material');
        setLoading(false);
      }
    };

    loadFile();

    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && ['s', 'p', 'S', 'P'].includes(e.key)) {
        e.preventDefault();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [note._id, fileType]);

  useEffect(() => {
    return () => {
      if (fileUrl && fileType === 'image') URL.revokeObjectURL(fileUrl);
    };
  }, [fileUrl, fileType]);

  const openInNewTab = () => {
    const token = localStorage.getItem('token');
    const base = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
    window.open(`${base}/notes/${note._id}/file`, '_blank');
  };

  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center h-full">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary" />
        </div>
      );
    }

    if (error) {
      return <p className="text-center text-red-600 py-12">{error}</p>;
    }

    if (fileType === 'pdf') {
      return (
        <div className="flex flex-col items-center">
          <Document
            file={{
              url: `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/notes/${note._id}/file`,
              httpHeaders: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            }}
            onLoadSuccess={({ numPages: n }) => setNumPages(n)}
            loading={<div className="animate-spin rounded-full h-10 w-10 border-t-2 border-primary" />}
            error={<p className="text-red-600">Failed to load PDF</p>}
          >
            <Page pageNumber={pageNumber} width={Math.min(window.innerWidth - 80, 800)} />
          </Document>
          {numPages > 1 && (
            <div className="flex items-center gap-4 mt-4">
              <button
                disabled={pageNumber <= 1}
                onClick={() => setPageNumber((p) => p - 1)}
                className="p-2 rounded-lg bg-gray-100 disabled:opacity-40"
              >
                <FiChevronLeft />
              </button>
              <span className="text-sm text-gray-600">Page {pageNumber} of {numPages}</span>
              <button
                disabled={pageNumber >= numPages}
                onClick={() => setPageNumber((p) => p + 1)}
                className="p-2 rounded-lg bg-gray-100 disabled:opacity-40"
              >
                <FiChevronRight />
              </button>
            </div>
          )}
        </div>
      );
    }

    if (fileType === 'image') {
      return (
        <div className="flex justify-center p-4">
          <img
            src={fileUrl}
            alt={note.title}
            className="max-w-full max-h-[70vh] object-contain rounded-lg select-none"
            onContextMenu={(e) => e.preventDefault()}
          />
        </div>
      );
    }

    if (fileType === 'txt') {
      return (
        <pre className="p-6 text-sm text-gray-800 whitespace-pre-wrap font-mono max-h-[70vh] overflow-y-auto bg-gray-50 rounded-lg mx-4">
          {textContent}
        </pre>
      );
    }

    return (
      <div className="text-center py-16 px-6">
        <p className="text-gray-600 mb-4">
          This {label} file opens best in your browser or device reader.
        </p>
        <button
          onClick={openInNewTab}
          className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-xl font-semibold hover:bg-primary-dark"
        >
          <FiExternalLink /> Open {label}
        </button>
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/70 z-50 flex flex-col"
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="bg-white px-4 py-3 flex items-center justify-between shadow-md">
        <div>
          <h2 className="font-bold text-gray-800 truncate max-w-md">{note.title}</h2>
          <span className="text-xs text-gray-500">{label}</span>
        </div>
        <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
          <FiX className="w-6 h-6" />
        </button>
      </div>
      <div className="flex-1 overflow-auto bg-gray-100 py-6">{renderContent()}</div>
    </motion.div>
  );
};

export default MaterialViewer;
