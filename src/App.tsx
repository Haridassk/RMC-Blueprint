import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  BarChart3,
  Beaker,
  ClipboardList,
  Cloud,
  CloudOff,
  HardDrive,
  Layers,
  LogIn,
  LogOut,
  Menu,
  Plus,
  Printer,
  SlidersHorizontal,
  Table2,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { BrandLogo } from './components/BrandLogo';
import { ConfirmModal } from './components/ConfirmModal';
import { CustomFormatModal } from './components/CustomFormatModal';
import { EntryModal } from './components/EntryModal';
import { ManageEntriesModal } from './components/ManageEntriesModal';
import { OverviewSection } from './components/OverviewSection';
import { SieveAnalysisSection } from './components/SieveAnalysisSection';
import { StorageExcelModal } from './components/StorageExcelModal';
import { TeamAccessModal } from './components/TeamAccessModal';
import { TestModuleCard } from './components/TestModuleCard';
import {
  DEFAULT_SUPER_ADMINS,
  DEFAULT_TEAM_ROSTER,
  generateSampleEntries,
  PLANTS,
  STANDARD_FORMATS,
} from './data/formats';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutFirebase,
} from './firebase';
import type {
  NavSection,
  PlantFilter,
  PlantName,
  QcEntry,
  TestFormat,
  UserAccess,
} from './types/quality';
import {
  computeKpis,
  computeLocationStats,
  computeMonthlyMetrics,
  filterEntries,
  formatMonthLabel,
} from './utils/analytics';
import {
  downloadJsonFile,
  exportWorkbookToExcel,
  parseWorkbookFromExcel,
} from './utils/excel';

const LS_ENTRIES_KEY = 'concrete_oem_qc_entries_v1';
const LS_FORMATS_KEY = 'concrete_oem_qc_custom_formats_v1';
const LS_ROSTER_KEY = 'concrete_oem_qc_roster_v1';

interface ToastItem {
  id: number;
  message: string;
  tone: 'success' | 'error' | 'info';
}

