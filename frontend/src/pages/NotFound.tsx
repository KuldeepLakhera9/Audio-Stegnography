import React from 'react';
import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import { useDocumentTitle } from '../lib/useDocumentTitle';

export const NotFound: React.FC = () => {
  useDocumentTitle('Page Not Found');
  return (
    <div className="max-w-md mx-auto text-center py-20 px-4 space-y-6">
      <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 shadow-card mx-auto flex items-center justify-center text-teal-700 font-display font-bold text-2xl">
        404
      </div>
      <div>
        <h1 className="text-xl font-bold font-display text-slate-900">Page Not Found</h1>
        <p className="text-xs text-slate-600 mt-1">The requested steganography dashboard view does not exist.</p>
      </div>
      <Link to="/" className="btn-primary text-xs py-2.5 px-5 inline-flex">
        <Home className="w-4 h-4" aria-hidden="true" />
        <span>Return to Overview</span>
      </Link>
    </div>
  );
};
