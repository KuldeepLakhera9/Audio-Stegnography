import React, { useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { Landing } from './pages/Landing';
import { Encode } from './pages/Encode';
import { Decode } from './pages/Decode';
import { Compare } from './pages/Compare';
import { Insights } from './pages/Insights';
import { NotFound } from './pages/NotFound';
import { useStegoStore } from './store/useStegoStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const AppShell: React.FC = () => {
  const { currentJobId, latestResult, selectAndLoadJob } = useStegoStore();
  const hydratedRef = useRef(false);

  useEffect(() => {
    if (!hydratedRef.current) {
      hydratedRef.current = true;
      if (currentJobId && (!latestResult || latestResult.jobId !== currentJobId)) {
        selectAndLoadJob(currentJobId);
      }
    }
  }, [currentJobId, latestResult, selectAndLoadJob]);

  return (
    <div className="flex flex-col min-h-screen text-slate-900">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/encode" element={<Encode />} />
          <Route path="/decode" element={<Decode />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="/insights" element={<Insights />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </QueryClientProvider>
  );
};

export default App;
