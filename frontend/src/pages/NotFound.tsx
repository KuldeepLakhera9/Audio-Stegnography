import React from 'react';
import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';

export const NotFound: React.FC = () => {
  return (
    <div className="max-w-md mx-auto text-center py-20 px-4 space-y-6">
      <div className="w-16 h-16 rounded-2xl bg-dark-900 border border-slate-800 mx-auto flex items-center justify-center text-cyan-400 font-display font-bold text-2xl">
        404
      </div>
      <div>
        <h2 className="text-xl font-bold font-display text-white">Page Not Found</h2>
        <p className="text-xs text-slate-400 mt-1">The requested steganography dashboard view does not exist.</p>
      </div>
      <Link to="/" className="btn-primary text-xs py-2 px-4">
        <Home className="w-4 h-4" />
        <span>Return to Dashboard</span>
      </Link>
    </div>
  );
};
