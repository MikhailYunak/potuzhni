import { useEffect, useState } from 'react';
import { TenderMapPage } from './map/tender-map-page';
import { SignalsPage } from './signals/signals-page';

export function App() {
  const [page, setPage] = useState(() =>
    window.location.hash === '#signals' ? 'signals' : 'map',
  );
  useEffect(() => {
    const update = () =>
      setPage(window.location.hash === '#signals' ? 'signals' : 'map');
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  return (
    <>
      <nav
        aria-label="Main navigation"
        className="fixed bottom-5 left-1/2 z-30 flex -translate-x-1/2 gap-1 rounded-full border border-border bg-card/95 p-1 shadow-lg backdrop-blur"
      >
        <a
          href="#map"
          aria-current={page === 'map' ? 'page' : undefined}
          className={`rounded-full px-5 py-2 text-sm ${page === 'map' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}
        >
          Tender map
        </a>
        <a
          href="#signals"
          aria-current={page === 'signals' ? 'page' : undefined}
          className={`rounded-full px-5 py-2 text-sm ${page === 'signals' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}
        >
          Early signals
        </a>
      </nav>
      {page === 'signals' ? (
        <div className="pb-24">
          <SignalsPage />
        </div>
      ) : (
        <TenderMapPage />
      )}
    </>
  );
}

export default App;
