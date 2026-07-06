import React, { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import { FiX, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { motion } from 'framer-motion';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';

pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.js`;

const PDFViewer = ({ note, onClose }) => {
  const [numPages, setNumPages] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pdfData, setPdfData] = useState(null);

  useEffect(() => {
    if (!note?._id) return undefined;

    let cancelled = false;

    const loadPdf = async () => {
      setLoading(true);
      setLoadError(false);
      setPdfData(null);

      try {
        const { data } = await axios.get(`/notes/${note._id}/file`, {
          responseType: 'arraybuffer'
        });
        if (!cancelled) {
          setPdfData(data);
        }
      } catch {
        if (!cancelled) {
          setLoadError(true);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadPdf();
    return () => {
      cancelled = true;
    };
  }, [note?._id]);

  useEffect(() => {
    const handleContextMenu = (e) => {
      e.preventDefault();
      return false;
    };

    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'p')) {
        e.preventDefault();
        return false;
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Memoize the file prop so react-pdf's internal dequal check compares
  // a STABLE object reference, not a freshly-cloned ArrayBuffer on every
  // render. Only re-creates when pdfData itself actually changes.
  const pdfFile = useMemo(() => {
    if (!pdfData) return null;
    return { data: pdfData.slice(0) };
  }, [pdfData]);

  const onDocumentLoadSuccess = ({ numPages: total }) => {
    setNumPages(total);
    setPageNumber(1);
    setLoadError(false);
    setLoading(false);
  };

  const onDocumentLoadError = () => {
    setLoadError(true);
    setLoading(false);
  };

  const goToPrevPage = () => setPageNumber((p) => Math.max(1, p - 1));
  const goToNextPage = () => setPageNumber((p) => Math.min(numPages || 1, p + 1));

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
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-bold text-gray-800 truncate">{note.title}</h2>
            <p className="text-sm text-gray-600 mt-1">{note.subject}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <FiX className="w-6 h-6" />
          </button>
        </div>

        <div
          className="flex-1 overflow-auto bg-gray-100 flex items-start justify-center p-4 relative"
          onContextMenu={(e) => e.preventDefault()}
        >
          {loadError ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-6">
              <div className="text-5xl mb-4">📄</div>
              <p className="text-lg font-semibold text-red-600">Error: Unable to load document</p>
              <p className="text-sm text-gray-600 mt-2">
                The PDF could not be loaded. Please try again later or contact support.
              </p>
            </div>
          ) : (
            <>
              {loading && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
                </div>
              )}
              {pdfFile && (
                <Document
                  file={pdfFile}
                  onLoadSuccess={onDocumentLoadSuccess}
                  onLoadError={onDocumentLoadError}
                  loading=""
                  className="flex flex-col items-center"
                >
                  <Page
                    pageNumber={pageNumber}
                    width={Math.min(window.innerWidth * 0.85, 900)}
                    renderTextLayer={false}
                    renderAnnotationLayer={false}
                    className="shadow-lg"
                  />
                </Document>
              )}
            </>
          )}
        </div>

        {!loadError && numPages && (
          <div className="flex items-center justify-center gap-4 p-3 border-t bg-white">
            <button
              onClick={goToPrevPage}
              disabled={pageNumber <= 1}
              className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-40"
            >
              <FiChevronLeft className="w-5 h-5" />
            </button>
            <span className="text-sm font-medium text-gray-700">
              Page {pageNumber} of {numPages}
            </span>
            <button
              onClick={goToNextPage}
              disabled={pageNumber >= numPages}
              className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-40"
            >
              <FiChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}

        <div className="p-3 bg-amber/10 border-t border-amber/20">
          <p className="text-sm text-amber text-center font-medium">
            This document is view-only. Download and print functions are disabled.
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default PDFViewer;