function loadInitialEntries(): QcEntry[] {
  try {
    const raw = localStorage.getItem(LS_ENTRIES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as QcEntry[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore corrupted local storage
  }
  const seeded = generateSampleEntries();
  try {
    localStorage.setItem(LS_ENTRIES_KEY, JSON.stringify(seeded));
  } catch {
    // ignore storage quota errors
  }
  return seeded;
}

function loadInitialCustomFormats(): TestFormat[] {
  try {
    const raw = localStorage.getItem(LS_FORMATS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as TestFormat[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

function loadInitialRoster(): UserAccess[] {
  try {
    const raw = localStorage.getItem(LS_ROSTER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as UserAccess[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return DEFAULT_TEAM_ROSTER;
}

export default function App() {
  // Core domain state
  const [entries, setEntries] = useState<QcEntry[]>(loadInitialEntries);
  const [customFormats, setCustomFormats] = useState<TestFormat[]>(loadInitialCustomFormats);
  const [roster, setRoster] = useState<UserAccess[]>(loadInitialRoster);

  // Firebase Auth state
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [firestoreFatalError, setFirestoreFatalError] = useState<Error | null>(null);

  if (firestoreFatalError) {
    throw firestoreFatalError;
  }

  // Active role profile (defaults to Super Admin so full dashboard is immediately accessible)
  const [activeProfile, setActiveProfile] = useState<UserAccess>(DEFAULT_TEAM_ROSTER[0]);

  // Navigation & Global Filters
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [plantFilter, setPlantFilter] = useState<PlantFilter>('All');
  const [monthFilter, setMonthFilter] = useState<string>('All');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Modals
  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<QcEntry | null>(null);
  const [presetFormatId, setPresetFormatId] = useState<string | null>(null);
  const [presetValues, setPresetValues] = useState<Record<string, string>>({});
  const [manageModalOpen, setManageModalOpen] = useState(false);
  const [customFormatModalOpen, setCustomFormatModalOpen] = useState(false);
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [storageModalOpen, setStorageModalOpen] = useState(false);

  // Confirm Dialog
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    onConfirm: () => void;
  }>({ open: false, title: '', message: '', onConfirm: () => {} });

  // Local File System Access handle & Toasts
  const localFileHandleRef = useRef<FileSystemFileHandle | null>(null);
  const [localFileLinked, setLocalFileLinked] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const addToast = useCallback((message: string, tone: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  // Persist local workspace cache whenever state changes (when not purely cloud-driven)
  useEffect(() => {
    try {
      localStorage.setItem(LS_ENTRIES_KEY, JSON.stringify(entries));
    } catch {
      // ignore
    }
  }, [entries]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_FORMATS_KEY, JSON.stringify(customFormats));
    } catch {
      // ignore
    }
  }, [customFormats]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_ROSTER_KEY, JSON.stringify(roster));
    } catch {
      // ignore
    }
  }, [roster]);

  const syncLinkedFile = useCallback(
    async (nextEntries: QcEntry[], nextFormats: TestFormat[], nextRoster: UserAccess[]) => {
      const handle = localFileHandleRef.current;
      if (!handle) return;
      try {
        const writable = await handle.createWritable();
        await writable.write(
          JSON.stringify(
            {
              exportedAt: new Date().toISOString(),
              app: 'Concrete OEM Monthly Quality Dashboard',
              entries: nextEntries,
              customFormats: nextFormats,
              roster: nextRoster,
            },
            null,
            2
          )
        );
        await writable.close();
      } catch {
        // ignore permission loss on local file handle
      }
    },
    []
  );

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user?.email) {
        const emailLower = user.email.toLowerCase();
        const isBootstrap = DEFAULT_SUPER_ADMINS.includes(emailLower);
        setActiveProfile({
          id: user.uid,
          name: user.displayName || user.email.split('@')[0],
          email: user.email,
          plant: isBootstrap ? 'All' : 'All',
          role: isBootstrap ? 'Super Admin' : 'Plant Engineer',
          active: true,
        });
      }
    });
    return () => unsub();
  }, []);

  // Attach Firestore real-time listeners ONLY when auth is ready and user is authenticated
  useEffect(() => {
    if (!authReady || !firebaseUser) return;

    const emailLower = (firebaseUser.email || '').toLowerCase();
    const isBootstrap = DEFAULT_SUPER_ADMINS.includes(emailLower);

    const entriesQuery = isBootstrap
      ? collection(db, 'qc_entries')
      : query(collection(db, 'qc_entries'), where('ownerId', '==', firebaseUser.uid));

    const unsubEntries = onSnapshot(
      entriesQuery,
      (snap) => {
        const cloudRows: QcEntry[] = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            date: String(raw.date || ''),
            month: String(raw.month || ''),
            plant: (raw.plant as PlantName) || 'Hoskote',
            testType: String(raw.testType || 'production'),
            data: (raw.data as Record<string, string | number>) || {},
            createdBy: String(raw.createdBy || ''),
            ownerId: String(raw.ownerId || ''),
            isSample: Boolean(raw.isSample),
          };
        });
        cloudRows.sort((a, b) => b.date.localeCompare(a.date));
        if (cloudRows.length > 0) {
          setEntries(cloudRows);
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'qc_entries');
        } catch (wrapped) {
          setFirestoreFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );

    const formatsQuery = isBootstrap
      ? collection(db, 'qc_custom_formats')
      : query(collection(db, 'qc_custom_formats'), where('ownerId', '==', firebaseUser.uid));

    const unsubFormats = onSnapshot(
      formatsQuery,
      (snap) => {
        const cloudFormats: TestFormat[] = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            title: String(raw.title || ''),
            sheetName: String(raw.sheetName || d.id),
            section: 'custom',
            isCode: String(raw.isCode || 'Custom'),
            chartType: (raw.chartType as 'bar' | 'line' | 'pie') || 'bar',
            fields: Array.isArray(raw.fields) ? raw.fields : [],
            isCustom: true,
          };
        });
        if (cloudFormats.length > 0) {
          setCustomFormats(cloudFormats);
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'qc_custom_formats');
        } catch (wrapped) {
          setFirestoreFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );

    return () => {
      unsubEntries();
      unsubFormats();
    };
  }, [authReady, firebaseUser]);

  // Derived collections & analytics
  const allFormats = useMemo(
    () => [...STANDARD_FORMATS, ...customFormats],
    [customFormats]
  );

  const effectivePlantFilter: PlantFilter =
    activeProfile.role === 'Super Admin' ? plantFilter : activeProfile.plant;

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    entries.forEach((e) => {
      if (e.month) set.add(e.month);
    });
    return Array.from(set).sort().reverse();
  }, [entries]);

  const filteredEntries = useMemo(
    () => filterEntries(entries, effectivePlantFilter, monthFilter, false),
    [entries, effectivePlantFilter, monthFilter]
  );

  const filteredAllMonths = useMemo(
    () => filterEntries(entries, effectivePlantFilter, monthFilter, true),
    [entries, effectivePlantFilter, monthFilter]
  );

  const kpis = useMemo(
    () => computeKpis(filteredEntries, allFormats.length),
    [filteredEntries, allFormats.length]
  );

  const visiblePlants = useMemo<PlantName[]>(
    () => (effectivePlantFilter === 'All' ? PLANTS : [effectivePlantFilter]),
    [effectivePlantFilter]
  );

  const locationStats = useMemo(
    () => computeLocationStats(filteredEntries, visiblePlants),
    [filteredEntries, visiblePlants]
  );

  const monthlyMetrics = useMemo(
    () => computeMonthlyMetrics(filteredAllMonths),
    [filteredAllMonths]
  );

  const sampleCount = useMemo(
    () => entries.filter((e) => e.isSample).length,
    [entries]
  );

  const scopeSubtitle = `${
    effectivePlantFilter === 'All' ? 'All 5 Plants' : `${effectivePlantFilter} Plant`
  } · ${monthFilter === 'All' ? 'All Logged Months' : formatMonthLabel(monthFilter)}`;

  // CRUD Handlers
  const openAddEntry = (formatId: string | null = null, preset: Record<string, string> = {}) => {
    setEditingEntry(null);
    setPresetFormatId(formatId);
    setPresetValues(preset);
    setEntryModalOpen(true);
  };

  const openEditEntry = (entry: QcEntry) => {
    if (activeProfile.role !== 'Super Admin' && entry.plant !== activeProfile.plant) {
      addToast('Plant Engineers can only edit entries for their assigned plant.', 'error');
      return;
    }
    setEditingEntry(entry);
    setPresetFormatId(null);
    setPresetValues({});
    setEntryModalOpen(true);
  };

  const handleSaveEntry = async (payload: {
    id?: string;
    date: string;
    plant: PlantName;
    testType: string;
    data: Record<string, string | number>;
  }) => {
    const entryId = payload.id || `qc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const month = payload.date.slice(0, 7);
    const record: QcEntry = {
      id: entryId,
      date: payload.date,
      month,
      plant: payload.plant,
      testType: payload.testType,
      data: payload.data,
      createdBy: firebaseUser?.email || activeProfile.email,
      ownerId: firebaseUser?.uid || activeProfile.id,
      updatedAt: new Date().toISOString(),
      isSample: false,
    };

    if (firebaseUser) {
      const docRef = doc(db, 'qc_entries', entryId);
      try {
        if (payload.id) {
          await updateDoc(docRef, {
            date: record.date,
            month: record.month,
            plant: record.plant,
            data: record.data,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(docRef, {
            date: record.date,
            month: record.month,
            plant: record.plant,
            testType: record.testType,
            data: record.data,
            ownerId: firebaseUser.uid,
            createdBy: (firebaseUser.email || activeProfile.email).slice(0, 160),
            isSample: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(
          err,
          payload.id ? OperationType.UPDATE : OperationType.CREATE,
          `qc_entries/${entryId}`
        );
      }
    }

    setEntries((prev) => {
      const next = payload.id
        ? prev.map((e) => (e.id === payload.id ? record : e))
        : [record, ...prev];
      next.sort((a, b) => b.date.localeCompare(a.date));
      void syncLinkedFile(next, customFormats, roster);
      return next;
    });

    addToast(
      payload.id
        ? 'Quality entry updated and charts recalculated.'
        : 'Daily quality entry saved.',
      'success'
    );
  };

  const requestDeleteEntry = (entry: QcEntry) => {
    setConfirmState({
      open: true,
      title: 'Delete Quality Entry',
      message: `Permanently delete this ${entry.plant} entry dated ${entry.date}? All charts and monthly totals will recalculate immediately.`,
      confirmLabel: 'Delete Entry',
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        if (firebaseUser) {
          try {
            await deleteDoc(doc(db, 'qc_entries', entry.id));
          } catch (err) {
            handleFirestoreError(err, OperationType.DELETE, `qc_entries/${entry.id}`);
          }
        }
        setEntries((prev) => {
          const next = prev.filter((e) => e.id !== entry.id);
          void syncLinkedFile(next, customFormats, roster);
          return next;
        });
        addToast('Entry deleted.', 'success');
      },
    });
  };

  const handleCreateCustomFormat = async (format: TestFormat) => {
    if (firebaseUser) {
      const docRef = doc(db, 'qc_custom_formats', format.id);
      try {
        await setDoc(docRef, {
          title: format.title.slice(0, 100),
          sheetName: format.sheetName.slice(0, 31),
          section: 'custom',
          isCode: format.isCode.slice(0, 60),
          chartType: format.chartType,
          fields: format.fields.slice(0, 15),
          ownerId: firebaseUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `qc_custom_formats/${format.id}`);
      }
    }
    setCustomFormats((prev) => {
      const next = [...prev, format];
      void syncLinkedFile(entries, next, roster);
      return next;
    });
    setActiveSection('custom');
    addToast(`Custom test format "${format.title}" created.`, 'success');
  };

  const handleDeleteCustomFormat = (formatId: string) => {
    setConfirmState({
      open: true,
      title: 'Remove Custom Format',
      message: 'Remove this custom test format from the dashboard?',
      confirmLabel: 'Remove',
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        if (firebaseUser) {
          try {
            await deleteDoc(doc(db, 'qc_custom_formats', formatId));
          } catch (err) {
            handleFirestoreError(err, OperationType.DELETE, `qc_custom_formats/${formatId}`);
          }
        }
        setCustomFormats((prev) => {
          const next = prev.filter((f) => f.id !== formatId);
          void syncLinkedFile(entries, next, roster);
          return next;
        });
        addToast('Custom test format removed.', 'info');
      },
    });
  };

  // Team Access Handlers
  const handleAddUser = async (user: Omit<UserAccess, 'id'>) => {
    const id = user.email.replace(/[^a-z0-9]/gi, '_').slice(0, 100);
    const full: UserAccess = { id, ...user };
    if (firebaseUser) {
      try {
        await setDoc(doc(db, 'qc_user_access', id), {
          ...user,
          ownerId: firebaseUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `qc_user_access/${id}`);
      }
    }
    setRoster((prev) => {
      const next = [...prev.filter((u) => u.email !== user.email), full];
      void syncLinkedFile(entries, customFormats, next);
      return next;
    });
    addToast(`Access granted to ${user.email} (${user.plant}).`, 'success');
  };

  const handleRevokeUser = (id: string) => {
    setConfirmState({
      open: true,
      title: 'Revoke Access',
      message: 'Remove this engineer from the authorized plant roster?',
      confirmLabel: 'Revoke Access',
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        if (firebaseUser) {
          try {
            await deleteDoc(doc(db, 'qc_user_access', id));
          } catch (err) {
            handleFirestoreError(err, OperationType.DELETE, `qc_user_access/${id}`);
          }
        }
        setRoster((prev) => prev.filter((u) => u.id !== id));
        addToast('Team member access revoked.', 'info');
      },
    });
  };

  // Storage, Excel & Sample Data Handlers
  const handleLinkLocalFile = async () => {
    const picker = (window as unknown as {
      showSaveFilePicker?: (opts: unknown) => Promise<FileSystemFileHandle>;
    }).showSaveFilePicker;
    if (!picker) {
      downloadJsonFile(
        { exportedAt: new Date().toISOString(), entries, customFormats, roster },
        `Concrete_OEM_QC_Backup_${new Date().toISOString().slice(0, 10)}.json`
      );
      addToast('Direct file picker unavailable in iframe — downloaded JSON backup.', 'info');
      return;
    }
    try {
      const handle = await picker({
        suggestedName: 'Concrete_OEM_QC_System_Storage.json',
        types: [{ description: 'JSON Database File', accept: { 'application/json': ['.json'] } }],
      });
      localFileHandleRef.current = handle;
      setLocalFileLinked(true);
      await syncLinkedFile(entries, customFormats, roster);
      addToast('Local system storage file linked and synced.', 'success');
    } catch {
      // user cancelled picker
    }
  };

  const handleImportJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(String(e.target?.result || '{}')) as { entries?: QcEntry[] };
        const incoming = Array.isArray(parsed.entries) ? parsed.entries : [];
        if (!incoming.length) {
          addToast('No entries found in JSON file.', 'error');
          return;
        }
        setEntries((prev) => {
          const next = [...incoming, ...prev];
          next.sort((a, b) => b.date.localeCompare(a.date));
          return next;
        });
        addToast(`Restored ${incoming.length} entries from JSON backup.`, 'success');
        setStorageModalOpen(false);
      } catch {
        addToast('Invalid JSON backup file.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleImportExcel = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const buf = e.target?.result as ArrayBuffer;
        const parsed = parseWorkbookFromExcel(
          buf,
          allFormats,
          effectivePlantFilter,
          firebaseUser?.email || activeProfile.email
        );
        if (!parsed.length) {
          addToast('No matching Concrete OEM test sheets found in workbook.', 'error');
          return;
        }
        const stamped: QcEntry[] = parsed.map((p, idx) => ({
          ...p,
          id: `xls_${Date.now()}_${idx}`,
        }));
        setEntries((prev) => {
          const next = [...stamped, ...prev];
          next.sort((a, b) => b.date.localeCompare(a.date));
          return next;
        });
        addToast(`Imported ${stamped.length} entries from Excel workbook.`, 'success');
        setStorageModalOpen(false);
      } catch {
        addToast('Failed to parse Excel workbook.', 'error');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleLoadSampleData = () => {
    const seeded = generateSampleEntries(firebaseUser?.email || activeProfile.email);
    setEntries((prev) => {
      const nonSample = prev.filter((e) => !e.isSample);
      const next = [...nonSample, ...seeded].sort((a, b) => b.date.localeCompare(a.date));
      return next;
    });
    setStorageModalOpen(false);
    addToast(`Loaded ${seeded.length} multi-month sample entries across 5 plants.`, 'success');
  };

  const handleClearSampleData = () => {
    setConfirmState({
      open: true,
      title: 'Clear Sample Data',
      message: `Remove all ${sampleCount} sample entries? Your own logged daily entries will remain intact.`,
      confirmLabel: 'Clear Sample Data',
      onConfirm: () => {
        setConfirmState((s) => ({ ...s, open: false }));
        setEntries((prev) => prev.filter((e) => !e.isSample));
        setStorageModalOpen(false);
        addToast('Sample records cleared.', 'info');
      },
    });
  };

  const handleGoogleSignIn = async () => {
    try {
      const user = await signInWithGoogle();
      addToast(`Signed in as ${user.email}. Cloud sync active.`, 'success');
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : 'Google Sign-In was cancelled or failed.',
        'error'
      );
    }
  };

  const handleGoogleSignOut = async () => {
    try {
      await signOutFirebase();
      setActiveProfile(DEFAULT_TEAM_ROSTER[0]);
      addToast('Signed out of Firebase Cloud Sync.', 'info');
    } catch {
      addToast('Sign out failed.', 'error');
    }
  };

  const navItems: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }>; count?: number }[] = [
    { id: 'overview', label: 'Overview & Trends', icon: BarChart3 },
    { id: 'sieve', label: 'Sieve Analysis (IS 383)', icon: Layers },
    { id: 'aggregates', label: 'Aggregate Physical', icon: Wrench },
    { id: 'binders', label: 'Binders & Admixtures', icon: Beaker },
    { id: 'operations', label: 'Operations & Incidents', icon: ClipboardList },
    { id: 'custom', label: 'Custom Formats', icon: SlidersHorizontal, count: customFormats.length },
  ];

  const sectionTitleMap: Record<NavSection, string> = {
    overview: 'Overview & Monthly Trends',
    sieve: 'Sieve Analysis (IS 383)',
    aggregates: 'Aggregate Physical Tests',
    binders: 'Binders, Water & Admixtures',
    operations: 'Operations, Trials & Incidents',
    custom: 'Custom Quality Test Formats',
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* LEFT SIDEBAR NAVIGATION (256px Desktop Sticky, Slide-over Mobile) */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 shrink-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Block */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo compact />
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-slate-900 tracking-tight truncate">
                Concrete OEM
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                Monthly Quality Portal
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-800 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Dashboard sections" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <div className="px-2.5 pb-1.5 text-[11px] font-semibold text-slate-400">
            Quality Analytics
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSection(item.id);
                  setMobileNavOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-brand-600' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.count !== undefined && item.count > 0 && (
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-5 px-2.5 pb-1.5 text-[11px] font-semibold text-slate-400">
            Data & Administration
          </div>
          <button
            type="button"
            onClick={() => {
              setManageModalOpen(true);
              setMobileNavOpen(false);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 rounded-lg transition-colors whitespace-nowrap"
          >
            <Table2 className="w-4 h-4 text-slate-400 shrink-0" />
            Manage All Entries
          </button>

          {activeProfile.role === 'Super Admin' && (
            <button
              type="button"
              onClick={() => {
                setCustomFormatModalOpen(true);
                setMobileNavOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 rounded-lg transition-colors whitespace-nowrap"
            >
              <SlidersHorizontal className="w-4 h-4 text-slate-400 shrink-0" />
              Add Test Format
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setTeamModalOpen(true);
              setMobileNavOpen(false);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 rounded-lg transition-colors whitespace-nowrap"
          >
            <Users className="w-4 h-4 text-slate-400 shrink-0" />
            Team & Share
          </button>

          <button
            type="button"
            onClick={() => {
              setStorageModalOpen(true);
              setMobileNavOpen(false);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 rounded-lg transition-colors whitespace-nowrap"
          >
            <HardDrive className="w-4 h-4 text-slate-400 shrink-0" />
            Storage & Excel
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 rounded-lg transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4 text-slate-400 shrink-0" />
            Print / Export PDF
          </button>
        </nav>

        {/* Bottom Cloud Sync & Account Footer */}
        <div className="p-4 border-t border-slate-200 space-y-3 bg-slate-50/70">
          <div className="text-xs">
            <div className="font-semibold text-slate-800 truncate">{activeProfile.name}</div>
            <div className="text-[11px] text-slate-500 truncate">
              {activeProfile.role} · {activeProfile.plant === 'All' ? 'All 5 Plants' : activeProfile.plant}
            </div>
          </div>

          {firebaseUser ? (
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700">
                <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                Cloud Synced
              </span>
              <button
                type="button"
                onClick={handleGoogleSignOut}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-rose-600 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5 text-brand-600" />
              Sign in for Cloud Sync
            </button>
          )}
        </div>
      </aside>

      {/* Mobile backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden no-print"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* MAIN WORKSPACE VIEWPORT */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean 3-Zone Top Header Bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 no-print">
          <div className="px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
            {/* Zone 1: Breadcrumb / Current View */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="hidden sm:inline text-slate-400 font-medium whitespace-nowrap">
                  Concrete OEM
                </span>
                <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                  /
                </span>
                <h1 className="font-bold text-slate-900 truncate">
                  {sectionTitleMap[activeSection]}
                </h1>
              </div>
            </div>

            {/* Zone 2: Global Plant & Month Filters */}
            <div className="hidden md:flex items-center gap-2 shrink-0">
              <label htmlFor="global-plant-filter" className="text-xs font-medium text-slate-500 whitespace-nowrap">
                Plant
              </label>
              <select
                id="global-plant-filter"
                value={effectivePlantFilter}
                disabled={activeProfile.role !== 'Super Admin'}
                onChange={(e) => setPlantFilter(e.target.value as PlantFilter)}
                className="px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-70"
              >
                <option value="All">All 5 Plants</option>
                {PLANTS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>

              <label htmlFor="global-month-filter" className="text-xs font-medium text-slate-500 ml-2 whitespace-nowrap">
                Month
              </label>
              <select
                id="global-month-filter"
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="All">All Months</option>
                {availableMonths.map((m) => (
                  <option key={m} value={m}>
                    {formatMonthLabel(m)}
                  </option>
                ))}
              </select>
            </div>

            {/* Zone 3: Single Primary Action */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openAddEntry()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                Daily Entry
              </button>
            </div>
          </div>

          {/* Mobile Filters Strip */}
          <div className="md:hidden px-4 py-2 border-t border-slate-100 flex items-center gap-2 bg-slate-50/80">
            <select
              aria-label="Filter by plant"
              value={effectivePlantFilter}
              disabled={activeProfile.role !== 'Super Admin'}
              onChange={(e) => setPlantFilter(e.target.value as PlantFilter)}
              className="flex-1 px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg outline-none"
            >
              <option value="All">All 5 Plants</option>
              {PLANTS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="flex-1 px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg outline-none"
            >
              <option value="All">All Months</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {formatMonthLabel(m)}
                </option>
              ))}
            </select>
          </div>
        </header>

        {/* Main Content Canvas */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-6 print-full">
          {/* Print Header */}
          <div className="hidden print:flex items-center justify-between border-b-2 border-brand-600 pb-4">
            <div className="flex items-center gap-3">
              <BrandLogo compact />
              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  Concrete OEM — Monthly Quality Analysis Report
                </h1>
                <p className="text-xs text-slate-600">
                  Tomorrow&apos;s Innovative Concrete, Today.
                </p>
              </div>
            </div>
            <div className="text-right text-xs text-slate-600">
              <div className="font-semibold text-slate-900">{scopeSubtitle}</div>
              <div>Generated {new Date().toLocaleDateString()}</div>
            </div>
          </div>

          {/* Empty State Banner when all records are cleared */}
          {entries.length === 0 && (
            <div className="bg-white border border-dashed border-slate-300 rounded-xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 no-print">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Your Quality Testing Ledger is Empty
                </h2>
                <p className="text-xs text-slate-600 mt-1 max-w-2xl">
                  Log your first daily test record across any of the 5 Concrete OEM plants, import an existing 20-sheet Excel workbook, or reload the 6-month sample dataset to inspect all charts.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openAddEntry()}
                  className="px-3.5 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                >
                  Log First Entry
                </button>
                <button
                  type="button"
                  onClick={handleLoadSampleData}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                >
                  Load Sample Data
                </button>
              </div>
            </div>
          )}

          {/* Active Section Content */}
          {activeSection === 'overview' && (
            <OverviewSection
              kpis={kpis}
              locationStats={locationStats}
              monthlyMetrics={monthlyMetrics}
              scopeSubtitle={scopeSubtitle}
            />
          )}

          {activeSection === 'sieve' && (
            <SieveAnalysisSection
              entries={filteredEntries}
              onAddEntry={(fmtId, preset) => openAddEntry(fmtId, preset)}
              onEditEntry={openEditEntry}
              onDeleteEntry={requestDeleteEntry}
            />
          )}

          {activeSection === 'aggregates' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                  Aggregate Physical & Mechanical Tests
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  IS 2386 Pt-1, Pt-3 & Pt-4 · Flakiness/Elongation, Impact Value, Bulk Density, 75µm Fines, Specific Gravity & Water Absorption
                </p>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {STANDARD_FORMATS.filter((f) => f.section === 'aggregates').map((fmt) => (
                  <TestModuleCard
                    key={fmt.id}
                    format={fmt}
                    entries={filteredEntries.filter((e) => e.testType === fmt.id)}
                    onAddEntry={(id) => openAddEntry(id)}
                    onEditEntry={openEditEntry}
                    onDeleteEntry={requestDeleteEntry}
                  />
                ))}
              </div>
            </div>
          )}

          {activeSection === 'binders' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                  Cement, SCM, Water, Admixtures & Raw Materials
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  IS 4031 Cement Strength (3D/7D/28D) · IS 16714/3812 GGBS & Fly-Ash · IS 456 Water · IS 9103 Admixtures
                </p>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {STANDARD_FORMATS.filter((f) => f.section === 'binders').map((fmt) => (
                  <TestModuleCard
                    key={fmt.id}
                    format={fmt}
                    entries={filteredEntries.filter((e) => e.testType === fmt.id)}
                    onAddEntry={(id) => openAddEntry(id)}
                    onEditEntry={openEditEntry}
                    onDeleteEntry={requestDeleteEntry}
                  />
                ))}
              </div>
            </div>
          )}

          {activeSection === 'operations' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                  Production Log, Mix Trials, Technicians & Quality Incidents
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Daily Output · IS 10262 Mix Trials · QA Productivity · Rejections, Wastages & ISO 9001 CAPA
                </p>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {STANDARD_FORMATS.filter((f) => f.section === 'operations').map((fmt) => (
                  <TestModuleCard
                    key={fmt.id}
                    format={fmt}
                    entries={filteredEntries.filter((e) => e.testType === fmt.id)}
                    onAddEntry={(id) => openAddEntry(id)}
                    onEditEntry={openEditEntry}
                    onDeleteEntry={requestDeleteEntry}
                  />
                ))}
              </div>
            </div>
          )}

          {activeSection === 'custom' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                    Custom Quality Test Formats
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Super Admin configured test sheets beyond the 20 standard Concrete OEM formats
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCustomFormatModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  New Test Format
                </button>
              </div>

              {customFormats.length === 0 ? (
                <div className="bg-white border border-dashed border-slate-300 rounded-xl p-10 text-center space-y-3">
                  <p className="text-sm font-semibold text-slate-800">
                    No custom test formats defined yet
                  </p>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Add custom test sheets such as 28-Day Cube Compressive Strength (IS 516) or Temperature Monitoring to extend your monthly dashboard.
                  </p>
                  <button
                    type="button"
                    onClick={() => setCustomFormatModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-lg transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Create Custom Format
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {customFormats.map((fmt) => (
                    <TestModuleCard
                      key={fmt.id}
                      format={fmt}
                      entries={filteredEntries.filter((e) => e.testType === fmt.id)}
                      onAddEntry={(id) => openAddEntry(id)}
                      onEditEntry={openEditEntry}
                      onDeleteEntry={requestDeleteEntry}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </main>

        {/* Quiet Footer */}
        <footer className="border-t border-slate-200 bg-white px-4 sm:px-6 py-3.5 text-xs text-slate-500 mt-8 no-print">
          <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong className="text-slate-700">Concrete OEM</strong> · Tomorrow&apos;s Innovative Concrete, Today.
            </div>
            <div className="flex items-center gap-3 tabular-nums">
              <span>{filteredEntries.length} filtered · {entries.length} total entries</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                {firebaseUser ? (
                  <>
                    <Cloud className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                    Firebase Cloud Sync
                  </>
                ) : (
                  <>
                    <CloudOff className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                    Local Workspace
                  </>
                )}
              </span>
            </div>
          </div>
        </footer>
      </div>

      {/* MODALS */}
      <EntryModal
        open={entryModalOpen}
        formats={allFormats}
        editingEntry={editingEntry}
        presetFormatId={presetFormatId}
        presetValues={presetValues}
        lockedPlant={activeProfile.role === 'Super Admin' ? 'All' : activeProfile.plant}
        defaultPlant={effectivePlantFilter !== 'All' ? effectivePlantFilter : PLANTS[0]}
        onClose={() => setEntryModalOpen(false)}
        onSave={handleSaveEntry}
      />

      <ManageEntriesModal
        open={manageModalOpen}
        entries={filteredEntries}
        formats={allFormats}
        onClose={() => setManageModalOpen(false)}
        onEdit={(entry) => {
          setManageModalOpen(false);
          openEditEntry(entry);
        }}
        onDelete={requestDeleteEntry}
      />

      <CustomFormatModal
        open={customFormatModalOpen}
        customFormats={customFormats}
        onClose={() => setCustomFormatModalOpen(false)}
        onCreateFormat={handleCreateCustomFormat}
        onDeleteFormat={handleDeleteCustomFormat}
      />

      <TeamAccessModal
        open={teamModalOpen}
        roster={roster}
        activeRoleEmail={activeProfile.email}
        isCloudSignedIn={Boolean(firebaseUser)}
        onClose={() => setTeamModalOpen(false)}
        onAddUser={handleAddUser}
        onRevokeUser={handleRevokeUser}
        onSwitchRole={(user) => {
          setActiveProfile(user);
          if (user.plant !== 'All') setPlantFilter(user.plant);
          else setPlantFilter('All');
          setTeamModalOpen(false);
          addToast(`Switched view to ${user.name} (${user.plant}).`, 'info');
        }}
        onCopyLink={() => {
          navigator.clipboard?.writeText(window.location.href).catch(() => {});
          addToast('Dashboard link copied to clipboard.', 'success');
        }}
      />

      <StorageExcelModal
        open={storageModalOpen}
        localFileLinked={localFileLinked}
        sampleCount={sampleCount}
        onClose={() => setStorageModalOpen(false)}
        onLinkLocalFile={handleLinkLocalFile}
        onDownloadJson={() => {
          downloadJsonFile(
            { exportedAt: new Date().toISOString(), entries, customFormats, roster },
            `Concrete_OEM_QC_Backup_${new Date().toISOString().slice(0, 10)}.json`
          );
          addToast('JSON backup downloaded.', 'success');
        }}
        onImportJson={handleImportJson}
        onExportExcel={() => {
          exportWorkbookToExcel(filteredEntries, allFormats);
          addToast('20-sheet Excel workbook exported.', 'success');
        }}
        onImportExcel={handleImportExcel}
        onLoadSample={handleLoadSampleData}
        onClearSample={handleClearSampleData}
      />

      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
        onConfirm={confirmState.onConfirm}
      />

      {/* Toast Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none no-print"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto px-4 py-3 rounded-lg shadow-lg text-xs font-semibold flex items-center justify-between gap-3 ${
              t.tone === 'success'
                ? 'bg-emerald-700 text-white'
                : t.tone === 'error'
                ? 'bg-rose-700 text-white'
                : 'bg-slate-900 text-white'
            }`}
          >
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              aria-label="Dismiss notification"
              className="opacity-80 hover:opacity-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
