import { AppStyleSync } from './lib/appStyle';
import { BrowserRouter, Navigate, Routes, Route, useLocation, type Location } from 'react-router-dom';
import HomeView from './pages/HomeView';
import BookReaderView from './pages/BookReaderView';
import BookDetailsView from './pages/BookDetailsView';
import { useScrollRestore } from './lib/useScrollRestore';
import BookItemsView from './pages/BookItemsView';
import BookTopicView from './pages/BookTopicView';
import AuthView from './pages/AuthView';
import ResetPasswordView from './pages/ResetPasswordView';
import ProfileEditView from './pages/ProfileEditView';
import ProfileCreateView from './pages/ProfileCreateView';
import ChangePasswordView from './pages/ChangePasswordView';
import LearningView from './pages/LearningView';
import SubjectsView from './pages/SubjectsView';
import SubjectView from './pages/SubjectView';
import PracticeView from './pages/PracticeView';
import PracticesView from './pages/PracticesView';
import PlanView from './pages/PlanView';
import { PracticeStartHost } from './components/h/practice/PracticeWizard';
import { startSocket } from './socket';
import { startLiveConversationVad } from './mic3';
import { createContext, lazy, Suspense, useContext, useEffect, useState, type ReactNode } from 'react';
// The 3D map loads three.js: its own chunk, only when opened.
const SubjectMapView = lazy(() => import('./pages/SubjectMapView'));
import type { Mic } from './types/book';
import type { PlaybackState } from './audioStreamPlayer';
import { TutorProvider } from './api/tutor/provider';
import { MessageDialogHost } from './components/ui/message-dialog';
import Panel from './components/Panel';
import RequireAuth from './components/RequireAuth';
import { useActiveProfileUid } from '@edu-ai/core/api/profiles';

type AppContextType = {
  // Undefined until the voice has started (startLiveConversationVad).
  mic: Mic | undefined;
  micStatus: boolean;
  playingStatus: boolean;
  playback: PlaybackState;
};

const INITIAL_PLAYBACK: PlaybackState = { active: false, paused: false, rate: 1, hasPrevious: false, hasNext: false, pending: false, waiting: false };

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [mic, setMic] = useState<Mic | undefined>(undefined);
  const [micStatus, setMicStatus] = useState(false);
  const [playingStatus, setPlayingStatus] = useState(false);
  const [playback, setPlayback] = useState<PlaybackState>(INITIAL_PLAYBACK);


  try {
    const socket = startSocket()
    // startLiveConversation(socket)
    void startLiveConversationVad(socket)
    .then((r: Mic) => {
      r.setDelegate({
        onMicStatusChanged: value => {
          setMicStatus(value)
        },
        onPlayingStatusChanged: value => {
          setPlayingStatus(value)
        },
        onPlaybackStateChanged: value => {
          setPlayback(value)
        },
      })
      MIC = r
      setMic(r)
    })
    .catch(console.error)
  }
  catch(err) {
    console.error(err)
  }
  
  return (
    <AppContext.Provider value={{ mic, micStatus, playingStatus, playback }}>
      {children}
    </AppContext.Provider>
  );
}
export function useApp() {
  const context = useContext(AppContext);

  if (!context) {
    throw new Error("useApp must be used inside AppProvider");
  }

  return context;
}

export let MIC: Mic | undefined = undefined

export default function App() {


  return (
    <TutorProvider>
    <BrowserRouter>
      {/* The profile's look on <html data-style> (lib/appStyle). */}
      <AppStyleSync />
      <AppRoutes />
      <TutorPanel />
      {/* The practice start sheet (openPracticeStart). */}
      <PracticeStartHost />
      {/* The app's message dialogs (see showMessage). */}
      <MessageDialogHost />
    </BrowserRouter>
    </TutorProvider>
  );
}

// A practice session (/practice/…) opens over the page it was started from
// (docs/practice.md, Web): that page stays as it was behind it, dimmed (the
// session draws the scrim), still and out of reach until it closes. Opened
// straight from its address, home is drawn behind it.
const HOME: Location = { pathname: '/', search: '', hash: '', state: null, key: 'default' };
const isPractice = (pathname: string) => pathname.startsWith('/practice/');

function AppRoutes() {
  const location = useLocation();
  const practice = isPractice(location.pathname);
  // The last page that wasn't a session.
  const [behind, setBehind] = useState<Location>(() => (practice ? HOME : location));
  if (!practice && behind !== location) setBehind(location);
  const shown = practice ? behind : location;
  // A new page at the top, Back where it was left (lib/useScrollRestore).
  useScrollRestore(shown);

  // The page behind doesn't scroll under the session.
  useEffect(() => {
    if (!practice) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = before;
    };
  }, [practice]);

  return (
    <>
      <div inert={practice} className="contents">
        <Routes location={shown}>
          <Route path="/auth" element={<AuthView />} />
          <Route path="/reset-password" element={<ResetPasswordView />} />
          {/* Signed in only: otherwise to /auth, and back here after. */}
          <Route element={<RequireAuth />}>
            <Route path="/" element={<HomeView />} />
            {/* The profile page went into home's account sheet (look H): old links go home. */}
            <Route path="/profile" element={<Navigate to="/" replace />} />
            <Route path="/profile/edit" element={<ProfileEditView />} />
            <Route path="/profile/change-password" element={<ChangePasswordView />} />
            <Route path="/profiles/new" element={<ProfileCreateView />} />
            <Route path="/learning" element={<LearningView />} />
            <Route path="/subjects" element={<SubjectsView />} />
            <Route path="/subjects/:subjectKey" element={<SubjectView />} />
            <Route path="/map/:subjectKey" element={<Suspense fallback={null}><SubjectMapView /></Suspense>} />
            <Route path="/books/:bookUid" element={<BookDetailsView />} />
            <Route path="/books/:bookUid/items" element={<BookItemsView />} />
            <Route path="/books/:bookUid/topics/:topicUid" element={<BookTopicView />} />
            <Route path="/book/:bookId/:page?" element={<BookReaderView />} />
            <Route path="/practices" element={<PracticesView />} />
            <Route path="/practices/archive" element={<PracticesView key="archive" archive />} />
            <Route path="/plans/:uid" element={<PlanView />} />
          </Route>
        </Routes>
      </div>
      {practice && (
        <Routes>
          <Route element={<RequireAuth />}>
            <Route path="/practice/:uid" element={<PracticeView />} />
          </Route>
        </Routes>
      )}
    </>
  );
}

// Pages without a signed-in user, where there's no tutor to talk to.
const NO_TUTOR_PATHS = ['/auth', '/reset-password'];

// Room left at the end of scrolling pages so the fixed panel (60px tall,
// 8px off the bottom) doesn't cover their last content.
const PANEL_CLEARANCE_PX = 84;

// The AI tutor panel, shown on every page so the user can ask from anywhere.
function TutorPanel() {
  const { pathname } = useLocation();
  // Each profile gets a fresh panel: switching remounts it in its initial state.
  const profileUid = useActiveProfileUid();
  if (NO_TUTOR_PATHS.includes(pathname)) return null;

  // The reader is a full-screen layout the panel floats over by design; a
  // plan's page ends on its trail's beach, which runs to the page's end (the
  // panel floats over shore, no content).
  const inReader = pathname.startsWith('/book/');
  const endsOnTrail = pathname.startsWith('/plans/');

  return (
    <>
      {!inReader && !endsOnTrail && <div aria-hidden="true" style={{ height: PANEL_CLEARANCE_PX }} />}
      <Panel key={profileUid ?? 'main'} />
    </>
  );
}