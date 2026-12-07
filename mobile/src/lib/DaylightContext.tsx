import { createContext, useContext, useEffect, useRef, useState, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import type { Session } from '@supabase/supabase-js';
import { DaylightState, clearLegacyState, clearStateDirty, hasSavedState, initialState, isStateDirty, loadState, markStateDirty, parseDaylightState, restoreDeviceReminderData, saveState, stateForCloud } from './daylight';
import { supabase } from './supabase';

export type SyncStatus = 'loading' | 'device' | 'syncing' | 'synced' | 'offline';

type Snapshot = { ownerId: string | null; data: DaylightState; ready: boolean; cloudAvailable: boolean };
type CloudWrite = { userId: string; state: DaylightState };

async function drainCloudQueue(
  pending: MutableRefObject<CloudWrite | null>,
  running: MutableRefObject<boolean>,
  currentUser: MutableRefObject<string | null>,
  migrationUser: MutableRefObject<string | null>,
  setStatus: Dispatch<SetStateAction<SyncStatus>>,
) {
  if (running.current) return;
  running.current = true;
  try {
    while (pending.current) {
      const write = pending.current;
      pending.current = null;
      if (currentUser.current !== write.userId) continue;
      const { error } = await supabase.from('daylight_state').upsert(
        { user_id: write.userId, state: stateForCloud(write.state) },
        { onConflict: 'user_id' },
      );
      if (error) {
        if (currentUser.current === write.userId) setStatus('offline');
        break;
      }
      const queuedWrite = pending.current as CloudWrite | null;
      if (queuedWrite?.userId === write.userId) continue;
      await clearStateDirty(write.userId);
      if (migrationUser.current === write.userId) {
        await clearLegacyState();
        migrationUser.current = null;
      }
      if (currentUser.current === write.userId) setStatus('synced');
    }
  } finally {
    running.current = false;
    if (pending.current) void drainCloudQueue(pending, running, currentUser, migrationUser, setStatus);
  }
}

type DaylightContextValue = {
  data: DaylightState;
  ready: boolean;
  userId: string | null;
  syncStatus: SyncStatus;
  update: (mutator: (current: DaylightState) => DaylightState) => void;
};

const DaylightContext = createContext<DaylightContextValue | null>(null);

export function DaylightProvider({ children }: { children: React.ReactNode }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [identityReady, setIdentityReady] = useState(false);
  const [snapshot, setSnapshot] = useState<Snapshot>({ ownerId: null, data: initialState, ready: false, cloudAvailable: false });
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('loading');
  const userIdRef = useRef<string | null>(null);
  const pendingCloudWrite = useRef<CloudWrite | null>(null);
  const cloudWriteRunning = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const legacyMigrationUser = useRef<string | null>(null);

  useEffect(() => {
    let alive = true;
    const acceptSession = (session: Session | null) => {
      const nextUserId = session?.user.id ?? null;
      if (userIdRef.current !== nextUserId) {
        userIdRef.current = nextUserId;
        setUserId(nextUserId);
        setSnapshot({ ownerId: nextUserId, data: initialState, ready: false, cloudAvailable: false });
        pendingCloudWrite.current = null;
        legacyMigrationUser.current = null;
        setSyncStatus(nextUserId ? 'loading' : 'device');
      } else if (!nextUserId) {
        setSyncStatus('device');
      }
      setIdentityReady(true);
    };

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => acceptSession(session));
    void supabase.auth.getSession().then(({ data, error }) => {
      if (alive) acceptSession(error ? null : data.session);
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!identityReady) return;
    let alive = true;
    const ownerId = userId;
    void (async () => {
      if (!ownerId) {
        const localState = await loadState();
        if (alive && userIdRef.current === null) setSnapshot({ ownerId: null, data: localState, ready: true, cloudAvailable: false });
        return;
      }

      const [localState, hasLocalState, dirty] = await Promise.all([
        loadState(ownerId),
        hasSavedState(ownerId),
        isStateDirty(ownerId),
      ]);
      const { data: remoteRow, error } = await supabase
        .from('daylight_state')
        .select('state')
        .eq('user_id', ownerId)
        .maybeSingle();

      if (!alive || userIdRef.current !== ownerId) return;
      if (error) {
        setSyncStatus('offline');
        setSnapshot({ ownerId, data: hasLocalState ? localState : initialState, ready: true, cloudAvailable: false });
        return;
      }

      const remoteState = parseDaylightState(remoteRow?.state);
      let selectedState: DaylightState;
      if (remoteState && dirty) {
        selectedState = localState;
      } else if (remoteState) {
        selectedState = restoreDeviceReminderData(remoteState, localState);
      } else if (hasLocalState) {
        selectedState = localState;
      } else {
        const legacyState = await loadState();
        const hasLegacyState = await hasSavedState();
        selectedState = hasLegacyState ? legacyState : initialState;
        if (hasLegacyState) legacyMigrationUser.current = ownerId;
      }

      await saveState(selectedState, ownerId);
      if (alive && userIdRef.current === ownerId) {
        setSyncStatus(remoteState && !dirty ? 'synced' : 'syncing');
        setSnapshot({ ownerId, data: selectedState, ready: true, cloudAvailable: true });
      }
    })().catch(() => {
      if (alive && userIdRef.current === ownerId) {
        setSyncStatus(ownerId ? 'offline' : 'device');
        setSnapshot({ ownerId, data: initialState, ready: true, cloudAvailable: false });
      }
    });

    return () => { alive = false; };
  }, [identityReady, userId]);

  useEffect(() => {
    const ready = identityReady && snapshot.ready && snapshot.ownerId === userId;
    if (!ready) return;

    void saveState(snapshot.data, userId).catch(() => undefined);
    if (!userId) {
      return;
    }

    void markStateDirty(userId).catch(() => undefined);
    if (!snapshot.cloudAvailable) {
      return;
    }

    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      pendingCloudWrite.current = { userId, state: snapshot.data };
      void drainCloudQueue(pendingCloudWrite, cloudWriteRunning, userIdRef, legacyMigrationUser, setSyncStatus);
    }, 450);
    return () => { if (saveTimer.current) clearTimeout(saveTimer.current); };
  }, [identityReady, snapshot, userId]);

  useEffect(() => () => { if (saveTimer.current) clearTimeout(saveTimer.current); }, []);

  const update = (mutator: (current: DaylightState) => DaylightState) => {
    if (userIdRef.current) setSyncStatus('syncing');
    setSnapshot((current) => {
      if (!current.ready || current.ownerId !== userIdRef.current) return current;
      return { ...current, data: mutator(current.data) };
    });
  };

  const ready = identityReady && snapshot.ready && snapshot.ownerId === userId;
  return <DaylightContext.Provider value={{ data: snapshot.data, ready, userId, syncStatus, update }}>{children}</DaylightContext.Provider>;
}

export function useDaylight() {
  const context = useContext(DaylightContext);
  if (!context) throw new Error('useDaylight must be used inside DaylightProvider');
  return context;
}

