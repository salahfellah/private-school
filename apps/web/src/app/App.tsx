import { QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { ToastHost } from '../components/ui';
import { queryClient } from '../lib/queryClient';
import { usePrefs, applyPrefsToDocument } from '../stores/prefs';
import { router } from './router';

export function App() {
  const prefs = usePrefs();
  useEffect(() => {
    applyPrefsToDocument(prefs);
  }, [prefs.theme, prefs.accent, prefs.density, prefs.radius, prefs.lang]);

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <ToastHost />
    </QueryClientProvider>
  );
}
