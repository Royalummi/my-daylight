import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DaylightState, initialState, loadState, saveState } from './daylight';

type DaylightContextValue = {
  data: DaylightState;
  ready: boolean;
  update: (mutator: (current: DaylightState) => DaylightState) => void;
};

const DaylightContext = createContext<DaylightContextValue | null>(null);

export function DaylightProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState(initialState);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    loadState().then((saved) => {
      if (alive) {
        setData(saved);
        setReady(true);
      }
    });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (ready) void saveState(data);
  }, [data, ready]);

  const update = useCallback((mutator: (current: DaylightState) => DaylightState) => {
    setData((current) => mutator(current));
  }, []);

  return <DaylightContext.Provider value={{ data, ready, update }}>{children}</DaylightContext.Provider>;
}

export function useDaylight() {
  const context = useContext(DaylightContext);
  if (!context) throw new Error('useDaylight must be used inside DaylightProvider');
  return context;
}
