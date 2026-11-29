import { createBrowserRouter, Link, Outlet } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { FavoritesPage } from './favorites/favorites-page';
import { RunPage } from './run/run-page';
import { SearchPage } from './search/search-page';

function RootLayout() {
  return (
    <TooltipProvider>
      <Outlet />
      <Toaster richColors closeButton duration={8000} position="bottom-right" />
    </TooltipProvider>
  );
}

function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="font-mono text-xs uppercase tracking-widest text-accent">
        404
      </p>
      <h1 className="text-2xl font-semibold">This page does not exist</h1>
      <Button asChild variant="outline">
        <Link to="/">Back to the search</Link>
      </Button>
    </div>
  );
}

// Two pages: the search with its live run stream, then the map of a finished
// run. Both URLs survive a reload.
const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { index: true, element: <SearchPage /> },
      { path: 'runs/:id', element: <RunPage /> },
      { path: 'favorites', element: <FavoritesPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

export function App() {
  return <RouterProvider router={router} />;
}

export default App;
