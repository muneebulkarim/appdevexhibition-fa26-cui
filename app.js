import { initializeApp, deleteApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app-check.js';
import {
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  onSnapshotsInSync,
  collection,
  query,
  where,
  doc,
  getDoc,
  getDocs,
  setDoc,
  runTransaction,
  writeBatch,
  serverTimestamp,
  onSnapshot,
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import {
  getAuth,
  signInWithEmailAndPassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  signOut,
  createUserWithEmailAndPassword,
  deleteUser,
  updatePassword,
  getIdTokenResult,
  onAuthStateChanged,
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';

const app = document.querySelector('#app');
const firebaseConfig = {
  apiKey: 'AIzaSyAhIeqeeIfoEfK5QbCxp5tOKMNmh5iOKn4',
  authDomain: 'mobilix-app-exhibition-fa26.firebaseapp.com',
  projectId: 'mobilix-app-exhibition-fa26',
  storageBucket: 'mobilix-app-exhibition-fa26.firebasestorage.app',
  messagingSenderId: '512236027799',
  appId: '1:512236027799:web:d510873feb0e4e1d174ed2',
};

const firebaseApp = initializeApp(firebaseConfig);
initializeAppCheck(firebaseApp, {
  provider: new ReCaptchaEnterpriseProvider('6LcUkEkuAAAAACh9NI8SapqdJreoT9ZS881FsX47'),
  isTokenAutoRefreshEnabled: true,
});
initializeFirestore(firebaseApp, {
  localCache: memoryLocalCache(),
});
const db = getFirestore(firebaseApp);
const auth = getAuth(firebaseApp);

const emailJsConfig = {
  serviceId: 'service_s3pwwmd',
  templateId: 'template_d9pkdn4',
  publicKey: 'MelJkzloYZExDjVTj',
  recipient: 'mobilix.cui@gmail.com',
};
const pendingEvaluationEmailPrefix = 'mobilix_pending_evaluation_email_';

function pendingEvaluationEmailKey(evaluationId) {
  return `${pendingEvaluationEmailPrefix}${evaluationId}`;
}

async function sendEventEmail({ subject, reply_to = '', message }) {
  const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: emailJsConfig.serviceId,
      template_id: emailJsConfig.templateId,
      user_id: emailJsConfig.publicKey,
      template_params: {
        to_email: emailJsConfig.recipient,
        subject,
        reply_to,
        message,
      },
    }),
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`EmailJS rejected the message (${response.status}). ${detail}`);
  }
}

const rubricCategories = [
  { key: 'themeBased', module: 'Theme-Based', title: 'Theme-Based Applications' },
  { key: 'fyp', module: 'FYP', title: 'FYP Apps' },
  { key: 'games', module: 'Games', title: 'Games' },
];

const seed = {
  event: {
    title: 'APP DEVELOPMENT EXHIBITION (MOBILE/WEB) — Fall 2026',
    subtitle: 'Two-Day Indoor Mobile & Web Application Exhibition and Competition',
    dates: 'December 17–18, 2026',
    bannerText: 'Final schedule confirmed. Registration desks for both days are at the EE Lobby, ground floor.',
    allocationMode: 'sequential',
    stage1Open: false,
    stage2Unlocked: false,
    maxStage1Evaluations: 5,
    minStage2Evaluations: 5,
    finalWinners: [],
    finalWinnersAnnounced: false,
  },
  rubrics: {
    stage1Criteria: [
      { id: 'technical', title: 'Technical Implementation, Stability & Architecture', description: 'Code quality, software/system architecture, backend/API or game-engine reliability, hardware/IoT integration, and bug-free runtime stability.', maxScore: 35, weight: 35, moduleHints: 'Theme/FYP: assess architecture and stability. Games: assess engine reliability and controls.' },
      { id: 'impact', title: 'Problem Impact, Engineering Rigor & Gameplay Polish', description: 'Theme: measurable real-world impact. FYP: engineering depth and SRS alignment. Games: gameplay mechanics, controls, level balance, and engagement.', maxScore: 25, weight: 25, moduleHints: 'Adapt assessment guidance to the assigned competition module.' },
      { id: 'design', title: 'Innovation, UI/UX & Creative Design', description: 'Originality, intuitive UI/UX, responsive experience, visual/audio craft, and accessibility.', maxScore: 20, weight: 20, moduleHints: 'Evaluate originality and usability within the project context.' },
      { id: 'demo', title: 'Live Demo Readiness & Pitch Defense', description: 'Live functional build/playtest readiness and technical walkthrough.', maxScore: 20, weight: 20, moduleHints: 'Stage 1: demo readiness. Stage 2: deck clarity, metrics, and Q&A defense.' },
    ],
    stage2Criteria: [
      { id: 'technical', title: 'Technical Implementation, Stability & Architecture', description: 'Code quality, software/system architecture, backend/API or game-engine reliability, and overall stability.', maxScore: 35, weight: 35, moduleHints: 'Consider the complete implementation and technical tradeoffs.' },
      { id: 'impact', title: 'Problem Impact, Engineering Rigor & Gameplay Polish', description: 'Theme: measurable impact. FYP: engineering rigor. Games: gameplay polish.', maxScore: 25, weight: 25, moduleHints: 'Evaluate evidence, rigor, and player or user impact.' },
      { id: 'design', title: 'Innovation, UI/UX & Creative Design', description: 'Originality, interface, visual/audio craft, and accessibility.', maxScore: 20, weight: 20, moduleHints: 'Consider usability, accessibility, and originality.' },
      { id: 'demo', title: 'Live Demo Readiness & Pitch Defense', description: 'Stage 2: 5-minute presentation deck clarity, validation metrics, and live Q&A defense.', maxScore: 20, weight: 20, moduleHints: 'Score clarity, evidence, and Q&A answers.' },
    ],
    categoryCriteria: {
      themeBased: [
        { id: 'problem-impact', title: 'Problem Relevance & Real-World Impact', description: 'Clear problem statement; real target users; measurable benefit to society, campus, or industry; practical and viable solution.', maxScore: 20, weight: 20 },
        { id: 'technical-architecture', title: 'Technical Implementation & Architecture', description: 'Code quality, chosen stack, backend/database design, API usage, security basics, proper architecture, and any AI/IoT integration.', maxScore: 25, weight: 25 },
        { id: 'functionality-stability', title: 'Functionality & Stability', description: 'Core features work end-to-end in a live demo; no crashes or major bugs; handles wrong input; works on a real device or hosted link.', maxScore: 15, weight: 15 },
        { id: 'ui-ux', title: 'UI / UX Design', description: 'Clean and consistent interface, easy navigation, responsiveness, accessibility, and good user flow.', maxScore: 15, weight: 15 },
        { id: 'innovation-originality', title: 'Innovation & Originality', description: 'New idea or clearly better approach than existing apps; creative use of technology; not a copied tutorial project.', maxScore: 10, weight: 10 },
        { id: 'demo-presentation', title: 'Demo, Presentation & Q&A', description: 'Clear explanation within time, confident live demo, correct answers to technical questions, and team understanding of its work.', maxScore: 15, weight: 15 },
      ],
      fyp: [
        { id: 'problem-objectives', title: 'Problem Definition & Objectives', description: 'Approved FYP title; clear objectives, scope, and requirements (SRS summary); the need for the project is justified.', maxScore: 15, weight: 15 },
        { id: 'technical-complexity', title: 'Technical Complexity & Architecture', description: 'Depth of engineering work; system design and diagrams; stack choice; hardware/IoT or AI integration if any; scalability and security.', maxScore: 25, weight: 25 },
        { id: 'functionality-validation', title: 'Functionality, Testing & Validation', description: 'Working prototype; promised modules complete; test cases and results shown; performance and accuracy evidence; stable live demo.', maxScore: 20, weight: 20 },
        { id: 'innovation-originality', title: 'Innovation & Originality', description: 'Novel contribution or improvement; originality of idea and implementation; research or literature awareness.', maxScore: 10, weight: 10 },
        { id: 'ui-ux', title: 'UI / UX Design', description: 'Usable interface, good user flow, consistent design, and suitability for intended users.', maxScore: 10, weight: 10 },
        { id: 'demo-defense', title: 'Demo, Presentation & Q&A Defense', description: 'Clear presentation, individual member contribution, ability to defend design decisions, and handling of judges’ questions.', maxScore: 20, weight: 20 },
      ],
      games: [
        { id: 'gameplay', title: 'Gameplay Mechanics & Fun Factor', description: 'Core loop is clear and enjoyable; mechanics are balanced; difficulty is fair; game is engaging from the first minute.', maxScore: 25, weight: 25 },
        { id: 'technical-implementation', title: 'Technical Implementation', description: 'Code structure, performance (FPS, load time, memory), physics, AI, collision, networking/multiplayer if any, and no major bugs or crashes.', maxScore: 20, weight: 20 },
        { id: 'visual-audio', title: 'Visuals & Audio Polish', description: 'Art style consistency, animations, effects, sound and music quality, and overall finish of the game.', maxScore: 20, weight: 20 },
        { id: 'level-design', title: 'Level Design, Progression & Replayability', description: 'Level layout, increasing challenge, rewards, scoring/progression system, and reason to play again.', maxScore: 15, weight: 15 },
        { id: 'controls-ui-ux', title: 'Controls & UI / UX', description: 'Responsive and intuitive touch/keyboard controls, menus, HUD, tutorial or onboarding, and pause/restart flow.', maxScore: 10, weight: 10 },
        { id: 'originality-presentation', title: 'Originality & Presentation', description: 'Unique concept or twist; game concept sheet quality; clear demo and answers during Q&A.', maxScore: 10, weight: 10 },
      ],
    },
  },
  venues: [
    { id: 'library-1f', name: 'Library, 1st Floor', stage: 1, totalTables: 100, tablePrefix: 'LIB-T', allowedModules: ['Theme-Based', 'FYP', 'Games'], occupiedTables: {}, active: true },
    { id: 'ee-seminar', name: 'EE Seminar Hall', stage: 2, totalTables: 13, tablePrefix: 'Slot', allowedModules: ['Theme-Based', 'FYP', 'Games'], occupiedTables: {}, active: true },
  ],
  judges: [],
  teams: [],
  evaluations: {},
};

const publicEventFields = [
  'title',
  'subtitle',
  'dates',
  'bannerText',
  'finalWinners',
  'finalWinnersAnnounced',
  'finalWinnersAnnouncedAt',
];
const judgingConfigFields = ['stage1Open', 'stage2Unlocked', 'maxStage1Evaluations'];
const adminEventFields = ['allocationMode', 'minStage2Evaluations'];

function selectConfigFields(data, fields) {
  return Object.fromEntries(fields.filter(field => Object.hasOwn(data, field)).map(field => [field, data[field]]));
}

function publicEventData(event) {
  return selectConfigFields(event, publicEventFields);
}

function mergeRubrics(rubrics = {}) {
  return {
    ...seed.rubrics,
    ...rubrics,
    categoryCriteria: {
      ...seed.rubrics.categoryCriteria,
      ...(rubrics.categoryCriteria || {}),
    },
  };
}

function criteriaForModule(module) {
  const category = rubricCategories.find(item => item.module === module);
  const criteria = category && state.rubrics.categoryCriteria?.[category.key];
  if (!Array.isArray(criteria) || !criteria.length) {
    throw new Error(`No evaluation rubric is configured for the ${module || 'unknown'} category.`);
  }
  return criteria;
}

function scoreTotalIs100(criteria) {
  return criteria.reduce((sum, criterion) => sum + Number(criterion.maxScore), 0) === 100;
}

function evaluationUsesRubric(evaluation, criteria) {
  const scores = evaluation.scores || {};
  return criteria.length > 0 && criteria.every(criterion => Object.prototype.hasOwnProperty.call(scores, criterion.id));
}

function createId() {
  const cryptoApi = globalThis.crypto;
  if (typeof cryptoApi?.randomUUID === 'function') return cryptoApi.randomUUID();
  if (typeof cryptoApi?.getRandomValues !== 'function') {
    throw new Error('This browser does not support secure ID generation.');
  }
  const bytes = cryptoApi.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const storeKey = 'mobilix_portal_state';
const maxSessionAgeMs = 60 * 60 * 1000;
function readStore() {
  localStorage.removeItem(storeKey);
  return structuredClone(seed);
}
function writeStore(value) {
  localStorage.removeItem(storeKey);
}
let state = readStore();
state.rubrics = mergeRubrics(state.rubrics);
let hasPendingWrites = false;
let cloudListening = false;
let selectedTeamProfileId = '';
let selectedJudgeProfileId = '';
let activeAdminView = 'overview';
let adminDataLoaded = false;
let currentPortalIsJudge = false;
let verifiedPortalRole = '';
let authStateReady = false;
let authenticatedAtMs = 0;
let sessionTimeoutId = 0;
let sessionVisibilityHandler = null;
let sessionLogoutInProgress = false;
let day2CheckinFeedback = null;
let finalResultsFeedback = null;
const loadedAdminReferences = new Set();
let stopCloudListeners = [];
let cloudDefaultsPromise = null;
const pendingSnapshots = new Map();
const failedFirebaseListeners = new Set();

function saveState(updater) {
  updater(state);
  writeStore(state);
}

function generateJudgePassword() {
  const cryptoApi = globalThis.crypto;
  if (typeof cryptoApi?.getRandomValues !== 'function') {
    throw new Error('Secure random password generation is not supported by this browser.');
  }
  const groups = [
    'ABCDEFGHJKLMNPQRSTUVWXYZ',
    'abcdefghijkmnopqrstuvwxyz',
    '23456789',
    '!@#$%_-',
  ];
  const alphabet = groups.join('');
  const bytes = new Uint8Array(128);
  let offset = bytes.length;
  const randomIndex = length => {
    const limit = 256 - (256 % length);
    while (true) {
      if (offset >= bytes.length) {
        cryptoApi.getRandomValues(bytes);
        offset = 0;
      }
      const value = bytes[offset++];
      if (value < limit) return value % length;
    }
  };
  const password = groups.map(group => group[randomIndex(group.length)]);
  while (password.length < 24) password.push(alphabet[randomIndex(alphabet.length)]);
  for (let index = password.length - 1; index > 0; index--) {
    const swapIndex = randomIndex(index + 1);
    [password[index], password[swapIndex]] = [password[swapIndex], password[index]];
  }
  return password.join('');
}

function judgeAuthEmail(judge) {
  const fullName = typeof judge === 'string' ? judge : judge.fullName;
  const slug = fullName.toLowerCase().trim().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '');
  return `judge.${slug}@mobilix.internal`;
}

function sessionCutoffMs(roleData) {
  const cutoff = roleData?.sessionValidAfter;
  if (!cutoff) return 0;
  if (typeof cutoff.toMillis === 'function') return cutoff.toMillis();
  const milliseconds = Date.parse(cutoff);
  return Number.isFinite(milliseconds) ? milliseconds : 0;
}

function isSessionCurrent(roleData) {
  return authenticatedAtMs > sessionCutoffMs(roleData)
    && authenticatedAtMs > 0
    && Date.now() < authenticatedAtMs + maxSessionAgeMs;
}

function clearLocalPortalState() {
  clearTimeout(sessionTimeoutId);
  sessionTimeoutId = 0;
  if (sessionVisibilityHandler) {
    document.removeEventListener('visibilitychange', sessionVisibilityHandler);
    sessionVisibilityHandler = null;
  }
  verifiedPortalRole = '';
  authenticatedAtMs = 0;
  for (let index = localStorage.length - 1; index >= 0; index--) {
    const key = localStorage.key(index);
    if (key === storeKey
      || key === 'mobilix_judge_session'
      || key === 'mobilix_admin_session'
      || key.startsWith('draft_')
      || key.startsWith(pendingEvaluationEmailPrefix)) {
      localStorage.removeItem(key);
    }
  }
  state = structuredClone(seed);
  state.rubrics = mergeRubrics(state.rubrics);
}

async function endPortalSession(message = '', redirect = '#/login', messageType = 'error') {
  if (sessionLogoutInProgress) return;
  sessionLogoutInProgress = true;
  clearLocalPortalState();
  document.querySelector('.admin-dialog')?.close();
  try {
    await signOut(auth);
  } catch (error) {
    console.error('Unable to complete Firebase sign-out.', error);
  }
  location.hash = redirect;
  render();
  if (message) showToast(message, messageType);
  sessionLogoutInProgress = false;
}

function scheduleSessionExpiry(user) {
  clearTimeout(sessionTimeoutId);
  if (sessionVisibilityHandler) document.removeEventListener('visibilitychange', sessionVisibilityHandler);
  const expiresAt = authenticatedAtMs + maxSessionAgeMs;
  const remaining = expiresAt - Date.now();
  if (remaining <= 0) {
    void endPortalSession('Your one-hour session has expired. Sign in again.');
    return;
  }
  sessionTimeoutId = window.setTimeout(() => {
    void endPortalSession('Your one-hour session has expired. Sign in again.');
  }, remaining);
  sessionVisibilityHandler = () => {
    if (document.visibilityState === 'visible'
      && auth.currentUser?.uid === user.uid
      && Date.now() >= expiresAt) {
      void endPortalSession('Your one-hour session has expired. Sign in again.');
    }
  };
  document.addEventListener('visibilitychange', sessionVisibilityHandler);
}

function listenToCloudData(isJudge) {
  if (cloudListening) return;
  cloudListening = true;
  currentPortalIsJudge = isJudge;
  const listen = (reference, onValue) => onSnapshot(reference, { includeMetadataChanges: true }, snapshot => {
    failedFirebaseListeners.delete(reference.path);
    if (!isJudge) {
      loadedAdminReferences.add(reference);
      if (loadedAdminReferences.size === 8) adminDataLoaded = true;
    }
    pendingSnapshots.set(reference.path, snapshot.metadata.hasPendingWrites);
    hasPendingWrites = [...pendingSnapshots.values()].some(Boolean);
    onValue(snapshot);
    writeStore(state);
    updateSyncStatus();
    refreshLiveView();
  }, error => {
    failedFirebaseListeners.add(reference.path);
    console.error(`Firebase listener failed for ${reference.path}.`, error);
    updateSyncStatus();
  });

  if (!isJudge) {
    stopCloudListeners.push(listen(doc(db, 'config', 'event'), snapshot => {
      if (snapshot.exists()) state.event = { ...state.event, ...selectConfigFields(snapshot.data(), adminEventFields) };
    }));
  }
  stopCloudListeners.push(listen(doc(db, 'config', 'judging'), snapshot => {
    if (snapshot.exists()) state.event = { ...state.event, ...snapshot.data() };
  }));
  stopCloudListeners.push(listen(doc(db, 'config', 'publicEvent'), snapshot => {
    if (snapshot.exists()) state.event = { ...state.event, ...snapshot.data() };
  }));
  stopCloudListeners.push(listen(doc(db, 'config', 'rubrics'), snapshot => {
    if (snapshot.exists()) state.rubrics = mergeRubrics(snapshot.data());
  }));
  for (const name of ['venues', 'teams']) {
    stopCloudListeners.push(listen(collection(db, name), snapshot => {
      state[name] = snapshot.docs.map(item => ({
        id: item.id,
        ...item.data(),
        ...(name === 'teams' ? { firestoreStage1EvalCount: Number(item.data().stage1EvalCount) || 0 } : {}),
      }));
      if (name === 'teams') updateTeamEvaluationSummaries();
    }));
  }
  if (isJudge && auth.currentUser) {
    const judgeRef = doc(db, 'judges', auth.currentUser.uid);
    stopCloudListeners.push(listen(judgeRef, snapshot => {
      if (!snapshot.exists()) {
        void endPortalSession('Your judge account is no longer available.');
        return;
      }
      const judge = { id: snapshot.id, ...snapshot.data() };
      if (!judge.active || !isSessionCurrent(judge)) {
        void endPortalSession('Your judge session is no longer valid. Sign in again.');
        return;
      }
      state.judges = [judge];
      writeStore(state);
    }));
  } else if (!isJudge) {
    const adminRef = doc(db, 'admins', auth.currentUser.uid);
    stopCloudListeners.push(onSnapshot(adminRef, snapshot => {
      if (!snapshot.exists() || !isSessionCurrent(snapshot.data())) {
        void endPortalSession('Your Admin session is no longer valid. Sign in again.');
      }
    }, error => {
      console.error('Unable to monitor the Admin session.', error);
      updateSyncStatus();
    }));
    stopCloudListeners.push(listen(collection(db, 'judges'), snapshot => {
      state.judges = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
    }));
  }
  const evaluationsRef = isJudge
    ? query(collection(db, 'evaluations'), where('judgeId', '==', auth.currentUser.uid))
    : collection(db, 'evaluations');
  stopCloudListeners.push(listen(evaluationsRef, snapshot => {
    state.evaluations = Object.fromEntries(snapshot.docs.map(item => [item.id, { id: item.id, ...item.data() }]));
    updateTeamEvaluationSummaries();
  }));
}

function updateTeamEvaluationSummaries() {
  state.teams.forEach(team => {
    for (const stage of [1, 2]) {
      const key = stage === 1 ? 'stage1' : 'stage2';
      const evaluations = Object.values(state.evaluations).filter(e => e.teamId === team.id && e.stage === stage);
      team[`${key}EvalCount`] = currentPortalIsJudge && stage === 1
        ? Math.max(Number(team[`${key}EvalCount`]) || 0, evaluations.length)
        : evaluations.length;
      team[`${key}AvgScore`] = evaluations.length ? evaluations.reduce((sum, evaluation) => sum + evaluation.totalScore, 0) / evaluations.length : 0;
      team[`${key}Status`] = team[`${key}EvalCount`] ? 'Evaluated' : 'Pending';
    }
  });
}

function listenForPublicEvent() {
  onSnapshot(doc(db, 'config', 'publicEvent'), snapshot => {
    failedFirebaseListeners.delete('config/publicEvent');
    updateSyncStatus();
    if (!snapshot.exists()) return;
    state.event = { ...state.event, ...selectConfigFields(snapshot.data(), publicEventFields) };
    writeStore(state);
    if (!location.hash || location.hash === '#/' || location.hash.startsWith('#/home')) render();
  }, error => {
    failedFirebaseListeners.add('config/publicEvent');
    console.error('Unable to load public event configuration.', error);
    updateSyncStatus();
  });
}

function ensureCloudDefaults() {
  if (!cloudDefaultsPromise) {
    cloudDefaultsPromise = (async () => {
      const eventRef = doc(db, 'config', 'event');
      const judgingRef = doc(db, 'config', 'judging');
      const publicEventRef = doc(db, 'config', 'publicEvent');
      const rubricsRef = doc(db, 'config', 'rubrics');
      const eventSnapshot = await getDoc(eventRef);
      const existingEvent = eventSnapshot.exists() ? eventSnapshot.data() : seed.event;
      if (!eventSnapshot.exists()) {
        await setDoc(eventRef, {
          allocationMode: seed.event.allocationMode,
          minStage2Evaluations: seed.event.minStage2Evaluations,
        });
      }
      if (!(await getDoc(judgingRef)).exists()) {
        await setDoc(judgingRef, selectConfigFields(existingEvent, judgingConfigFields));
      }
      if (!(await getDoc(publicEventRef)).exists()) {
        await setDoc(publicEventRef, publicEventData(existingEvent));
      }
      if (!(await getDoc(rubricsRef)).exists()) await setDoc(rubricsRef, seed.rubrics);
      await migrateLegacyStage1Venues();
      for (const venue of seed.venues) {
        const venueRef = doc(db, 'venues', venue.id);
        if (!(await getDoc(venueRef)).exists()) await setDoc(venueRef, venue);
      }
    })().catch(error => {
      cloudDefaultsPromise = null;
      throw error;
    });
  }
  return cloudDefaultsPromise;
}

async function migrateLegacyStage1Venues() {
  const legacyDefaults = [
    { id: 'ee-lab-1', name: 'EE Block Lab 1' },
    { id: 'ee-lab-2', name: 'EE Block Lab 2' },
  ];
  const legacySnapshots = await Promise.all(legacyDefaults.map(venue => getDoc(doc(db, 'venues', venue.id))));
  const legacyVenues = legacySnapshots
    .map((snapshot, index) => ({ snapshot, expected: legacyDefaults[index] }))
    .filter(({ snapshot, expected }) => snapshot.exists()
      && snapshot.data().name === expected.name
      && Number(snapshot.data().stage) === 1);
  if (!legacyVenues.length) return;

  const library = seed.venues.find(venue => venue.id === 'library-1f');
  if (!library) throw new Error('The Library, 1st Floor default venue is missing.');
  const libraryRef = doc(db, 'venues', library.id);
  const [librarySnapshot, teamsSnapshot, judgesSnapshot] = await Promise.all([
    getDoc(libraryRef),
    getDocs(collection(db, 'teams')),
    getDocs(collection(db, 'judges')),
  ]);
  const legacyIds = new Set(legacyVenues.map(({ expected }) => expected.id));
  const legacyNames = new Set(legacyVenues.map(({ expected }) => expected.name));
  const occupiedTables = { ...(librarySnapshot.exists() ? librarySnapshot.data().occupiedTables || {} : {}) };
  const addOccupiedTable = (tableNumber, teamId) => {
    const table = String(tableNumber ?? '').trim();
    const occupant = String(teamId ?? '').trim();
    if (!table || !occupant) throw new Error('Cannot migrate the old venues because a table assignment is incomplete.');
    const existingTeamId = occupiedTables[table];
    if (existingTeamId && existingTeamId !== occupant) {
      throw new Error(`Cannot merge the old venues: table ${table} is assigned to more than one team.`);
    }
    occupiedTables[table] = occupant;
  };
  legacyVenues.forEach(({ snapshot }) => {
    Object.entries(snapshot.data().occupiedTables || {}).forEach(([table, teamId]) => addOccupiedTable(table, teamId));
  });

  const teamsToMove = teamsSnapshot.docs.filter(teamSnapshot => {
    const team = teamSnapshot.data();
    return legacyIds.has(team.venueId) || legacyNames.has(team.venueName);
  });
  teamsToMove.forEach(teamSnapshot => {
    const team = teamSnapshot.data();
    addOccupiedTable(team.tableNumber || team.teamNumber, teamSnapshot.id);
  });
  const judgesToMove = judgesSnapshot.docs.filter(judgeSnapshot => {
    const judge = judgeSnapshot.data();
    return legacyIds.has(judge.defaultVenueId) || legacyNames.has(judge.assignedVenue);
  });
  const writeCount = 1 + legacyVenues.length + teamsToMove.length + judgesToMove.length;
  if (writeCount > 500) throw new Error('Cannot migrate the old venues automatically because the Firestore batch limit would be exceeded.');

  const batch = writeBatch(db);
  batch.set(libraryRef, {
    ...library,
    ...(librarySnapshot.exists() ? { active: librarySnapshot.data().active !== false } : {}),
    occupiedTables,
  }, { merge: true });
  teamsToMove.forEach(teamSnapshot => {
    batch.set(doc(db, 'teams', teamSnapshot.id), { venueId: library.id, venueName: library.name }, { merge: true });
  });
  judgesToMove.forEach(judgeSnapshot => {
    batch.set(doc(db, 'judges', judgeSnapshot.id), { defaultVenueId: library.id, assignedVenue: library.name }, { merge: true });
  });
  legacyVenues.forEach(({ expected }) => batch.delete(doc(db, 'venues', expected.id)));
  await batch.commit();
}

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char]));
}

function header(active = '') {
  return `
    <header class="topbar">
      <a class="brand" href="#/"><span class="brand-mark">A</span><span>APP DEVELOPMENT EXHIBITION</span></a>
      <nav>
        <a class="${active === 'home' ? 'active' : ''}" href="#/">Home</a>
        ${verifiedPortalRole === 'judge' ? '<a href="#/judge">Judge Portal</a><button class="nav-logout" data-action="logout">Logout</button>' :
          verifiedPortalRole === 'admin' ? '<a href="#/admin">Admin Control Center</a><button class="nav-logout" data-action="logout">Logout</button>' :
          '<a class="login-link" href="#/login">Login Portal</a>'}
      </nav>
    </header>
    <div id="sync-pill" class="sync-pill online">Synced</div>`;
}

function landing() {
  return `${header('home')}
  <main>
    <section class="hero">
      <div class="hero-grid">
        <div>
          <div class="eyebrow">COMSATS University Islamabad · Fall 2026</div>
          <h1>APP DEVELOPMENT EXHIBITION <span>(MOBILE/WEB)</span></h1>
          <p class="hero-subtitle">${escapeHtml(state.event.subtitle)}</p>
          <div class="hero-actions">
            <a class="btn primary" href="https://forms.gle/cqky9U3Lx9sKfVXw6" target="_blank" rel="noopener noreferrer">Register for the Event</a>
            <a class="btn primary" href="#/login">Enter Portal</a>
            <a class="btn secondary" href="#modules">Explore modules</a>
          </div>
        </div>
        <div class="hero-card">
          <span class="status-dot"></span>
          <strong>Event Notice</strong>
          <p>${escapeHtml(seed.event.dates)}</p>
          <small>${escapeHtml(seed.event.bannerText)}</small>
        </div>
      </div>
    </section>

    <section class="strip">
      <div><strong>Dates</strong><span>${escapeHtml(seed.event.dates)}</span></div>
      <div><strong>Format</strong><span>Indoor Exhibition + Final Pitches</span></div>
      <div><strong>Capacity</strong><span>100 team entries</span></div>
      <div><strong>Stage 1 / Stage 2 venues</strong><span>Library, 1st Floor · EE Seminar Hall</span></div>
    </section>

    <section id="modules" class="section">
      <div class="section-heading"><span>Competition tracks</span><h2>Three modules. One stage.</h2></div>
      <div class="card-grid three">
        ${moduleCard('01', 'Theme-Based Apps', 'Mobile/Web', 'Real-world solutions in healthcare, education, accessibility, sustainability, civic utility, fintech, and smart automation.', 'Top 5 advance')}
        ${moduleCard('02', 'FYP Apps', 'Mobile/Web', 'Software-only or IoT/hardware-connected Final Year Projects evaluated prior to departmental grading.', 'Top 5 advance')}
        ${moduleCard('03', 'Games', 'Mobile/Web', 'Interactive 2D/3D, casual, puzzle, strategy, or multiplayer mobile and browser games.', 'Top 3 advance')}
      </div>
    </section>

    <section class="section split-section">
      <div>
        <div class="section-heading"><span>Two-day format</span><h2>Exhibit. Pitch. Win.</h2></div>
        <div class="timeline">
          <article><div class="day">DAY 1</div><div><strong>Stage 1 — Live Exhibition & Evaluation</strong><p>Teams check in, set up, and demonstrate their projects at assigned tables. Judges score each team using the Stage 1 rubric: technical implementation, impact/engineering rigor or gameplay, design and usability, and demo readiness. The highest-scoring teams in each module advance: top 5 Theme-Based, top 5 FYP, and top 3 Games.</p></div></article>
          <article><div class="day">DAY 2</div><div><strong>Stage 2 — Finalist Pitches & Evaluation</strong><p>Finalists check in and deliver a 5-minute presentation followed by live judge Q&A. Judges score the evidence, technical depth, design, and pitch defense using the Stage 2 rubric; the combined results determine final rankings and awards.</p></div></article>
        </div>
      </div>
      <aside class="prize-card">
        <span>Prizes across every module</span>
        <div><strong>PKR 15,000</strong><p>Winner · Shield · Certificate</p></div>
        <div><strong>PKR 10,000</strong><p>Runner-up · Shield · Certificate</p></div>
      </aside>
    </section>

    <section id="schedule" class="section schedule-section">
      <div class="section-heading"><span>Final schedule · times in PKT</span><h2>Two days at a glance</h2></div>
      <p class="schedule-notice">Registration desks on both days: EE Lobby, ground floor.</p>
      <div class="schedule-grid">
        <article class="schedule-card">
          <div class="schedule-card-heading"><span>DECEMBER 17 · STAGE 1</span><h3>Exhibition · Library, 1st Floor</h3></div>
          <ol class="schedule-list">
            <li><time>9:00–10:00 AM</time><div><strong>Registration desks</strong><p>Participant registration and check-in at the EE Lobby, ground floor.</p></div></li>
            <li><time>10:30–11:00 AM</time><div><strong>Opening</strong><p>To be announced.</p></div></li>
            <li><time>11:00 AM–2:00 PM</time><div><strong>Exhibition · session 1</strong><p>Exhibition tables are open. Judges may visit any desk at their convenience.</p></div></li>
            <li><time>2:00–2:30 PM</time><div><strong>Break</strong><p>A short break during the exhibition.</p></div></li>
            <li><time>2:30–5:00 PM</time><div><strong>Exhibition · session 2</strong><p>Exhibition continues; judges may visit any desk at their convenience. Tables close at 5:00 PM.</p></div></li>
            <li><time>4:30 PM</time><div><strong>Day 1 results announced</strong><p>At the Library, 1st Floor venue.</p></div></li>
          </ol>
        </article>
        <article class="schedule-card">
          <div class="schedule-card-heading"><span>DECEMBER 18 · STAGE 2</span><h3>Finalist Pitches · EE Seminar Hall</h3></div>
          <ol class="schedule-list">
            <li><time>9:00–10:00 AM</time><div><strong>Registration desks</strong><p>Finalist registration and event check-in at the EE Lobby, ground floor.</p></div></li>
            <li><time>10:00 AM–2:00 PM</time><div><strong>Break</strong><p>No exhibition or participant presence is required during this break.</p></div></li>
            <li><time>2:15 PM</time><div><strong>Entry to EE Seminar Hall</strong><p>Finalists and attendees enter the hall ahead of the program.</p></div></li>
            <li><time>2:30–3:40 PM</time><div><strong>Pitches & presentations · session 1</strong><p>Finalist presentations and judge questions.</p></div></li>
            <li><time>3:40–4:00 PM</time><div><strong>Short break</strong><p>Up to 20 minutes.</p></div></li>
            <li><time>4:00–5:00 PM</time><div><strong>Pitches, Q&amp;A & closing</strong><p>Remaining presentations, judge questions, results announcement, and closing program.</p></div></li>
          </ol>
        </article>
      </div>
    </section>

    ${publicFinalWinnersView()}

    <section class="section fees">
      <div class="section-heading"><span>Participation</span><h2>Registration details</h2></div>
      <div class="card-grid four">
        ${feeCard('PKR 1,100', 'Solo entry')}
        ${feeCard('PKR 1,000', 'Per member · teams of 2+')}
        ${feeCard('PKR 149', 'Day 2 attendee pass')}
        ${feeCard('Included', 'Finalist refreshments')}
      </div>
    </section>
    <section id="contact" class="section contact-section">
      <div class="contact-copy">
        <div class="section-heading"><span>Need help?</span><h2>Contact the organizers</h2></div>
        <p>Send the organizing team a question about registration, the schedule, or event participation.</p>
        <a href="mailto:mobilix.cui@gmail.com">mobilix.cui@gmail.com</a>
      </div>
      <form id="contact-form" class="contact-form">
        <label>Your name<input name="name" autocomplete="name" maxlength="100" required /></label>
        <label>Your email<input name="email" type="email" autocomplete="email" maxlength="254" required /></label>
        <label>Message<textarea name="message" rows="5" maxlength="4000" required></textarea></label>
        <p class="form-help">Your message will be sent to the event organizers through EmailJS.</p>
        <p id="contact-status" class="contact-status" role="status" aria-live="polite"></p>
        <button class="btn primary" type="submit">Send message</button>
      </form>
    </section>
  </main>
  <footer><div class="brand"><span class="brand-mark">A</span><span>APP DEVELOPMENT EXHIBITION</span></div><p>APP DEVELOPMENT EXHIBITION · COMSATS University Islamabad</p></footer>`;
}

function publicFinalWinnersView() {
  if (!state.event.finalWinnersAnnounced) return '';
  const results = Array.isArray(state.event.finalWinners) ? state.event.finalWinners : [];
  return `<section id="final-results" class="section final-results-public"><div class="section-heading"><span>Official Stage 2 results</span><h2>Final winners</h2></div>
    <div class="card-grid three">${results.map(result => `<article class="info-card final-result-card"><span>${escapeHtml(result.module)}</span>${(Array.isArray(result.standings) ? result.standings : []).filter(team => team.rank <= 2).map(team => `<div class="public-final-rank"><strong>${team.rank === 1 ? 'Winner' : 'Runner-up'}</strong><h3>${escapeHtml(team.projectTitle)}</h3><p>Team ${escapeHtml(team.teamNumber)} · ${Number(team.averageScore).toFixed(1)} average</p></div>`).join('') || '<p>No checked-in finalists competed in this module.</p>'}</article>`).join('')}</div>
  </section>`;
}

function moduleCard(number, title, type, copy, advance) {
  return `<article class="info-card"><div class="card-number">${number}</div><span>${type}</span><h3>${title}</h3><p>${copy}</p><b>${advance}</b></article>`;
}
function feeCard(price, label) {
  return `<article class="fee-card"><strong>${price}</strong><span>${label}</span></article>`;
}

function login() {
  const tab = location.hash.includes('admin') ? 'admin' : 'judge';
  return `${header()}
    <main class="portal-shell">
      <section class="login-panel">
        <div class="login-copy"><span class="eyebrow">APP DEVELOPMENT EXHIBITION Secure Access</span><h1>Event operations<br/>portal</h1><p>Sign in to the role assigned by the organizing team.</p></div>
        <div class="login-form-card">
          <div class="tabs"><button class="${tab === 'judge' ? 'active' : ''}" data-login-tab="judge">Judge Login</button><button class="${tab === 'admin' ? 'active' : ''}" data-login-tab="admin">Admin Login</button></div>
          ${tab === 'judge' ? judgeLoginForm() : adminLoginForm()}
        </div>
      </section>
    </main>`;
}

function judgeLoginForm() {
  return `<form id="judge-login" class="auth-form">
    <label>Full name<input id="judge-name" autocomplete="username" maxlength="121" required /></label>
    <label>Password<span class="password-input-wrap"><input id="judge-password" type="password" autocomplete="current-password" placeholder="type password" required /><button class="password-toggle" type="button" data-password-toggle="judge-password" aria-label="Show password" aria-pressed="false">Show</button></span></label>
    <p class="form-help">Enter your name as registered and the password provided by the Admin.</p>
    <button class="btn primary full" type="submit">Open Judge Portal</button>
  </form>`;
}

function judgeCanAccessStage(judge, stage) {
  const assignedStage = judge?.assignedStage || 'Both';
  return assignedStage === 'Both' || assignedStage === `Stage ${stage}`;
}

function stageIsOpen(stage) {
  return stage === 1 ? state.event.stage1Open === true : state.event.stage2Unlocked === true;
}

function judgeStageAccessDenied(stage) {
  return `${header()}<main class="judge-directory"><a class="back-link" href="#/judge">← Judge Portal</a><div class="empty-state"><div>◎</div><h2>Stage ${stage} is not assigned to your account</h2><p>Contact the event admin if you need access to this evaluation stage.</p></div></main>`;
}

function adminLoginForm() {
  return `<form id="admin-login" class="auth-form">
    <label>Email address<input id="admin-email" type="email" autocomplete="username" placeholder="name@example.com" required /></label>
    <label>Password<span class="password-input-wrap"><input id="admin-password" type="password" autocomplete="current-password" placeholder="type password" required /><button class="password-toggle" type="button" data-password-toggle="admin-password" aria-label="Show password" aria-pressed="false">Show</button></span></label>
    <p class="form-help">Authorized organizing committee access only.</p>
    <button class="btn primary full" type="submit">Open Admin Control Center</button>
  </form>`;
}

function adminPortal() {
  if (!authStateReady) return '';
  if (verifiedPortalRole !== 'admin' || !auth.currentUser) {
    location.hash = '#/login/admin';
    return '';
  }
  activeAdminView = 'overview';
  const sidebarHidden = localStorage.getItem('mobilix_admin_sidebar_hidden') === 'true';
  return `${header()}
  <main class="dashboard ${sidebarHidden ? 'sidebar-hidden' : ''}">
    <aside class="sidebar" id="admin-sidebar">
      <div class="sidebar-title"><span>Admin</span><strong>Control Center</strong></div>
      <button class="side-link active" data-admin-view="overview"><span>▦</span> Overview</button>
      <button class="side-link" data-admin-view="teams"><span>▣</span> Teams</button>
      <button class="side-link" data-admin-view="judges"><span>♙</span> Judge Roster</button>
      <button class="side-link" data-admin-view="venues"><span>⌂</span> Venues and tables</button>
      <button class="side-link" data-admin-view="checkin-day1"><span>＋</span> Live Check-in Day 1</button>
      <button class="side-link" data-admin-view="rubric-day1"><span>☷</span> Rubric Day 1</button>
      <button class="side-link" data-admin-view="checkin-day2"><span>＋</span> Live Check-in Day 2</button>
      <button class="side-link" data-admin-view="rubric-day2"><span>☷</span> Rubric Day 2</button>
      <button class="side-link" data-admin-view="monitor"><span>◉</span> Master Monitor</button>
      <a class="side-link" href="#/display/day1"><span>▤</span> Big Screen Display</a>
    </aside>
    <section class="dashboard-main">
      <div class="dashboard-nav-tools"><button class="btn secondary" type="button" data-action="toggle-sidebar" aria-controls="admin-sidebar" aria-expanded="${!sidebarHidden}">${sidebarHidden ? 'Show page navigation' : 'Hide page navigation'}</button></div>
      <section id="admin-content">${adminOverview()}</section>
    </section>
  </main>`;
}

function adminOverview() {
  const day1CheckIns = state.teams.filter(team => team.stage1CheckedIn !== false).length;
  const activeJudges = state.judges.filter(j => j.active).length;
  const occupied = state.teams.length;
  const finalists = state.teams.filter(team => team.promotedToStage2);
  const day2CheckIns = finalists.filter(team => team.stage2CheckedIn).length;
  const day2NotCheckedIn = finalists.length - day2CheckIns;
  return `<div class="dashboard-heading"><div><span>Operations dashboard</span><h1>Good day, Admin</h1></div><div class="heading-actions"><button class="btn secondary" data-action="change-admin-password">Change password</button><button class="btn secondary" data-action="backup">Download Full Backup</button><button class="btn danger" data-action="reset-portal" ${adminDataLoaded ? '' : 'disabled title="Waiting for live records to load"'}>Reset Portal</button></div></div>
  <div class="stats-grid">
    ${statCard(day1CheckIns, 'Day 1 check-ins', 'Teams checked in')}
    ${statCard(day2CheckIns, 'Day 2 check-ins', `${day2NotCheckedIn} finalist${day2NotCheckedIn === 1 ? '' : 's'} not checked in`)}
    ${statCard(activeJudges, 'Active judges', 'All stages')}
    ${statCard(occupied, 'Tables allocated', 'Live')}
    ${statCard(finalists.length, 'Stage 2 finalists', state.event.stage2Unlocked ? 'Unlocked' : 'Not promoted')}
  </div>
  <div class="admin-grid">
    <article class="panel"><div class="panel-heading"><div><span>Check-in activity</span><h3>Recent teams</h3></div><button class="text-button" data-admin-view-inline="checkin-day1">Open Day 1 desk →</button></div>${recentTeams()}</article>
    <article class="panel"><div class="panel-heading"><div><span>System</span><h3>Event configuration</h3></div></div>
      <label class="toggle-row"><span><strong>Stage 1 scoring open</strong><small>Allow judges to submit or replace Stage 1 scores</small></span><input type="checkbox" id="stage1-open-toggle" ${state.event.stage1Open === true ? 'checked' : ''}/></label>
      <label class="toggle-row"><span><strong>Stage 2 unlocked</strong><small>Allow finalist directory access and Stage 2 scoring</small></span><input type="checkbox" id="stage2-toggle" ${state.event.stage2Unlocked ? 'checked' : ''}/></label>
      <form id="stage1-cap-form" class="profile-edit-form stage1-cap-form">
        <label>Required Stage 1 evaluations<input name="maxStage1Evaluations" type="number" min="1" max="50" step="1" value="${Number(state.event.maxStage1Evaluations) || 5}" required /><small class="form-help">Every checked-in Stage 1 team must reach this count before promotion. New evaluations stop at this count.</small></label>
        <button class="btn secondary" type="submit">Save Stage 1 requirement</button>
      </form>
      <form id="stage2-min-form" class="profile-edit-form stage1-cap-form">
        <label>Required Stage 2 evaluations<input name="minStage2Evaluations" type="number" min="1" max="50" step="1" value="${Number(state.event.minStage2Evaluations) || 5}" required /><small class="form-help">Every checked-in Stage 2 finalist must reach this count before final winners can be announced.</small></label>
        <button class="btn secondary" type="submit">Save Stage 2 requirement</button>
      </form>
    </article>
    <article class="panel reset-note"><strong>Portal reset</strong><p>Clears team and judge records, evaluations and finalist controls. Rubrics, venues, and event settings stay as configured. Admin password confirmation is required.</p></article>
  </div>`;
}

function statCard(value, label, sub) {
  return `<article class="stat-card"><strong>${value}</strong><span>${label}</span><small>${sub}</small></article>`;
}

function teamProgressStatus(team) {
  const finalResults = Array.isArray(state.event.finalWinners) ? state.event.finalWinners : [];
  const finalStanding = state.event.finalWinnersAnnounced
    ? finalResults.flatMap(result => Array.isArray(result.standings) ? result.standings : []).find(result => result.teamId === team.id)
    : null;
  if (finalStanding) {
    return {
      label: finalStanding.rank === 1 ? 'Winner' : finalStanding.rank === 2 ? 'Runner-up' : `Rank ${finalStanding.rank}`,
      className: 'good',
      detail: 'Official Stage 2 result',
    };
  }
  if (team.promotedToStage2) {
    return {
      label: 'Stage 2 finalist',
      className: 'good',
      detail: team.stage2CheckedIn ? 'Day 2 checked in' : 'Day 2 not checked in',
    };
  }
  if (state.event.stage2Unlocked) return { label: 'Not qualified', className: '', detail: '' };
  return { label: 'Stage 1', className: '', detail: '' };
}

function stage2EvaluationCount(team) {
  if (!team.promotedToStage2) return 0;
  const recordedCount = Number(team.stage2EvalCount) || 0;
  const evaluationCount = Object.values(state.evaluations).filter(evaluation => evaluation.teamId === team.id && evaluation.stage === 2).length;
  return Math.max(recordedCount, evaluationCount);
}

function minimumEvaluationsForStage(stage) {
  return stage === 1
    ? Number(state.event.maxStage1Evaluations) || 5
    : Number(state.event.minStage2Evaluations) || 5;
}

function liveDisplayPage() {
  if (!localStorage.getItem('mobilix_admin_session')) {
    location.hash = '#/login/admin';
    return '';
  }
  const stage = location.hash.includes('/day2') ? 2 : 1;
  const teams = stage === 1 ? state.teams : state.teams.filter(team => team.promotedToStage2);
  const required = minimumEvaluationsForStage(stage);
  const counts = new Map();
  const stageEvaluations = Object.values(state.evaluations).filter(evaluation => evaluation.stage === stage);
  stageEvaluations.forEach(evaluation => counts.set(evaluation.teamId, (counts.get(evaluation.teamId) || 0) + 1));
  const completedTeams = teams.filter(team => (counts.get(team.id) || 0) >= required).length;
  const pendingTeams = teams.length - completedTeams;
  const activeJudges = state.judges.filter(judge => judge.active && judgeCanAccessStage(judge, stage)).length;
  const checkedInTeams = stage === 1
    ? teams.filter(team => team.stage1CheckedIn !== false).length
    : teams.filter(team => team.stage2CheckedIn).length;
  const requiredSlots = teams.length * required;
  const completedSlots = teams.reduce((total, team) => total + Math.min(counts.get(team.id) || 0, required), 0);
  const progress = teams.length ? Math.round(completedTeams / teams.length * 100) : 0;
  const modules = ['Theme-Based', 'FYP', 'Games'].map(module => {
    const moduleTeams = teams.filter(team => team.module === module);
    const completed = moduleTeams.filter(team => (counts.get(team.id) || 0) >= required).length;
    return { module, total: moduleTeams.length, completed, percent: moduleTeams.length ? Math.round(completed / moduleTeams.length * 100) : 0 };
  });
  const venueName = state.venues.find(venue => venue.stage === stage && (stage !== 1 || venue.name === 'Library, 1st Floor'))?.name
    || (stage === 1 ? 'Library, 1st Floor' : 'EE Seminar Hall');
  const dayLabel = stage === 1 ? 'December 17, 2026' : 'December 18, 2026';
  const checkinLabel = stage === 1 ? 'Teams checked in' : 'Finalists checked in';
  const checkinDetail = stage === 1
    ? `${checkedInTeams} checked in`
    : `${checkedInTeams} of ${teams.length} finalists`;
  return `<main class="event-display" id="live-display">
    <header class="event-display-header">
      <a class="event-display-brand" href="#/admin"><span class="brand-mark">A</span><span>APP DEVELOPMENT EXHIBITION<br /><small>LIVE EVENT DISPLAY</small></span></a>
      <div class="event-display-actions">
        <div class="event-display-day-toggle" role="group" aria-label="Select event day">
          <button type="button" data-display-day="1" aria-pressed="${stage === 1}">Day 1</button>
          <button type="button" data-display-day="2" aria-pressed="${stage === 2}">Day 2</button>
        </div>
        <button class="event-display-fullscreen" type="button" data-display-fullscreen>${document.fullscreenElement ? 'Exit full screen' : 'Enter full screen'}</button>
        <a class="event-display-exit" href="#/admin">Admin</a>
      </div>
    </header>
    <section class="event-display-intro">
      <span class="event-display-live"><i></i>${adminDataLoaded ? 'LIVE DATA CONNECTED' : 'CONNECTING TO LIVE DATA'}</span>
      <p>${dayLabel} · ${escapeHtml(venueName)}</p>
      <h1>Stage ${stage} <span>${stage === 1 ? 'Exhibition & Evaluation' : 'Finalist Pitches & Evaluation'}</span></h1>
      <div class="event-display-requirement">Teams need <strong>${required} completed evaluations</strong> to finish this stage.</div>
    </section>
    <section class="event-display-stats" aria-label="Event statistics">
      ${statCard(teams.length, stage === 1 ? 'Total teams' : 'Stage 2 finalists', stage === 1 ? 'Registered for Stage 1' : 'Promoted from Stage 1')}
      ${statCard(completedTeams, 'Teams fully evaluated', `${completedTeams} of ${teams.length} teams · ${required}/${required} evaluations`)}
      ${statCard(pendingTeams, 'Teams left with evaluations', `${required} evaluations required per team`)}
      ${statCard(activeJudges, 'Active judges', `Assigned to Stage ${stage}`)}
      ${statCard(stageEvaluations.length, 'Evaluations submitted', `${completedSlots} of ${requiredSlots} required slots fulfilled`)}
      ${statCard(checkedInTeams, checkinLabel, checkinDetail)}
    </section>
    <section class="event-display-progress panel">
      <div class="event-display-progress-heading"><div><span>STAGE COMPLETION</span><h2>${completedTeams} of ${teams.length} teams complete</h2></div><strong>${progress}%</strong></div>
      <div class="event-display-progress-track" role="progressbar" aria-label="Teams fully evaluated" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}"><i style="width:${progress}%"></i></div>
      <div class="event-display-progress-footer"><span>${pendingTeams} team${pendingTeams === 1 ? '' : 's'} still need evaluations</span><span>${completedSlots} / ${requiredSlots} required evaluation slots fulfilled</span></div>
    </section>
    <section class="event-display-modules" aria-label="Progress by competition module">
      ${modules.map(item => `<article class="event-display-module"><div><span>${escapeHtml(item.module)}</span><strong>${item.completed}/${item.total}</strong></div><div class="event-display-module-track"><i style="width:${item.percent}%"></i></div><small>${item.percent}% fully evaluated</small></article>`).join('')}
    </section>
    <footer class="event-display-footer"><span>Live evaluation progress · ${escapeHtml(venueName)}</span><span id="display-fullscreen-status" role="status"></span></footer>
  </main>`;
}

function checkedInTeamsForStage(stage) {
  return stage === 1
    ? state.teams.filter(team => team.stage1CheckedIn !== false)
    : state.teams.filter(team => team.promotedToStage2 && team.stage2CheckedIn);
}

function teamsBelowEvaluationRequirement(stage) {
  const required = minimumEvaluationsForStage(stage);
  return checkedInTeamsForStage(stage).map(team => ({
    team,
    count: Object.values(state.evaluations)
      .filter(evaluation => evaluation.teamId === team.id && evaluation.stage === stage).length,
  })).filter(item => item.count < required);
}

function showEvaluationRequirementDialog(stage, missingTeams) {
  const required = minimumEvaluationsForStage(stage);
  const teams = missingTeams.map(({ team, count }) =>
    `Team ${team.teamNumber} — ${team.projectTitle} (${count}/${required} evaluations)`).join('\n');
  openAdminDialog({
    title: `Stage ${stage} evaluations are incomplete`,
    description: `Each checked-in team needs at least ${required} judge evaluations before you can ${stage === 1 ? 'promote finalists' : 'announce final winners'}. Teams below the requirement:\n${teams}`,
    submitLabel: 'Got it',
    fields: [],
    onSubmit: async () => {},
  });
}

function recentTeams() {
  if (!state.teams.length) return `<div class="empty-mini"><strong>No teams checked in yet</strong><p>Use Live Check-In to register arriving teams.</p></div>`;
  return `<div class="table-list">${state.teams.slice(-5).reverse().map(team => `<div><strong>${escapeHtml(team.teamNumber)}</strong><span>${escapeHtml(team.projectTitle)}</span><b>${escapeHtml(team.venueName)} · ${escapeHtml(team.tableNumber)}</b></div>`).join('')}</div>`;
}

function checkinView() {
  return `<div class="dashboard-heading"><div><span>Day 1 registration desk</span><h1>Live Check-in Day 1</h1></div><span class="live-badge">● LIVE</span></div>
  <div class="admin-grid desk-grid">
    <article class="panel wide">
      <div class="panel-heading"><div><span>Team registration</span><h3>Enter team details</h3></div></div>
      <form id="checkin-form" class="checkin-form">
        <label>Team name<input name="teamName" required maxlength="100" placeholder="Team name" /></label>
        <label>Project name<input id="project-title" name="projectTitle" required maxlength="140" autofocus placeholder="Project name" /></label>
        <label>Competition category<select name="module" required><option>Theme-Based</option><option>FYP</option><option>Games</option></select></label>
        <label>Total team members<input id="total-members" name="totalMembers" type="number" min="1" max="10" value="1" required /><small class="form-help">Includes the team lead.</small></label>
        <label>Lead name<input name="leadName" required maxlength="100" placeholder="Full name" /></label>
        <label>Lead contact<input name="contact" required maxlength="100" placeholder="Phone number or email" /></label>
        <div class="team-number-preview"><strong>Assigned team / table number</strong><output id="next-team-number">${nextTeamNumber()}</output><small>Assigned automatically when the team is registered.</small></div>
        <label>Venue<select id="checkin-venue" name="venueId" required>${activeVenues().map(v => `<option value="${escapeHtml(v.id)}">${escapeHtml(v.name)} · ${capacityText(v)} spaces remaining</option>`).join('')}</select></label>
        <div class="span-2 members-editor"><div class="panel-heading"><div><span>Optional</span><h3>Additional team members</h3></div><button class="btn secondary" type="button" data-action="add-member">＋ Add member</button></div>
          <div class="member-table-wrap"><table class="member-table"><thead><tr><th>Name</th><th>Contact</th><th></th></tr></thead><tbody id="member-rows"></tbody></table></div>
          <p class="form-help">Add each member’s name and contact. The total count updates automatically.</p>
        </div>
        <label class="span-2">Tech stack / notes<input name="techStack" maxlength="300" placeholder="Optional" /></label>
        <button class="btn primary span-2" type="submit">Register team & open profile</button>
      </form>
    </article>
    <article class="panel"><div class="panel-heading"><div><span>Capacity</span><h3>Venue occupancy</h3></div></div><div id="venue-capacity">${venueCapacity()}</div></article>
  </div>`;
}

function day2CheckinView() {
  const finalists = state.teams.filter(team => team.promotedToStage2);
  const checkedInCount = finalists.filter(team => team.stage2CheckedIn).length;
  const notCheckedInCount = finalists.length - checkedInCount;
  return `<div class="dashboard-heading"><div><span>Day 2 finalist desk</span><h1>Live Check-in Day 2</h1></div><span class="live-badge">● LIVE</span></div>
    <div class="admin-grid desk-grid">
      <article class="panel wide">
        <div class="panel-heading"><div><span>Finalist check-in</span><h3>Confirm the team number</h3></div></div>
        <form id="day2-checkin-form" class="checkin-form day2-checkin-form">
          <label>Team number<input name="teamNumber" type="number" min="1" step="1" required placeholder="Enter team number" /></label>
          <label class="confirm-finalist"><span>Finalist confirmation</span><span class="checkbox-label"><input name="confirmFinalist" type="checkbox" required /> I confirm this team is a Stage 2 finalist.</span></label>
          <button class="btn primary span-2" type="submit">Confirm Day 2 check-in</button>
        </form>
        <div id="day2-checkin-feedback">${day2CheckinNotice()}</div>
        <p class="form-help">Day 2 check-in only confirms finalist attendance. No venue or table is assigned.</p>
      </article>
      <article class="panel">
        <div class="panel-heading"><div><span>Attendance</span><h3>Day 2 finalist check-ins</h3></div></div>
        <div class="day2-attendance-summary">
          <div><span>Checked in</span><strong class="day2-checkin-count">${checkedInCount}</strong></div>
          <div><span>Not checked in</span><strong class="day2-not-checked-in-count">${notCheckedInCount}</strong></div>
        </div>
        <p class="form-help">${finalists.length} Stage 2 finalists total</p>
        <button class="btn secondary day2-team-link" type="button" data-admin-view-inline="teams">View all team profiles →</button>
      </article>
      <article class="panel day2-finalists-panel">
        <div class="panel-heading"><div><span>Stage 2 roster</span><h3>Finalist teams</h3></div></div>
        <div id="day2-finalist-list" class="day2-finalist-list" role="list" aria-live="polite">${day2FinalistList()}</div>
      </article>
    </div>`;
}

function day2FinalistList() {
  const finalists = state.teams
    .filter(team => team.promotedToStage2)
    .slice()
    .sort((a, b) => Number(a.teamNumber) - Number(b.teamNumber));
  if (!finalists.length) {
    return '<div class="empty-mini"><strong>No Stage 2 finalists yet</strong><p>Promoted teams will appear here.</p></div>';
  }
  return finalists.map(team => `<div class="day2-finalist-row" role="listitem">
    <strong>Team ${escapeHtml(team.teamNumber)}</strong>
    <span>${escapeHtml(team.teamName || team.projectTitle)} · ${escapeHtml(team.projectTitle)} · ${escapeHtml(team.module)}</span>
    <span class="status-badge ${team.stage2CheckedIn ? 'good' : ''}">Day 2 ${team.stage2CheckedIn ? 'checked in' : 'not checked in'}</span>
  </div>`).join('');
}

function day2CheckinNotice() {
  if (!day2CheckinFeedback) return '';
  const { success, message, teamNumber } = day2CheckinFeedback;
  return `<div class="day2-checkin-notice ${success ? 'success' : 'error'}" role="${success ? 'status' : 'alert'}"><span class="notice-icon" aria-hidden="true">${success ? '✓' : '!'}</span><div><strong>${success ? 'Day 2 check-in confirmed' : 'Check-in not completed'}</strong><p>${success ? `Team ${escapeHtml(teamNumber)} is checked in as a Stage 2 finalist.` : escapeHtml(message)}</p></div></div>`;
}

function activeVenues() {
  return state.venues.filter(v => v.active && v.stage === 1);
}
function nextTeamNumber() {
  const used = new Set(state.teams.map(team => Number(team.teamNumber)).filter(Number.isSafeInteger));
  let number = 1;
  while (used.has(number)) number++;
  return number;
}
function occupiedCount(venue) {
  return Object.keys(venue.occupiedTables || {}).length;
}
function capacityText(venue) {
  return Math.max(0, venue.totalTables - occupiedCount(venue));
}
function venueCapacity() {
  return `<div class="capacity-list">${activeVenues().map(v => `<div><div><strong>${escapeHtml(v.name)}</strong><span>${occupiedCount(v)} / ${v.totalTables}</span></div><div class="progress"><i style="width:${Math.min(100, occupiedCount(v) / v.totalTables * 100)}%"></i></div></div>`).join('') || '<p>No active Stage 1 venues.</p>'}</div>`;
}

function teamsView() {
  const search = document.querySelector('#admin-team-search')?.value || '';
  const statusFilter = document.querySelector('#admin-team-stage1-filter')?.value || '';
  const moduleFilter = document.querySelector('#admin-team-module-filter')?.value || '';
  const venueFilter = document.querySelector('#admin-team-venue-filter')?.value || '';
  const day2Filter = document.querySelector('#admin-team-day2-filter')?.value || '';
  const sortFilter = document.querySelector('#admin-team-sort')?.value || 'team-number';
  const finalists = state.teams.filter(team => team.promotedToStage2).length;
  return `<div class="dashboard-heading"><div><span>Admin team directory</span><h1>All Teams</h1></div><button class="btn primary" data-admin-view-inline="checkin-day1">＋ Register team</button></div>
    ${state.event.stage2Unlocked ? `<div class="team-export-actions"><button class="btn secondary" data-action="finalists-pdf" ${finalists ? '' : 'disabled'}>Print / Save Top 13 Finalists PDF</button><span class="form-help">${finalists} finalist${finalists === 1 ? '' : 's'} · choose Save as PDF in the print dialog</span></div>` : ''}
    <label class="search-box admin-search">⌕<input id="admin-team-search" value="${escapeHtml(search)}" placeholder="Search team number, team, project, category, lead, or venue" /></label>
    <div class="team-filter-tools">
      <select id="admin-team-stage1-filter"><option value="" ${statusFilter === '' ? 'selected' : ''}>All Stage 1 statuses</option><option value="not-evaluated" ${statusFilter === 'not-evaluated' ? 'selected' : ''}>Not evaluated</option><option value="in-progress" ${statusFilter === 'in-progress' ? 'selected' : ''}>Evaluations started</option><option value="at-cap" ${statusFilter === 'at-cap' ? 'selected' : ''}>At evaluation cap</option></select>
      <select id="admin-team-module-filter"><option value="" ${moduleFilter === '' ? 'selected' : ''}>All modules</option>${['Theme-Based', 'FYP', 'Games'].map(module => `<option ${moduleFilter === module ? 'selected' : ''}>${module}</option>`).join('')}</select>
      <select id="admin-team-venue-filter"><option value="" ${venueFilter === '' ? 'selected' : ''}>All venues</option>${state.venues.map(venue => `<option value="${escapeHtml(venue.id)}" ${venueFilter === venue.id ? 'selected' : ''}>${escapeHtml(venue.name)}</option>`).join('')}</select>
      <select id="admin-team-day2-filter"><option value="" ${day2Filter === '' ? 'selected' : ''}>All Day 2 statuses</option><option value="checked-in" ${day2Filter === 'checked-in' ? 'selected' : ''}>Finalists checked in</option><option value="not-checked-in" ${day2Filter === 'not-checked-in' ? 'selected' : ''}>Finalists not checked in</option></select>
      <select id="admin-team-sort">
        <option value="team-number" ${sortFilter === 'team-number' ? 'selected' : ''}>Sort by team number</option>
        <option value="stage1-high" ${sortFilter === 'stage1-high' ? 'selected' : ''}>Stage 1 score · highest first</option>
        <option value="stage1-low" ${sortFilter === 'stage1-low' ? 'selected' : ''}>Stage 1 score · lowest first</option>
        <option value="stage2-high" ${sortFilter === 'stage2-high' ? 'selected' : ''}>Stage 2 score · highest first</option>
        <option value="stage2-low" ${sortFilter === 'stage2-low' ? 'selected' : ''}>Stage 2 score · lowest first</option>
        <option value="overall-high" ${sortFilter === 'overall-high' ? 'selected' : ''}>Overall score · highest first</option>
        <option value="overall-low" ${sortFilter === 'overall-low' ? 'selected' : ''}>Overall score · lowest first</option>
      </select>
    </div>
    <p id="admin-team-results-count" class="form-help"></p>
    <div class="team-grid admin-team-grid">${state.teams.slice().sort((a, b) => Number(a.teamNumber) - Number(b.teamNumber)).map(team => {
      const status = teamProgressStatus(team);
      const scoreSummary = teamScoreSummary(team);
      const evaluations = Object.values(state.evaluations).filter(evaluation => evaluation.teamId === team.id);
      const stage1Count = evaluations.filter(evaluation => evaluation.stage === 1).length;
      const stage2Count = evaluations.filter(evaluation => evaluation.stage === 2).length;
      const stage1Required = minimumEvaluationsForStage(1);
      const stage2Required = minimumEvaluationsForStage(2);
      return `
      <button class="team-card admin-team-card" type="button" data-team-profile="${escapeHtml(team.id)}" data-team-search="${escapeHtml(`${team.teamNumber} ${team.teamName || ''} ${team.projectTitle} ${team.module} ${team.leadName || ''} ${team.venueName || ''}`.toLowerCase())}" data-stage1-count="${stage1Count}" data-stage1-average="${scoreSummary.stage1Average ?? ''}" data-stage2-average="${scoreSummary.stage2Average ?? ''}" data-team-average="${scoreSummary.average ?? ''}" data-team-module="${escapeHtml(team.module)}" data-team-venue="${escapeHtml(team.venueId || '')}" data-team-day2="${team.promotedToStage2 ? (team.stage2CheckedIn ? 'checked-in' : 'not-checked-in') : 'not-finalist'}" data-team-number="${Number(team.teamNumber) || 0}">
        <div class="team-card-top"><strong>Team ${escapeHtml(team.teamNumber)}</strong><span class="status-badge ${status.className}">${status.label}</span></div>
        ${status.detail ? `<span class="status-badge day2-team-status ${team.stage2CheckedIn ? 'good' : ''}">${status.detail}</span>` : ''}
        <h3>${escapeHtml(team.teamName || team.leadName || 'Unnamed team')}</h3><p>${escapeHtml(team.projectTitle)} · ${escapeHtml(team.module)}</p>
        <div class="team-location"><span>${escapeHtml(team.venueName || 'Venue not set')}</span><b>Table ${escapeHtml(team.tableNumber || team.teamNumber)}</b></div>
        <div class="team-score-summary"><span>Stage 1 <b>${scoreSummary.stage1Average === null ? '—' : `${scoreSummary.stage1Average.toFixed(1)} avg`} · ${stage1Count}/${stage1Required} eval</b></span><span>Stage 2 <b>${team.promotedToStage2 ? `${scoreSummary.stage2Average === null ? '—' : `${scoreSummary.stage2Average.toFixed(1)} avg`} · ${stage2Count}/${stage2Required} eval` : 'Not a finalist'}</b></span><span>Overall <b>${scoreSummary.average === null ? '—' : `${scoreSummary.average.toFixed(1)} avg`}</b></span></div>
        <strong class="text-button">View team profile →</strong>
      </button>`;
    }).join('') || '<div class="empty-mini"><strong>No teams registered yet</strong><p>Register a team from Live Check-In.</p></div>'}
      <div id="team-search-empty" class="empty-mini" style="display:none">No teams match these filters.</div>
    </div>`;
}

function teamScoreSummary(team) {
  const evaluations = Object.values(state.evaluations).filter(evaluation => evaluation.teamId === team.id);
  const average = scores => {
    const validScores = scores.map(evaluation => Number(evaluation.totalScore)).filter(Number.isFinite);
    return validScores.length ? validScores.reduce((sum, score) => sum + score, 0) / validScores.length : null;
  };
  const stage1 = evaluations.filter(evaluation => evaluation.stage === 1);
  const stage2 = evaluations.filter(evaluation => evaluation.stage === 2);
  return {
    stage1Average: average(stage1),
    stage2Average: average(stage2),
    average: average(evaluations),
  };
}

function teamProfileView() {
  const team = state.teams.find(item => item.id === selectedTeamProfileId);
  if (!team) return `<div class="dashboard-heading"><div><span>Admin team directory</span><h1>Team profile unavailable</h1></div><button class="btn secondary" data-admin-view-inline="teams">← All teams</button></div>`;
  const members = Array.isArray(team.members) ? team.members : [];
  const status = teamProgressStatus(team);
  return `<div class="dashboard-heading"><div><span>Team ${escapeHtml(team.teamNumber)} · Profile</span><h1>${escapeHtml(team.teamName || team.leadName || 'Team profile')}</h1></div><div class="heading-actions"><button class="btn secondary" data-admin-view-inline="teams">← All teams</button><button class="btn danger" data-remove-team="${escapeHtml(team.id)}">Remove team</button></div></div>
    <div class="team-profile-grid">
      <article class="panel"><div class="panel-heading"><div><span>Registration</span><h3>${escapeHtml(team.projectTitle)}</h3></div><span class="status-badge ${status.className}">${status.label}</span></div>
        <form id="team-identifiers-form" class="profile-edit-form">
          <label>Team number<input name="teamNumber" type="number" min="1" step="1" required value="${escapeHtml(team.teamNumber)}" /></label>
          <label>Table number<input name="tableNumber" maxlength="40" required value="${escapeHtml(team.tableNumber || team.teamNumber)}" /></label>
          <button class="btn secondary" type="submit">Save team & table numbers</button>
        </form>
        <dl class="profile-details">
          <div><dt>Competition category</dt><dd>${escapeHtml(team.module)}</dd></div>
          <div><dt>Team number / table</dt><dd>${escapeHtml(team.teamNumber)} / ${escapeHtml(team.tableNumber || team.teamNumber)}</dd></div>
          <div><dt>Venue</dt><dd>${escapeHtml(team.venueName || '—')}</dd></div>
          <div><dt>Team size</dt><dd>${escapeHtml(team.totalMembers || members.length + 1)}</dd></div>
          <div><dt>Lead</dt><dd>${escapeHtml(team.leadName || '—')} · ${escapeHtml(team.contact || '—')}</dd></div>
          <div><dt>Tech stack / notes</dt><dd>${escapeHtml(team.techStack || '—')}</dd></div>
          <div><dt>Day 1 check-in</dt><dd>${team.stage1CheckedIn === false ? 'Not checked in' : 'Checked in'}</dd></div>
          <div><dt>Day 2 check-in</dt><dd>${team.promotedToStage2 ? (team.stage2CheckedIn ? 'Checked in' : 'Not checked in') : 'Not a finalist'}</dd></div>
          <div><dt>Final result</dt><dd>${state.event.finalWinnersAnnounced ? (status.detail === 'Official Stage 2 result' ? status.label : 'Not ranked') : 'Not announced'}</dd></div>
        </dl>
        <h3 class="subsection-title">Additional members</h3>
        ${members.length ? `<div class="member-table-wrap"><table class="member-table"><thead><tr><th>Name</th><th>Contact</th></tr></thead><tbody>${members.map(member => `<tr><td>${escapeHtml(typeof member === 'string' ? member : member.name)}</td><td>${escapeHtml(typeof member === 'string' ? '—' : member.contact || '—')}</td></tr>`).join('')}</tbody></table></div>` : '<p class="form-help">No additional members recorded.</p>'}
      </article>
      <div class="evaluation-profile-list">${evaluationProfilePanel(team, 1)}${evaluationProfilePanel(team, 2)}</div>
    </div>`;
}

function evaluationProfilePanel(team, stage) {
  const evaluations = Object.values(state.evaluations).filter(evaluation => evaluation.teamId === team.id && evaluation.stage === stage);
  const criteria = criteriaForModule(team.module);
  return `<article class="panel evaluation-profile-panel"><div class="panel-heading"><div><span>View-only judge scores · ${evaluations.length} evaluations</span><h3>Stage ${stage} · ${stage === 1 ? 'Exhibition' : 'Final Pitches'}</h3></div><strong>${Number(team[`stage${stage}AvgScore`] || 0).toFixed(1)} avg</strong></div>
    ${evaluations.map(evaluation => `<details class="readonly-evaluation"><summary class="evaluation-profile-heading"><strong>${escapeHtml(evaluation.judgeName || 'Judge')}</strong><b>${Number(evaluation.totalScore || 0)} / 100</b></summary>
      ${evaluationUsesRubric(evaluation, criteria) ? `<div class="score-breakdown">${criteria.map(criterion => `<span>${escapeHtml(criterion.title)} <b>${Number(evaluation.scores?.[criterion.id] || 0)} / ${criterion.maxScore}</b></span>`).join('')}</div>` : '<p>This evaluation was submitted under an earlier rubric. Its recorded total is unchanged.</p>'}
      ${evaluation.remarks ? `<p>${escapeHtml(evaluation.remarks)}</p>` : ''}</details>`).join('') || '<div class="empty-mini">No evaluation submitted for this stage.</div>'}
  </article>`;
}

function venuesView() {
  return `<div class="dashboard-heading"><div><span>Physical setup</span><h1>Venues & Tables</h1></div><button class="btn primary" data-action="add-venue">＋ Add venue</button></div>
  <article class="panel"><div class="table-admin">${state.venues.map(v => `<div class="venue-row"><div class="venue-icon">⌂</div><div><strong>${escapeHtml(v.name)}</strong><span>Stage ${v.stage} · ${v.totalTables} tables · ${capacityText(v)} remaining</span></div><span class="status-badge ${v.active ? 'good' : ''}">${v.active ? 'Active' : 'Inactive'}</span><div class="row-actions"><button class="icon-button" data-toggle-venue="${escapeHtml(v.id)}" title="Activate or deactivate">◉</button><button class="icon-button danger-icon" data-remove-venue="${escapeHtml(v.id)}" title="Remove venue">×</button></div></div>`).join('') || '<div class="empty-mini">No venues configured.</div>'}</div></article>`;
}

function judgesView() {
  const search = document.querySelector('#judge-search')?.value || '';
  return `<div class="dashboard-heading"><div><span>Evaluation access</span><h1>Judge Roster</h1></div><button class="btn primary" data-action="add-judge">＋ Add judge</button></div>
  <label class="search-box admin-search">⌕<input id="judge-search" value="${escapeHtml(search)}" placeholder="Search judges by name, stage, or venue" /></label>
  <article class="panel"><div class="table-admin"><div class="table-head judge-table-head"><span>Judge</span><span>Stage</span><span>Progress</span><span>Status</span><span>Actions</span></div>${state.judges.map(j => `<div class="judge-row" data-judge-search="${escapeHtml(`${j.fullName} ${j.assignedStage} ${j.assignedVenue || ''} ${j.teamLimit || ''}`.toLowerCase())}">
    <div><strong>${escapeHtml(j.fullName)}</strong><span>${escapeHtml(j.designation || j.department || 'Judge')}</span><small>${escapeHtml(j.assignedVenue || 'No default venue')} · ${Number(j.teamLimit) > 0 ? `${Number(j.teamLimit)} teams` : 'No team limit'}</small></div>
    <span>${escapeHtml(j.assignedStage || 'Both')}</span>
    <span>${judgeProgress(j.id)} evaluations</span><span class="status-badge ${j.active ? 'good' : ''}">${j.active ? 'Active' : 'Inactive'}</span>
    <div class="row-actions"><button class="btn secondary compact" data-change-judge-password="${escapeHtml(j.id)}" aria-label="Change password for ${escapeHtml(j.fullName)}">Change password</button><button class="btn secondary compact" data-judge-profile="${escapeHtml(j.id)}">Profile</button><button class="icon-button danger-icon" data-remove-judge="${escapeHtml(j.id)}" title="Remove judge">×</button></div>
  </div>`).join('') || '<div class="empty-mini">No judges registered.</div>'}  <div id="judge-search-empty" class="empty-mini" style="display:none">No judges match your search.</div></div></article>`;
}
function judgeProgress(judgeId) {
  return Object.values(state.evaluations).filter(e => e.judgeId === judgeId).length;
}

function judgeProfileView() {
  const judge = state.judges.find(item => item.id === selectedJudgeProfileId);
  if (!judge) return `<div class="dashboard-heading"><div><span>Judge roster</span><h1>Judge profile unavailable</h1></div><button class="btn secondary" data-admin-view-inline="judges">← Judge roster</button></div>`;
  const evaluations = Object.values(state.evaluations).filter(evaluation => evaluation.judgeId === judge.id);
  const evaluatedTeamIds = new Set(evaluations.map(evaluation => evaluation.teamId));
  const stage1 = evaluations.filter(evaluation => evaluation.stage === 1);
  const stage2 = evaluations.filter(evaluation => evaluation.stage === 2);
  const avg = evaluations.length ? evaluations.reduce((sum, evaluation) => sum + Number(evaluation.totalScore || 0), 0) / evaluations.length : 0;
  const assignedVenueId = judge.defaultVenueId || state.venues.find(venue => venue.name === judge.assignedVenue)?.id || '';
  return `<div class="dashboard-heading"><div><span>Judge profile</span><h1>${escapeHtml(judge.fullName)}</h1></div><div class="heading-actions"><button class="btn secondary" data-admin-view-inline="judges">← Judge roster</button><button class="btn danger" data-remove-judge="${escapeHtml(judge.id)}">Remove judge</button></div></div>
    <div class="stats-grid judge-stats">
      ${statCard(evaluatedTeamIds.size, 'Teams evaluated', 'Unique teams')}
      ${statCard(stage1.length, 'Stage 1 evaluations', 'Submitted')}
      ${statCard(stage2.length, 'Stage 2 evaluations', 'Submitted')}
      ${statCard(avg.toFixed(1), 'Average score', 'Across submissions')}
    </div>
    <div class="team-profile-grid">
      <article class="panel">
        <div class="panel-heading"><div><span>${escapeHtml(judge.assignedStage || 'Both stages')}</span><h3>${escapeHtml(judge.designation || judge.department || 'Judge')}</h3></div><span class="status-badge ${judge.active ? 'good' : ''}">${judge.active ? 'Active' : 'Inactive'}</span></div>
        <form id="judge-assignment-form" class="profile-edit-form">
          <label>Evaluation stage<select name="assignedStage"><option value="Stage 1" ${(judge.assignedStage || 'Both') === 'Stage 1' ? 'selected' : ''}>Stage 1 only</option><option value="Stage 2" ${judge.assignedStage === 'Stage 2' ? 'selected' : ''}>Stage 2 only</option><option value="Both" ${(judge.assignedStage || 'Both') === 'Both' ? 'selected' : ''}>Both stages</option></select></label>
          <label>Default venue<select name="defaultVenueId"><option value="">No default venue</option>${state.venues.map(venue => `<option value="${escapeHtml(venue.id)}" ${venue.id === assignedVenueId ? 'selected' : ''}>${escapeHtml(venue.name)} · Stage ${venue.stage}</option>`).join('')}</select></label>
          <label>Team assignment limit<input name="teamLimit" type="number" min="0" max="200" step="1" value="${Number(judge.teamLimit) || 0}" required /><small class="form-help">Set 0 for no limit.</small></label>
          <button class="btn primary" type="submit">Save judge assignment</button>
        </form>
        <p class="form-help">Default assignments are roster guidance; judge score submissions remain in the Judge Portal.</p>
      </article>
      <article class="panel"><div class="panel-heading"><div><span>Submitted scores · view-only</span><h3>Evaluation history</h3></div></div>
        ${evaluations.slice().sort((a, b) => Number(a.stage) - Number(b.stage)).map(evaluation => {
          const team = state.teams.find(item => item.id === evaluation.teamId);
          return `<div class="judge-history-row"><div><strong>Stage ${evaluation.stage} · ${escapeHtml(team?.teamName || team?.projectTitle || evaluation.teamNumber || 'Removed team')}</strong><small>${escapeHtml(team?.projectTitle || '')}</small></div><b>${Number(evaluation.totalScore || 0)} / 100</b>${team ? `<button class="text-button" data-team-profile="${escapeHtml(team.id)}">Team profile →</button>` : ''}</div>`;
        }).join('') || '<div class="empty-mini">No evaluations submitted yet.</div>'}
      </article>
    </div>`;
}

function rubricsView() {
  return rubricDay1View();
}
function rubricDay1View() {
  return rubricManagementPage('Rubric Day 1', 'Day 1 · Exhibition Floor');
}
function rubricDay2View() {
  return rubricManagementPage('Rubric Day 2', 'Day 2 · Finalist Pitches');
}
function rubricManagementPage(title, stageTitle) {
  return `<div class="dashboard-heading"><div><span>Category-specific evaluation sheets · ${escapeHtml(stageTitle)}</span><h1>${escapeHtml(title)}</h1></div></div>
    <p class="form-help">Each competition category uses its own 100-mark rubric for judging.</p>
    <div class="rubric-category-list">${rubricCategories.map(category => rubricPanel(category.key, category.title)).join('')}</div>`;
}
function rubricPanel(key, title) {
  const criteria = state.rubrics.categoryCriteria[key];
  const total = criteria.reduce((sum, c) => sum + Number(c.weight), 0);
  return `<article class="panel rubric-panel"><div class="panel-heading"><div><span>${total === 100 && scoreTotalIs100(criteria) ? 'Valid total · 100%' : `Invalid total · ${total}% weight / ${criteria.reduce((sum, c) => sum + Number(c.maxScore), 0)} marks`}</span><h3>${title}</h3></div><button class="btn secondary" data-add-criterion="${key}">＋ Add criterion</button></div>${criteria.map(c => `<div class="criterion-row"><span class="drag">⠿</span><div><strong>${escapeHtml(c.title)}</strong><p>${escapeHtml(c.description)}</p></div><div class="criterion-score">${c.maxScore}<small>pts</small></div><div class="criterion-weight">${c.weight}%</div><button class="icon-button" data-remove-criterion="${key}:${c.id}" title="Remove">×</button></div>`).join('')}</article>`;
}

function leaderboardView() {
  const modules = ['Theme-Based', 'FYP', 'Games'];
  return `<div class="dashboard-heading"><div><span>Shortlisting</span><h2>Finalist rankings</h2></div></div>${modules.map(module => {
    const teams = state.teams.filter(t => t.module === module).sort((a, b) => (b.stage1AvgScore || 0) - (a.stage1AvgScore || 0));
    const limit = module === 'Games' ? 3 : 5;
    return `<article class="panel leaderboard-panel"><div class="panel-heading"><div><span>Module leaderboard</span><h3>${module}</h3></div><span class="limit-badge">Top ${limit}</span></div>${teams.length ? `<div class="rank-list">${teams.map((team, i) => `<div class="${team.promotedToStage2 ? 'promoted' : ''}"><b>${i + 1}</b><strong>${escapeHtml(team.teamNumber)} · ${escapeHtml(team.projectTitle)}</strong><span>${Number(team.stage1AvgScore || 0).toFixed(1)} pts</span><small>${teamProgressStatus(team).label}</small></div>`).join('')}</div>` : '<div class="empty-mini"><strong>No ${module} teams yet</strong></div>'}</article>`;
  }).join('')}`;
}

function monitorView() {
  return `<div class="dashboard-heading"><div><span>Live status</span><h1>Master Monitor</h1></div><div class="heading-actions"><button class="btn primary" data-action="promote">Promote Top Finalists</button><button class="btn primary" data-action="announce-winners">${state.event.finalWinnersAnnounced ? 'Update Final Winners' : 'Announce Final Winners'}</button><button class="btn secondary" data-action="backup">JSON Backup</button><button class="btn secondary" data-action="csv">CSV Export</button></div></div>
  ${finalResultsFeedback ? `<div class="day2-checkin-notice ${finalResultsFeedback.success ? 'success' : 'error'}" role="${finalResultsFeedback.success ? 'status' : 'alert'}"><span class="notice-icon" aria-hidden="true">${finalResultsFeedback.success ? '✓' : '!'}</span><div><strong>${finalResultsFeedback.success ? 'Final results announced' : 'Winners not announced'}</strong><p>${escapeHtml(finalResultsFeedback.message)}</p></div></div>` : ''}
  <article class="panel"><div class="table-admin"><div class="table-head monitor-head"><span>Team</span><span>Project</span><span>Venue / Table</span><span>Stage 1</span><span>Stage 2</span><span>Team status</span></div>${state.teams.map(team => {
    const status = teamProgressStatus(team);
    const stage1Requirement = minimumEvaluationsForStage(1);
    const stage2Requirement = minimumEvaluationsForStage(2);
    return `<div class="monitor-row"><strong>${escapeHtml(team.teamNumber)}</strong><span>${escapeHtml(team.projectTitle)}<small>${escapeHtml(team.module)}</small></span><span>${escapeHtml(team.venueName)} · ${escapeHtml(team.tableNumber)}</span><span><b class="status-badge">${team.stage1Status || 'Pending'}</b><small>${team.stage1EvalCount || 0} / ${stage1Requirement} judges</small></span><span><b>${stage2EvaluationCount(team)} / ${stage2Requirement}</b><small>evaluations</small></span><span><b class="status-badge ${status.className}">${status.label}</b>${status.detail ? `<small>${status.detail}</small>` : ''}</span></div>`;
  }).join('') || '<div class="empty-mini"><strong>No team records</strong></div>'}</div></article>
  ${finalWinnersView()}
  ${leaderboardView()}`;
}

function finalWinnersView() {
  const results = Array.isArray(state.event.finalWinners) ? state.event.finalWinners : [];
  if (!state.event.finalWinnersAnnounced) {
    return `<article class="panel final-winners-panel"><div class="panel-heading"><div><span>Stage 2 scoring</span><h3>Final winners not announced</h3></div></div><p class="form-help">Announce results after every checked-in finalist has at least one Stage 2 judge evaluation.</p></article>`;
  }
  return `<article class="panel final-winners-panel"><div class="panel-heading"><div><span>Stage 2 scoring</span><h3>Final winners</h3></div><span class="status-badge good">Announced</span></div>
    ${results.map(result => `<section class="final-module-results"><h4>${escapeHtml(result.module)}</h4>${(Array.isArray(result.standings) ? result.standings : []).map(team => `<div class="final-result-row"><strong>${team.rank === 1 ? 'Winner' : team.rank === 2 ? 'Runner-up' : `Rank ${team.rank}`}</strong><span>Team ${escapeHtml(team.teamNumber)} · ${escapeHtml(team.projectTitle)}</span><b>${Number(team.averageScore).toFixed(1)} avg</b></div>`).join('') || '<p class="form-help">No checked-in finalists in this module.</p>'}</section>`).join('')}
  </article>`;
}

function judgePortal() {
  if (!authStateReady) return '';
  const session = JSON.parse(localStorage.getItem('mobilix_judge_session') || 'null');
  if (verifiedPortalRole !== 'judge' || !auth.currentUser || !session || session.id !== auth.currentUser.uid) {
    location.hash = '#/login';
    return '';
  }
  const judge = state.judges.find(item => item.id === session.id) || session;
  const route = location.hash;
  if (route.includes('/judge/evaluate/')) return judgeEvaluation(route);
  if (route.includes('/judge/stage/')) return judgeDirectory(route);
  const stages = [1, 2].filter(stage => judgeCanAccessStage(judge, stage));
  return `${header()}
    <main class="judge-shell">
      <div class="judge-heading"><div><span>Judge session</span><h1>Welcome, ${escapeHtml(session.fullName)}</h1></div><div class="judge-profile"><span>${escapeHtml(session.fullName.split(' ').map(n => n[0]).join('').slice(0, 2))}</span><div><strong>${escapeHtml(session.fullName)}</strong><small>${escapeHtml(session.designation || 'Judge')}</small></div></div></div>
      <div class="stage-cards">
        ${stages.includes(1) ? '<a class="stage-card" href="#/judge/stage/1"><div class="stage-icon">01</div><div><span>Exhibition floor</span><h2>Stage 1 Evaluation</h2><p>Review and score all checked-in teams.</p></div><b>Open directory →</b></a>' : ''}
        ${stages.includes(2) ? '<a class="stage-card final" href="#/judge/stage/2"><div class="stage-icon">02</div><div><span>Finalist pitches</span><h2>Stage 2 Evaluation</h2><p>Score Stage 2 finalists checked in for Day 2.</p></div><b>Open directory →</b></a>' : ''}
      </div>
      ${judgeRubricGuide()}
      <section class="judge-evaluation-history" aria-label="Your submitted evaluations">
        ${stages.map(stage => judgeEvaluationHistory(stage, judge.id)).join('')}
      </section>
    </main>`;
}

function judgeRubricGuide() {
  return `<section class="judge-rubric-guide" aria-label="Judging rubrics by category">
    <div class="section-heading"><span>Judge reference</span><h2>Rubrics by category</h2></div>
    <div class="judge-rubric-categories">${rubricCategories.map(category => {
      const criteria = state.rubrics.categoryCriteria[category.key];
      return `<details class="panel judge-rubric-category">
        <summary><strong>${escapeHtml(category.title)}</strong><b>100 marks</b></summary>
        <div class="judge-rubric-criteria">${criteria.map(criterion => `<article>
          <div><strong>${escapeHtml(criterion.title)}</strong><b>${criterion.maxScore} marks</b></div>
          <p>${escapeHtml(criterion.description)}</p>
        </article>`).join('')}</div>
      </details>`;
    }).join('')}</div>
  </section>`;
}

function judgeEvaluationHistory(stage, judgeId) {
  const evaluations = Object.values(state.evaluations)
    .filter(evaluation => evaluation.judgeId === judgeId && evaluation.stage === stage)
    .sort((a, b) => {
      const submittedAt = evaluation => evaluation.submittedAt?.toMillis?.() || Date.parse(evaluation.submittedAt) || 0;
      return submittedAt(b) - submittedAt(a);
    });
  return `<article class="panel judge-evaluation-history-panel">
    <div class="panel-heading"><div><span>Your submitted scores</span><h3>Stage ${stage} evaluations</h3></div><strong>${evaluations.length}</strong></div>
    ${evaluations.map(evaluation => {
      const team = state.teams.find(item => item.id === evaluation.teamId);
      const module = team?.module || evaluation.module;
      const criteria = module ? criteriaForModule(module) : [];
      const teamName = team?.teamName || team?.projectTitle || evaluation.teamNumber || 'Removed team';
      const emailPending = Boolean(localStorage.getItem(pendingEvaluationEmailKey(evaluation.id)));
      return `<details class="readonly-evaluation">
        <summary class="evaluation-profile-heading"><strong>Team ${escapeHtml(evaluation.teamNumber || team?.teamNumber || '')} · ${escapeHtml(teamName)}</strong><b>${Number(evaluation.totalScore || 0)} / 100</b></summary>
        ${evaluationUsesRubric(evaluation, criteria) ? `<div class="score-breakdown">${criteria.map(criterion => `<span>${escapeHtml(criterion.title)} <b>${Number(evaluation.scores?.[criterion.id] || 0)} / ${criterion.maxScore}</b></span>`).join('')}</div>` : '<p>This evaluation was submitted under an earlier rubric. Its recorded total is unchanged.</p>'}
        ${evaluation.remarks ? `<p>${escapeHtml(evaluation.remarks)}</p>` : ''}
        ${team ? `<a class="text-button" href="#/judge/evaluate/${stage}/${escapeHtml(team.id)}">View evaluation record →</a>` : ''}
        ${emailPending ? `<button class="btn secondary compact" type="button" data-retry-evaluation-email="${escapeHtml(evaluation.id)}">Retry score email</button>` : ''}
      </details>`;
    }).join('') || '<div class="empty-mini">No evaluations submitted for this stage yet.</div>'}
  </article>`;
}

function judgeDirectory(route) {
  const stage = Number(route.split('/').pop());
  const session = JSON.parse(localStorage.getItem('mobilix_judge_session') || 'null');
  const judge = state.judges.find(item => item.id === session.id) || session;
  if (![1, 2].includes(stage) || !judgeCanAccessStage(judge, stage)) return judgeStageAccessDenied(stage);
  if (!stageIsOpen(stage)) {
    return `${header()}<main class="judge-directory"><a class="back-link" href="#/judge">← Stage selection</a><div class="empty-state"><div>◷</div><h2>Stage ${stage} scoring is closed</h2><p>The Admin must open this stage before judges can submit or replace scores.</p></div></main>`;
  }
  let teams = stage === 1 ? state.teams : state.teams.filter(team => team.promotedToStage2 && team.stage2CheckedIn);
  const hasStage2Finalists = state.teams.some(team => team.promotedToStage2);
  const hasDay2Checkins = state.teams.some(team => team.promotedToStage2 && team.stage2CheckedIn);
  if (stage === 2 && !state.event.stage2Unlocked) teams = [];
  const query = document.querySelector('#team-search')?.value.toLower?.() || '';
  const moduleFilter = document.querySelector('#module-filter')?.value || '';
  const venueFilter = document.querySelector('#venue-filter')?.value || '';
  const evaluationFilter = document.querySelector('#evaluation-filter')?.value || '';
  const judgeId = session.id;
  if (moduleFilter) teams = teams.filter(team => team.module === moduleFilter);
  if (venueFilter) teams = teams.filter(team => team.venueId === venueFilter);
  if (evaluationFilter === 'not-evaluated') teams = teams.filter(team => !state.evaluations[`${stage}_${team.id}_${judgeId}`]);
  if (evaluationFilter === 'evaluated') teams = teams.filter(team => Boolean(state.evaluations[`${stage}_${team.id}_${judgeId}`]));
  if (stage === 1 && evaluationFilter === 'available') teams = teams.filter(team => (Number(team.stage1EvalCount) || 0) < (Number(state.event.maxStage1Evaluations) || 5));
  if (query) teams = teams.filter(t => `${t.teamNumber} ${t.teamName || ''} ${t.projectTitle} ${t.venueName} ${t.tableNumber} ${t.module}`.toLowerCase().includes(query));
  return `${header()}
    <main class="judge-directory">
      <a class="back-link" href="#/judge">← Stage selection</a>
      <div class="judge-heading directory-heading"><div><span>Stage ${stage} · ${stage === 1 ? 'Exhibition Floor' : 'Finalist Pitches'}</span><h1>Team directory</h1></div></div>
      ${stage === 2 && (!state.event.stage2Unlocked || !hasStage2Finalists || !hasDay2Checkins) ? `<div class="empty-state"><div>◎</div><h2>${hasStage2Finalists && state.event.stage2Unlocked ? 'No Day 2 check-ins yet' : 'No teams have been shortlisted for Stage 2 yet'}</h2><p>${hasStage2Finalists && state.event.stage2Unlocked ? 'Only Stage 2 finalists checked in for Day 2 appear in the judge directory.' : 'The Admin will promote finalists after Stage 1 closes.'}</p></div>` : `
      <div class="directory-tools">
        <label class="search-box">⌕<input id="team-search" value="${escapeHtml(query)}" placeholder="Search team number, project, venue, or module" /></label>
        <select id="module-filter"><option value="">All modules</option>${['Theme-Based', 'FYP', 'Games'].map(module => `<option ${moduleFilter === module ? 'selected' : ''}>${module}</option>`).join('')}</select>
        <select id="venue-filter"><option value="">All venues</option>${state.venues.filter(venue => venue.stage === stage).map(venue => `<option value="${escapeHtml(venue.id)}" ${venueFilter === venue.id ? 'selected' : ''}>${escapeHtml(venue.name)}</option>`).join('')}</select>
        <select id="evaluation-filter"><option value="">All evaluation statuses</option><option value="not-evaluated" ${evaluationFilter === 'not-evaluated' ? 'selected' : ''}>Not evaluated by me</option><option value="evaluated" ${evaluationFilter === 'evaluated' ? 'selected' : ''}>Evaluated by me</option>${stage === 1 ? `<option value="available" ${evaluationFilter === 'available' ? 'selected' : ''}>Still accepting judges</option>` : ''}</select>
      </div>
      <div class="team-grid">${teams.map(team => judgeTeamCard(team, stage, session.id)).join('') || '<div class="empty-mini"><strong>No teams match this search</strong></div>'}</div>`}
    </main>`;
}

function judgeTeamCard(team, stage, judgeId) {
  const evalId = `${stage}_${team.id}_${judgeId}`;
  const evaluated = Boolean(state.evaluations[evalId]);
  const cap = Number(state.event.maxStage1Evaluations) || 5;
  const count = Number(team.stage1EvalCount) || 0;
  const full = stage === 1 && !evaluated && count >= cap;
  const remaining = Math.max(0, cap - count);
  const action = evaluated ? `<a class="text-button" href="#/judge/evaluate/${stage}/${team.id}">View your evaluation →</a>`
    : full ? '<strong class="evaluation-cap-reached">Evaluation limit reached</strong>'
      : `<a class="text-button" href="#/judge/evaluate/${stage}/${team.id}">Evaluate team →</a>`;
  const status = teamProgressStatus(team);
  return `<article class="team-card" data-team-id="${escapeHtml(team.id)}"><div class="team-card-top"><strong>Team ${escapeHtml(team.teamNumber)}</strong><span class="team-card-status"><span class="status-badge ${status.className}">${status.label}</span><span class="status-badge ${evaluated ? 'good' : ''}">${evaluated ? 'Evaluated ✓' : 'Not Evaluated'}</span></span></div><h3>${escapeHtml(team.teamName || team.projectTitle)}</h3><p>${escapeHtml(team.projectTitle)} · ${escapeHtml(team.module)}</p><div class="team-location"><span>⌂ ${escapeHtml(team.venueName)}</span><b>${escapeHtml(team.tableNumber)}</b></div>${stage === 1 ? `<p class="evaluation-cap-status">This team is done with ${count} evaluations; ${remaining ? `${remaining} more ${remaining === 1 ? 'judge can' : 'judges can'} evaluate it.` : 'the evaluation limit is reached.'}</p>` : ''}${action}</article>`;
}

function judgeEvaluation(route) {
  const parts = route.split('/');
  const stage = Number(parts[3]);
  const teamId = parts[4];
  const session = JSON.parse(localStorage.getItem('mobilix_judge_session') || 'null');
  const judge = state.judges.find(item => item.id === session.id) || session;
  const evalId = `${stage}_${teamId}_${session.id}`;
  const existing = state.evaluations[evalId];
  if (![1, 2].includes(stage) || (!judgeCanAccessStage(judge, stage) && !existing)) return judgeStageAccessDenied(stage);
  const team = state.teams.find(t => t.id === teamId);
  if (!team) return judgePortal();
  if (!existing && !stageIsOpen(stage)) {
    return `${header()}<main class="judge-directory"><a class="back-link" href="#/judge/stage/${stage}">← Back to teams</a><div class="empty-state"><div>◷</div><h2>Stage ${stage} scoring is closed</h2><p>The Admin must open this stage before judges can submit scores.</p></div></main>`;
  }
  if (stage === 2 && !existing && (!state.event.stage2Unlocked || !team.promotedToStage2 || !team.stage2CheckedIn)) {
    return `${header()}<main class="judge-directory"><a class="back-link" href="#/judge/stage/2">← Back to teams</a><div class="empty-state"><div>◎</div><h2>This team is not available for Stage 2 evaluation</h2><p>Only promoted finalists checked in for Day 2 can be evaluated.</p></div></main>`;
  }
  const criteria = criteriaForModule(team.module);
  const draftKey = `draft_${session.id}_${stage}_${teamId}`;
  const draft = JSON.parse(localStorage.getItem(draftKey) || 'null') || {};
  const cap = Number(state.event.maxStage1Evaluations) || 5;
  const stage1Count = Number(team.stage1EvalCount) || 0;
  if (stage === 1 && !existing && stage1Count >= cap) {
    return `${header()}<main class="judge-directory"><a class="back-link" href="#/judge/stage/${stage}">← Back to teams</a><div class="empty-state"><div>✓</div><h2>This team has reached its Stage 1 evaluation limit</h2><p>${stage1Count} of ${cap} judges have evaluated this team.</p></div></main>`;
  }
  const scores = existing?.scores || draft.scores || {};
  const remarks = existing?.remarks || draft.remarks || '';
  const total = criteria.reduce((sum, c) => sum + Number(scores[c.id] || 0), 0);
  return `${header()}
    <main class="evaluation-shell">
      <aside class="evaluation-team"><a class="back-link" href="#/judge/stage/${stage}">← Back to teams</a><span>Evaluating</span><h1>${escapeHtml(team.teamNumber)}</h1><h2>${escapeHtml(team.projectTitle)}</h2><p>${escapeHtml(team.module)}</p>${stage === 1 ? `<div><small>Location</small><strong>${escapeHtml(team.venueName)} · ${escapeHtml(team.tableNumber)}</strong></div>` : ''}<div><small>Team lead</small><strong>${escapeHtml(team.leadName || 'Not recorded')}</strong></div></aside>
      <section class="evaluation-sheet">
        <div class="sticky-score"><div><span>Stage ${stage} score · ${escapeHtml(team.module)} rubric</span><strong id="live-total">${total}</strong><small>/ 100</small></div><span class="draft-badge" id="draft-badge">Draft saved locally</span></div>
        ${stage === 1 ? `<p class="evaluation-cap-status">Stage 1 evaluations: ${stage1Count} of ${cap} · ${Math.max(0, cap - stage1Count)} judges remaining.</p>` : ''}
        ${existing ? `<p class="evaluation-cap-status">This submitted evaluation is final and cannot be edited. Delete it if you need to mark it again from zero.</p>
          ${evaluationUsesRubric(existing, criteria) ? `<div class="submitted-evaluation">${criteria.map(c => evaluationCriterion(c, scores[c.id], true)).join('')}
            ${remarks ? `<article class="criterion-eval"><h3>Judge remarks</h3><p>${escapeHtml(remarks)}</p></article>` : ''}
          </div>` : `<article class="criterion-eval"><p>This evaluation was submitted under an earlier rubric. Its recorded total is unchanged.</p>${remarks ? `<p>${escapeHtml(remarks)}</p>` : ''}</article>`}
          ${stageIsOpen(stage) ? '<button class="btn danger full" id="delete-evaluation" type="button">Delete evaluation and start over</button>' : '<p class="form-help">This stage is closed. Submitted scores are locked.</p>'}` : `<form id="evaluation-form">
            ${criteria.map(c => evaluationCriterion(c, scores[c.id])).join('')}
            <label class="remarks">Judge remarks<textarea id="evaluation-remarks" rows="4" maxlength="2000" placeholder="Optional feedback for the judging record">${escapeHtml(remarks)}</textarea></label>
            <button class="btn primary full submit-eval" type="submit">Mark Done & Submit Evaluation</button>
          </form>`}
      </section>
    </main>`;
}

function evaluationCriterion(c, value = 0, disabled = false) {
  return `<article class="criterion-eval"><div class="criterion-title"><div><h3>${escapeHtml(c.title)}</h3><p>${escapeHtml(c.description)}</p></div><div class="score-output"><strong data-score-output="${c.id}">${Number(value) || 0}</strong><span>/ ${c.maxScore}</span></div></div><div class="slider-wrap"><input type="range" class="score-slider" data-criterion="${c.id}" data-max="${c.maxScore}" min="0" max="${c.maxScore}" value="${Number(value) || 0}" ${disabled ? 'disabled' : ''} /><div class="slider-marks"><span>0</span><span>${c.maxScore}</span></div></div>${c.moduleHints ? `<p class="module-hint"><b>Guidance</b> ${escapeHtml(c.moduleHints)}</p>` : ''}</article>`;
}

function render() {
  const hash = location.hash || '#/';
  if (hash === '#/' || hash.startsWith('#/home')) app.innerHTML = landing();
  else if (hash.startsWith('#/display')) app.innerHTML = liveDisplayPage();
  else if (hash.startsWith('#/login')) app.innerHTML = login();
  else if (hash.startsWith('#/admin')) app.innerHTML = adminPortal();
  else if (hash.startsWith('#/judge')) app.innerHTML = judgePortal();
  else app.innerHTML = landing();
  bindEvents();
}

async function withButtonLoading(button, label, action, form = null) {
  if (!button || button.disabled || form?.dataset.submitting === 'true') return;
  const original = button.innerHTML;
  button.disabled = true;
  button.classList.add('is-loading');
  button.setAttribute('aria-busy', 'true');
  button.innerHTML = `<span class="button-spinner" aria-hidden="true"></span><span>${escapeHtml(label)}</span>`;
  if (form) form.dataset.submitting = 'true';
  try {
    return await action();
  } finally {
    button.innerHTML = original;
    button.disabled = false;
    button.classList.remove('is-loading');
    button.removeAttribute('aria-busy');
    if (form) delete form.dataset.submitting;
  }
}

function refreshLiveView() {
  const hash = location.hash;
  if (hash.startsWith('#/admin')) {
    if (activeAdminView === 'checkin-day1') {
      const selectedVenueId = document.querySelector('#checkin-venue')?.value;
      const venueSelect = document.querySelector('#checkin-venue');
      if (venueSelect) {
        venueSelect.innerHTML = activeVenues().map(venue => `<option value="${escapeHtml(venue.id)}">${escapeHtml(venue.name)} · ${capacityText(venue)} spaces remaining</option>`).join('');
        if (activeVenues().some(venue => venue.id === selectedVenueId)) venueSelect.value = selectedVenueId;
      }
      const capacity = document.querySelector('#venue-capacity');
      if (capacity) capacity.innerHTML = venueCapacity();
      const teamNumberOutput = document.querySelector('#next-team-number');
      if (teamNumberOutput) teamNumberOutput.value = String(nextTeamNumber());
    } else if (activeAdminView === 'checkin-day2') {
      const finalists = state.teams.filter(team => team.promotedToStage2);
      const checkedIn = finalists.filter(team => team.stage2CheckedIn).length;
      const checkedInCount = document.querySelector('.day2-checkin-count');
      if (checkedInCount) checkedInCount.textContent = String(checkedIn);
      const notCheckedInCount = document.querySelector('.day2-not-checked-in-count');
      if (notCheckedInCount) notCheckedInCount.textContent = String(finalists.length - checkedIn);
      const summary = document.querySelector('.day2-attendance-summary')?.parentElement?.querySelector('.form-help');
      if (summary) summary.textContent = `${finalists.length} Stage 2 finalists total`;
      const finalistList = document.querySelector('#day2-finalist-list');
      if (finalistList) finalistList.innerHTML = day2FinalistList();
    } else {
      showAdminView(activeAdminView);
    }
  } else if (hash.startsWith('#/judge') && !hash.includes('/evaluate/')) {
    render();
  } else if (hash.startsWith('#/display')) {
    app.innerHTML = liveDisplayPage();
    bindEvents();
  }
}

function bindEvents() {
  document.querySelectorAll('[data-password-toggle]').forEach(button => {
    button.addEventListener('click', () => {
      const passwordInput = document.getElementById(button.dataset.passwordToggle);
      if (!passwordInput) return;
      const reveal = passwordInput.type === 'password';
      passwordInput.type = reveal ? 'text' : 'password';
      button.textContent = reveal ? 'Hide' : 'Show';
      button.setAttribute('aria-label', `${reveal ? 'Hide' : 'Show'} password`);
      button.setAttribute('aria-pressed', String(reveal));
    });
  });

  document.querySelector('#contact-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const submitButton = form.querySelector('button[type="submit"]');
    const status = form.querySelector('#contact-status');
    const formData = new FormData(form);
    const name = String(formData.get('name') || '').trim();
    const email = String(formData.get('email') || '').trim();
    const message = String(formData.get('message') || '').trim();
    if (!name || !email || !message) return;
    submitButton.disabled = true;
    status.textContent = 'Sending your message...';
    try {
      await sendEventEmail({
        subject: 'APP DEVELOPMENT EXHIBITION event enquiry',
        reply_to: email,
        message: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
      });
      form.reset();
      status.textContent = 'EmailJS accepted your message for delivery to mobilix.cui@gmail.com.';
    } catch (error) {
      console.error('Unable to send the contact message through EmailJS.', error);
      status.textContent = `Message not sent. ${error.message}`;
    } finally {
      submitButton.disabled = false;
    }
  });

  document.querySelectorAll('[data-login-tab]').forEach(button => {
    button.addEventListener('click', () => {
      location.hash = button.dataset.loginTab === 'admin' ? '#/login/admin' : '#/login/judge';
    });
  });

  document.querySelector('#judge-login')?.addEventListener('submit', async event => {
    event.preventDefault();
    const fullName = document.querySelector('#judge-name').value.trim();
    const password = document.querySelector('#judge-password').value;
    if (!fullName) {
      showToast('Enter your full name as registered by the Admin.', 'error');
      return;
    }
    authStateReady = false;
    try {
      const credential = await signInWithEmailAndPassword(auth, judgeAuthEmail(fullName), password);
      const tokenResult = await getIdTokenResult(credential.user);
      authenticatedAtMs = Number(tokenResult.claims.auth_time) * 1000;
      const judgeSnapshot = await getDoc(doc(db, 'judges', credential.user.uid));
      const judge = judgeSnapshot.exists() ? { id: judgeSnapshot.id, ...judgeSnapshot.data() } : null;
      if (!judge?.active || !isSessionCurrent(judge)) {
        await signOut(auth);
        throw new Error('This account is not an active judge or its session has been revoked.');
      }
      scheduleSessionExpiry(credential.user);
      const sessionProfile = { ...judge, uid: credential.user.uid };
      localStorage.setItem('mobilix_judge_session', JSON.stringify(sessionProfile));
      localStorage.removeItem('mobilix_admin_session');
      location.hash = '#/judge';
    } catch (error) {
      authStateReady = true;
      render();
      showToast(`Judge sign-in failed: ${error.message}`, 'error');
    }
  });

  document.querySelector('#admin-login')?.addEventListener('submit', async event => {
    event.preventDefault();
    const email = document.querySelector('#admin-email').value.trim();
    const password = document.querySelector('#admin-password').value;
    authStateReady = false;
    try {
      const credential = await signInWithEmailAndPassword(auth, email, password);
      const tokenResult = await getIdTokenResult(credential.user);
      authenticatedAtMs = Number(tokenResult.claims.auth_time) * 1000;
      const adminDoc = await getDoc(doc(db, 'admins', credential.user.uid));
      if (!adminDoc.exists()) {
        await signOut(auth);
        throw new Error('This account is not provisioned as an event admin. Add an admins/{uid} document in Firebase Console first.');
      }
      if (!isSessionCurrent(adminDoc.data())) {
        await endPortalSession('This Admin session is no longer valid. Sign in again.');
        return;
      }
      scheduleSessionExpiry(credential.user);
      await ensureCloudDefaults();
      localStorage.setItem('mobilix_admin_session', JSON.stringify({ email, uid: credential.user.uid }));
      localStorage.removeItem('mobilix_judge_session');
      location.hash = '#/admin';
    } catch (error) {
      authStateReady = true;
      render();
      showToast(error.message || 'Admin login failed.', 'error');
    }
  });

  document.querySelectorAll('[data-action="logout"], .nav-logout').forEach(button => {
    if (button.dataset.logoutBound) return;
    button.dataset.logoutBound = 'true';
    button.addEventListener('click', async () => {
      await endPortalSession('', '#/');
    });
  });

  document.querySelectorAll('[data-admin-view]').forEach(button => {
    if (button.dataset.adminNavBound) return;
    button.dataset.adminNavBound = 'true';
    button.addEventListener('click', () => showAdminView(button.dataset.adminView));
  });
  document.querySelectorAll('[data-admin-view-inline]').forEach(button => {
    button.addEventListener('click', () => showAdminView(button.dataset.adminViewInline));
  });
  document.querySelectorAll('[data-team-profile]').forEach(button => {
    button.addEventListener('click', () => showAdminView('team-profile', button.dataset.teamProfile));
  });
  document.querySelectorAll('[data-judge-profile]').forEach(button => {
    button.addEventListener('click', () => showAdminView('judge-profile', button.dataset.judgeProfile));
  });
  document.querySelectorAll('[data-change-judge-password]').forEach(button => {
    button.addEventListener('click', () => changeJudgePassword(button.dataset.changeJudgePassword));
  });
  document.querySelectorAll('[data-remove-team], [data-remove-judge], [data-remove-venue]').forEach(button => {
    button.addEventListener('click', () => openRemovalConfirmation(button));
  });

  document.querySelector('#admin-team-search')?.addEventListener('input', applyAdminTeamFilters);
  ['#admin-team-stage1-filter', '#admin-team-module-filter', '#admin-team-venue-filter', '#admin-team-day2-filter', '#admin-team-sort'].forEach(selector => {
    document.querySelector(selector)?.addEventListener('change', applyAdminTeamFilters);
  });
  document.querySelector('#judge-search')?.addEventListener('input', event => {
    const term = event.currentTarget.value.trim().toLowerCase();
    const rows = [...document.querySelectorAll('[data-judge-search]')];
    rows.forEach(row => { row.style.display = row.dataset.judgeSearch.includes(term) ? '' : 'none'; });
    const empty = document.querySelector('#judge-search-empty');
    if (empty) empty.style.display = rows.length && rows.every(row => row.style.display === 'none') ? '' : 'none';
  });

  const teamIdentifiersForm = document.querySelector('#team-identifiers-form');
  teamIdentifiersForm?.addEventListener('submit', event => {
    event.preventDefault();
    void withButtonLoading(teamIdentifiersForm.querySelector('[type="submit"]'), 'Saving…', () => saveTeamIdentifiers(event), teamIdentifiersForm)
      .catch(error => showToast(`Team number and table could not be saved. ${error.message}`, 'error'));
  });
  const judgeAssignmentForm = document.querySelector('#judge-assignment-form');
  judgeAssignmentForm?.addEventListener('submit', event => {
    event.preventDefault();
    void withButtonLoading(judgeAssignmentForm.querySelector('[type="submit"]'), 'Saving…', () => saveJudgeAssignment(event), judgeAssignmentForm)
      .catch(error => showToast(`Judge assignment could not be saved. ${error.message}`, 'error'));
  });
  const stage1CapForm = document.querySelector('#stage1-cap-form');
  stage1CapForm?.addEventListener('submit', event => {
    event.preventDefault();
    void withButtonLoading(stage1CapForm.querySelector('[type="submit"]'), 'Saving…', () => saveStage1EvaluationCap(event), stage1CapForm)
      .catch(error => showToast(`Stage 1 evaluation requirement could not be saved. ${error.message}`, 'error'));
  });
  const stage2MinimumForm = document.querySelector('#stage2-min-form');
  stage2MinimumForm?.addEventListener('submit', event => {
    event.preventDefault();
    void withButtonLoading(stage2MinimumForm.querySelector('[type="submit"]'), 'Saving…', () => saveStage2EvaluationMinimum(event), stage2MinimumForm)
      .catch(error => showToast(`Stage 2 evaluation requirement could not be saved. ${error.message}`, 'error'));
  });

  document.querySelector('#stage1-open-toggle')?.addEventListener('change', event => {
    const stage1Open = event.target.checked;
    saveState(s => { s.event.stage1Open = stage1Open; });
    void setDoc(doc(db, 'config', 'judging'), { stage1Open }, { merge: true }).catch(reportCloudWriteError);
  });
  document.querySelector('#stage2-toggle')?.addEventListener('change', event => {
    const stage2Unlocked = event.target.checked;
    saveState(s => { s.event.stage2Unlocked = stage2Unlocked; });
    void setDoc(doc(db, 'config', 'judging'), { stage2Unlocked }, { merge: true }).catch(reportCloudWriteError);
  });
  const day2CheckinForm = document.querySelector('#day2-checkin-form');
  day2CheckinForm?.addEventListener('submit', event => {
    event.preventDefault();
    void withButtonLoading(day2CheckinForm.querySelector('[type="submit"]'), 'Confirming…', () => handleDay2Checkin(event), day2CheckinForm)
      .catch(error => {
        day2CheckinFeedback = { success: false, message: error.message };
        showAdminView('checkin-day2');
      });
  });

  const checkinForm = document.querySelector('#checkin-form');
  checkinForm?.addEventListener('submit', event => {
    event.preventDefault();
    void withButtonLoading(checkinForm.querySelector('[type="submit"]'), 'Registering team…', () => handleCheckin(event), checkinForm)
      .catch(error => showToast(`Team could not be registered. ${error.message}`, 'error'));
  });
  if (checkinForm) {
    document.querySelector('[data-action="add-member"]')?.addEventListener('click', () => addMemberRow());
    document.querySelector('#total-members')?.addEventListener('change', event => setMemberRowCount(Number(event.target.value) - 1));
    document.querySelector('#member-rows')?.addEventListener('click', event => {
      if (!event.target.closest('[data-remove-member]')) return;
      event.target.closest('tr').remove();
      syncMemberCount();
    });
  }
  document.querySelectorAll('[data-toggle-venue]').forEach(button => {
    button.addEventListener('click', () => {
      void withButtonLoading(button, 'Saving…', async () => {
        const venue = state.venues.find(v => v.id === button.dataset.toggleVenue);
        if (!venue) return;
        const active = !venue.active;
        await setDoc(doc(db, 'venues', venue.id), { active }, { merge: true });
        saveState(s => {
          const current = s.venues.find(v => v.id === venue.id);
          if (current) current.active = active;
        });
        showAdminView('venues');
      }).catch(reportCloudWriteError);
    });
  });

  document.querySelectorAll('[data-remove-criterion]').forEach(button => {
    button.addEventListener('click', () => {
      void withButtonLoading(button, 'Removing…', async () => {
        const [key, id] = button.dataset.removeCriterion.split(':');
        const updatedRubrics = structuredClone(state.rubrics);
        updatedRubrics.categoryCriteria[key] = updatedRubrics.categoryCriteria[key].filter(c => c.id !== id);
        await setDoc(doc(db, 'config', 'rubrics'), updatedRubrics, { merge: true });
        saveState(s => { s.rubrics = updatedRubrics; });
        showAdminView(activeAdminView);
      }).catch(reportCloudWriteError);
    });
  });
  document.querySelectorAll('[data-add-criterion]').forEach(button => {
    button.addEventListener('click', () => addCriterion(button.dataset.addCriterion));
  });

  document.querySelector('[data-action="add-venue"]')?.addEventListener('click', addVenue);
  document.querySelector('[data-action="add-judge"]')?.addEventListener('click', () => void addJudge());
  document.querySelector('[data-action="change-admin-password"]')?.addEventListener('click', changeAdminPassword);
  document.querySelector('[data-action="reset-portal"]')?.addEventListener('click', () => openResetDialog());
  document.querySelector('[data-action="promote"]')?.addEventListener('click', event => void promoteFinalists(event.currentTarget));
  document.querySelector('[data-action="announce-winners"]')?.addEventListener('click', event => void announceFinalWinners(event.currentTarget));
  const sidebarToggle = document.querySelector('[data-action="toggle-sidebar"]');
  if (sidebarToggle && !sidebarToggle.dataset.bound) {
    sidebarToggle.dataset.bound = 'true';
    sidebarToggle.addEventListener('click', event => {
      const dashboard = document.querySelector('.dashboard');
      if (!dashboard) return;
      const hidden = dashboard.classList.toggle('sidebar-hidden');
      localStorage.setItem('mobilix_admin_sidebar_hidden', String(hidden));
      event.currentTarget.setAttribute('aria-expanded', String(!hidden));
      event.currentTarget.textContent = hidden ? 'Show page navigation' : 'Hide page navigation';
    });
  }
  document.querySelectorAll('[data-display-day]').forEach(button => {
    button.addEventListener('click', () => {
      location.hash = `#/display/day${button.dataset.displayDay}`;
    });
  });
  document.querySelector('[data-display-fullscreen]')?.addEventListener('click', event => {
    const button = event.currentTarget;
    const action = document.fullscreenElement
      ? document.exitFullscreen?.()
      : document.documentElement.requestFullscreen?.();
    if (!action) {
      document.querySelector('#display-fullscreen-status').textContent = 'Full screen is unavailable in this browser.';
      return;
    }
    void action.then(() => {
      button.textContent = document.fullscreenElement ? 'Exit full screen' : 'Enter full screen';
    }).catch(error => {
      console.error('Unable to toggle full screen for the event display.', error);
      document.querySelector('#display-fullscreen-status').textContent = 'Unable to change full screen mode.';
    });
  });
  document.querySelectorAll('[data-action="backup"], [data-action="csv"]').forEach(button => {
    button.addEventListener('click', () => button.dataset.action === 'csv' ? downloadCsv() : downloadBackup());
  });
  document.querySelector('[data-action="finalists-pdf"]')?.addEventListener('click', downloadFinalistsPdf);

  bindJudgeEvents();
  updateSyncStatus();
}

function showAdminView(view, teamId = '') {
  if (view === 'team-profile' && teamId) selectedTeamProfileId = teamId;
  if (view === 'judge-profile' && teamId) selectedJudgeProfileId = teamId;
  activeAdminView = view;
  const activeTab = view === 'team-profile' ? 'teams' : view === 'judge-profile' ? 'judges' : view;
  document.querySelectorAll('[data-admin-view]').forEach(b => b.classList.toggle('active', b.dataset.adminView === activeTab));
  const content = document.querySelector('#admin-content');
  if (!content) return;
  const views = {
    overview: adminOverview,
    'checkin-day1': checkinView,
    'checkin-day2': day2CheckinView,
    teams: teamsView,
    'team-profile': teamProfileView,
    venues: venuesView,
    judges: judgesView,
    'judge-profile': judgeProfileView,
    'rubric-day1': rubricDay1View,
    'rubric-day2': rubricDay2View,
    monitor: monitorView,
  };
  content.innerHTML = views[view]?.() || adminOverview();
  bindEvents();
  if (view === 'teams') applyAdminTeamFilters();
}

function applyAdminTeamFilters() {
  const term = document.querySelector('#admin-team-search')?.value.trim().toLowerCase() || '';
  const stage1Filter = document.querySelector('#admin-team-stage1-filter')?.value || '';
  const moduleFilter = document.querySelector('#admin-team-module-filter')?.value || '';
  const venueFilter = document.querySelector('#admin-team-venue-filter')?.value || '';
  const day2Filter = document.querySelector('#admin-team-day2-filter')?.value || '';
  const sortFilter = document.querySelector('#admin-team-sort')?.value || 'team-number';
  const cards = [...document.querySelectorAll('[data-team-search]')];
  const cap = Number(state.event.maxStage1Evaluations) || 5;
  cards.forEach(card => {
    const count = Number(card.dataset.stage1Count) || 0;
    const matchesStage1 = !stage1Filter
      || (stage1Filter === 'not-evaluated' && count === 0)
      || (stage1Filter === 'in-progress' && count > 0 && count < cap)
      || (stage1Filter === 'at-cap' && count >= cap);
    const matches = card.dataset.teamSearch.includes(term)
      && matchesStage1
      && (!moduleFilter || card.dataset.teamModule === moduleFilter)
      && (!venueFilter || card.dataset.teamVenue === venueFilter)
      && (!day2Filter || card.dataset.teamDay2 === day2Filter);
    card.style.display = matches ? '' : 'none';
  });
  const scoreSorts = {
    'stage1-high': ['stage1Average', -1],
    'stage1-low': ['stage1Average', 1],
    'stage2-high': ['stage2Average', -1],
    'stage2-low': ['stage2Average', 1],
    'overall-high': ['teamAverage', -1],
    'overall-low': ['teamAverage', 1],
  };
  const [scoreKey, scoreDirection] = scoreSorts[sortFilter] || [];
  cards.sort((a, b) => {
    if (scoreKey) {
      const scoreA = a.dataset[scoreKey] ? Number(a.dataset[scoreKey]) : null;
      const scoreB = b.dataset[scoreKey] ? Number(b.dataset[scoreKey]) : null;
      if (scoreA === null && scoreB !== null) return 1;
      if (scoreB === null && scoreA !== null) return -1;
      if (scoreA !== null && scoreB !== null && scoreA !== scoreB) return (scoreA - scoreB) * scoreDirection;
    }
    return Number(a.dataset.teamNumber) - Number(b.dataset.teamNumber);
  });
  const grid = document.querySelector('.admin-team-grid');
  const empty = document.querySelector('#team-search-empty');
  cards.forEach(card => grid?.append(card));
  if (empty) grid?.append(empty);
  const visibleCount = cards.filter(card => card.style.display !== 'none').length;
  const resultCount = document.querySelector('#admin-team-results-count');
  if (resultCount) resultCount.textContent = `Showing ${visibleCount} of ${cards.length} teams`;
  if (empty) empty.style.display = cards.length && cards.every(card => card.style.display === 'none') ? '' : 'none';
}

async function handleCheckin(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const formData = new FormData(form);
  const data = Object.fromEntries(formData);
  const venue = state.venues.find(v => v.id === data.venueId);
  const teamNumberValue = nextTeamNumber();
  const totalMembers = Number(data.totalMembers);
  const memberRows = [...form.querySelectorAll('#member-rows tr')];
  const members = memberRows.map(row => ({
    name: row.querySelector('[name="memberName"]')?.value.trim() || '',
    contact: row.querySelector('[name="memberContact"]')?.value.trim() || '',
  }));
  if (!venue || capacityText(venue) <= 0) {
    showToast('The selected venue has no available table.', 'error');
    return;
  }
  if (!Number.isSafeInteger(totalMembers) || totalMembers < 1 || totalMembers > 10) {
    showToast('Total team members must be between 1 and 10.', 'error');
    return;
  }
  if (![data.teamName, data.projectTitle, data.leadName, data.contact].every(value => String(value || '').trim())) {
    showToast('Team name, project name, lead name, and lead contact are required.', 'error');
    return;
  }
  if (state.teams.some(team => Number(team.teamNumber) === teamNumberValue)) {
    showToast(`Team number ${teamNumberValue} is already assigned. Choose another number.`, 'error');
    return;
  }
  if (members.length !== totalMembers - 1 || members.some(member => !member.name || !member.contact)) {
    showToast('Add a name and contact for every additional member, or adjust the total team members count.', 'error');
    return;
  }
  const tableNumber = String(teamNumberValue);
  const checkInOrder = state.teams.reduce((max, t) => Math.max(max, t.checkInOrder || 0), 0) + 1;
  const team = {
    id: createId(),
    teamNumber: String(teamNumberValue),
    checkInOrder,
    teamName: String(data.teamName).trim(),
    projectTitle: data.projectTitle.trim(),
    module: data.module,
    leadName: data.leadName.trim(),
    totalMembers,
    members,
    contact: data.contact.trim(),
    techStack: data.techStack.trim(),
    venueId: venue.id,
    venueName: venue.name,
    tableNumber,
    stage1Status: 'Pending',
    stage1AvgScore: 0,
    stage1EvalCount: 0,
    stage1CheckedIn: true,
    promotedToStage2: false,
    stage2Slot: '',
    stage2AvgScore: 0,
    stage2EvalCount: 0,
    stage2CheckedIn: false,
  };

  if (db) {
    try {
      await runTransaction(db, async transaction => {
        const counterRef = doc(db, 'counters', 'checkin');
        const counterSnap = await transaction.get(counterRef);
        const counterData = counterSnap.data() || {};
        const teamNumbers = counterData.teamNumbers || {};
        if (teamNumbers[String(teamNumberValue)]) throw new Error(`Team number ${teamNumberValue} has already been assigned.`);
        const venueRef = doc(db, 'venues', venue.id);
        const venueSnap = await transaction.get(venueRef);
        if (!venueSnap.exists()) throw new Error('Venue not found in Firestore.');
        const cloudVenue = venueSnap.data();
        const cloudOccupied = cloudVenue.occupiedTables || {};
        if (Object.keys(cloudOccupied).length >= cloudVenue.totalTables) throw new Error('The selected venue is full.');
        if (cloudOccupied[tableNumber]) throw new Error(`Table ${tableNumber} is already occupied at this venue.`);
        transaction.set(counterRef, {
          nextCheckInOrder: Math.max(counterData.nextCheckInOrder || 0, checkInOrder),
          teamNumbers: { ...teamNumbers, [String(teamNumberValue)]: true },
        }, { merge: true });
        transaction.update(venueRef, { occupiedTables: { ...cloudOccupied, [tableNumber]: team.id } });
        transaction.set(doc(db, 'teams', team.id), team);
      });
    } catch (error) {
      showToast(`Team was not registered. ${error.message}`, 'error');
      return;
    }
  }

  saveState(s => {
    s.teams.push(team);
    s.venues = s.venues.map(v => v.id === venue.id ? { ...v, occupiedTables: { ...(v.occupiedTables || {}), [team.tableNumber]: team.id } } : v);
  });
  showAdminView('team-profile', team.id);
}

async function handleDay2Checkin(event) {
  const form = event.currentTarget;
  const formData = new FormData(form);
  const teamNumber = String(formData.get('teamNumber') || '').trim();
  const team = state.teams.find(item => String(item.teamNumber) === teamNumber);
  if (!team) throw new Error(`Team ${teamNumber || '(blank)'} was not found.`);
  if (formData.get('confirmFinalist') !== 'on') throw new Error('Confirm that the team is a Stage 2 finalist.');

  const teamRef = doc(db, 'teams', team.id);
  await runTransaction(db, async transaction => {
    const snapshot = await transaction.get(teamRef);
    if (!snapshot.exists()) throw new Error('The team record no longer exists.');
    const currentTeam = snapshot.data();
    if (String(currentTeam.teamNumber) !== teamNumber) throw new Error('The team number changed. Search again and retry.');
    if (currentTeam.promotedToStage2 !== true) throw new Error(`Team ${teamNumber} is not a Stage 2 finalist.`);
    if (currentTeam.stage2CheckedIn) throw new Error(`Team ${teamNumber} is already checked in for Day 2.`);
    transaction.update(teamRef, {
      stage2CheckedIn: true,
      stage2CheckedInAt: serverTimestamp(),
    });
  });

  saveState(s => {
    const currentTeam = s.teams.find(item => item.id === team.id);
    if (currentTeam) currentTeam.stage2CheckedIn = true;
  });
  day2CheckinFeedback = { success: true, teamNumber };
  showAdminView('checkin-day2');
}

async function saveStage1EvaluationCap(event) {
  const form = event.currentTarget;
  const maxStage1Evaluations = Number(new FormData(form).get('maxStage1Evaluations'));
  if (!Number.isSafeInteger(maxStage1Evaluations) || maxStage1Evaluations < 1 || maxStage1Evaluations > 50) {
    throw new Error('The Stage 1 evaluation requirement must be a whole number from 1 to 50.');
  }
  await setDoc(doc(db, 'config', 'judging'), { maxStage1Evaluations }, { merge: true });
  saveState(s => { s.event.maxStage1Evaluations = maxStage1Evaluations; });
  showAdminView('overview');
}

async function saveStage2EvaluationMinimum(event) {
  const form = event.currentTarget;
  const minStage2Evaluations = Number(new FormData(form).get('minStage2Evaluations'));
  if (!Number.isSafeInteger(minStage2Evaluations) || minStage2Evaluations < 1 || minStage2Evaluations > 50) {
    throw new Error('The Stage 2 evaluation requirement must be a whole number from 1 to 50.');
  }
  await setDoc(doc(db, 'config', 'event'), { minStage2Evaluations }, { merge: true });
  saveState(s => { s.event.minStage2Evaluations = minStage2Evaluations; });
  showAdminView('overview');
}

function syncMemberCount() {
  const total = document.querySelector('#total-members');
  if (total) total.value = String(document.querySelectorAll('#member-rows tr').length + 1);
}

function addMemberRow(member = { name: '', contact: '' }) {
  const body = document.querySelector('#member-rows');
  if (!body || body.children.length >= 9) return;
  const row = document.createElement('tr');
  row.innerHTML = `<td><input name="memberName" aria-label="Member name" maxlength="100" required value="${escapeHtml(member.name || '')}" placeholder="Full name" /></td>
    <td><input name="memberContact" aria-label="Member contact" maxlength="100" required value="${escapeHtml(member.contact || '')}" placeholder="Phone number or email" /></td>
    <td><button class="icon-button" type="button" data-remove-member aria-label="Remove member">×</button></td>`;
  body.append(row);
  syncMemberCount();
}

function setMemberRowCount(count) {
  const body = document.querySelector('#member-rows');
  if (!body) return;
  const rowCount = Math.max(0, Math.min(9, count));
  while (body.children.length > rowCount) body.lastElementChild.remove();
  while (body.children.length < rowCount) addMemberRow();
  syncMemberCount();
}

function openRemovalConfirmation(button) {
  if (!adminDataLoaded) {
    showToast('Portal records are still loading. Wait for synchronization before removing an entry.', 'warning');
    return;
  }
  const { removeTeam: teamId, removeJudge: judgeId, removeVenue: venueId } = button.dataset;
  const team = teamId && state.teams.find(item => item.id === teamId);
  const judge = judgeId && state.judges.find(item => item.id === judgeId);
  const venue = venueId && state.venues.find(item => item.id === venueId);
  const target = team || judge || venue;
  if (!target) return;
  const kind = team ? 'team' : judge ? 'judge' : 'venue';
  const label = team ? `Team ${team.teamNumber} · ${team.teamName || team.projectTitle}` : judge ? judge.fullName : venue.name;
  openAdminDialog({
    title: `Remove ${kind}?`,
    description: team ? `Remove ${label}? Teams with submitted evaluations cannot be removed because only judges may delete scores.`
      : judge ? `Remove ${label} from the judge roster? Submitted evaluations will be retained.`
        : `Remove ${label}? Venues with registered teams cannot be removed.`,
    submitLabel: `Remove ${kind}`,
    danger: true,
    fields: [],
    onSubmit: async () => {
      if (team) await removeTeam(team.id);
      else if (judge) await removeJudge(judge.id);
      else await removeVenue(venue.id);
    },
  });
}

async function saveTeamIdentifiers(event) {
  const form = event.currentTarget;
  const team = state.teams.find(item => item.id === selectedTeamProfileId);
  if (!team) throw new Error('This team is no longer available.');
  const values = Object.fromEntries(new FormData(form));
  const numberValue = Number(values.teamNumber);
  const teamNumber = String(numberValue);
  const tableNumber = String(values.tableNumber || '').trim();
  if (!Number.isSafeInteger(numberValue) || numberValue < 1) throw new Error('Team number must be a whole number above zero.');
  if (!/^[A-Za-z0-9][A-Za-z0-9 _/-]{0,39}$/.test(tableNumber)) {
    throw new Error('Enter a table number using letters, numbers, spaces, hyphens, slashes, or underscores (up to 40 characters).');
  }
  if (state.teams.some(item => item.id !== team.id && Number(item.teamNumber) === numberValue)) throw new Error(`Team number ${teamNumber} is already in use.`);

  const teamRef = doc(db, 'teams', team.id);
  const counterRef = doc(db, 'counters', 'checkin');
  await runTransaction(db, async transaction => {
    const [teamSnapshot, counterSnapshot] = await Promise.all([transaction.get(teamRef), transaction.get(counterRef)]);
    if (!teamSnapshot.exists()) throw new Error('Team record no longer exists.');
    const currentTeam = teamSnapshot.data();
    const oldTeamNumber = String(currentTeam.teamNumber);
    const teamNumbers = counterSnapshot.data()?.teamNumbers || {};
    if (teamNumber !== oldTeamNumber && teamNumbers[teamNumber]) throw new Error(`Team number ${teamNumber} was just assigned to another team.`);

    let venueRef;
    let venueSnapshot;
    if (currentTeam.venueId) {
      venueRef = doc(db, 'venues', currentTeam.venueId);
      venueSnapshot = await transaction.get(venueRef);
      if (!venueSnapshot.exists()) throw new Error('The team venue no longer exists.');
    }
    if (venueSnapshot?.exists()) {
      const occupied = { ...(venueSnapshot.data().occupiedTables || {}) };
      if (occupied[tableNumber] && occupied[tableNumber] !== team.id) throw new Error(`Table ${tableNumber} is already assigned in this venue.`);
      Object.entries(occupied).forEach(([key, value]) => { if (value === team.id) delete occupied[key]; });
      occupied[tableNumber] = team.id;
      transaction.update(venueRef, { occupiedTables: occupied });
    }
    transaction.set(counterRef, {
      teamNumbers: { ...teamNumbers, [oldTeamNumber]: false, [teamNumber]: true },
    }, { merge: true });
    transaction.update(teamRef, { teamNumber, tableNumber });
  });

  saveState(s => {
    const current = s.teams.find(item => item.id === team.id);
    if (current) Object.assign(current, { teamNumber, tableNumber });
    const venue = s.venues.find(item => item.id === team.venueId);
    if (venue) {
      const occupied = { ...(venue.occupiedTables || {}) };
      Object.entries(occupied).forEach(([key, value]) => { if (value === team.id) delete occupied[key]; });
      occupied[tableNumber] = team.id;
      venue.occupiedTables = occupied;
    }
  });
  showAdminView('team-profile', team.id);
}

async function saveJudgeAssignment(event) {
  const form = event.currentTarget;
  const judge = state.judges.find(item => item.id === selectedJudgeProfileId);
  if (!judge) throw new Error('This judge is no longer on the roster.');
  const values = Object.fromEntries(new FormData(form));
  const teamLimit = Number(values.teamLimit);
  if (!Number.isSafeInteger(teamLimit) || teamLimit < 0 || teamLimit > 200) throw new Error('Team assignment limit must be between 0 and 200.');
  if (!['Stage 1', 'Stage 2', 'Both'].includes(values.assignedStage)) throw new Error('Select a valid evaluation stage.');
  const venue = state.venues.find(item => item.id === values.defaultVenueId);
  const assignment = { assignedStage: values.assignedStage, defaultVenueId: venue?.id || '', assignedVenue: venue?.name || '', teamLimit };
  await setDoc(doc(db, 'judges', judge.id), assignment, { merge: true });
  saveState(s => {
    const current = s.judges.find(item => item.id === judge.id);
    if (current) Object.assign(current, assignment);
  });
  showAdminView('judge-profile', judge.id);
}

async function removeTeam(teamId) {
  const team = state.teams.find(item => item.id === teamId);
  if (!team) throw new Error('Team record is no longer available.');
  const evaluationIds = Object.values(state.evaluations).filter(evaluation => evaluation.teamId === team.id).map(evaluation => evaluation.id);
  if (evaluationIds.length) {
    throw new Error('This team has submitted evaluations. Only the judge who submitted a score may delete it while that stage is open.');
  }
  const teamRef = doc(db, 'teams', team.id);
  const counterRef = doc(db, 'counters', 'checkin');
  await runTransaction(db, async transaction => {
    const [teamSnapshot, counterSnapshot] = await Promise.all([transaction.get(teamRef), transaction.get(counterRef)]);
    if (!teamSnapshot.exists()) throw new Error('Team record no longer exists.');
    const currentTeam = teamSnapshot.data();
    const teamNumbers = counterSnapshot.data()?.teamNumbers || {};
    let venueRef;
    let venueSnapshot;
    if (currentTeam.venueId) {
      venueRef = doc(db, 'venues', currentTeam.venueId);
      venueSnapshot = await transaction.get(venueRef);
    }
    if (venueSnapshot?.exists()) {
      const occupied = { ...(venueSnapshot.data().occupiedTables || {}) };
      Object.entries(occupied).forEach(([key, value]) => {
        if (value === team.id) delete occupied[key];
      });
      transaction.update(venueRef, { occupiedTables: occupied });
    }
    transaction.set(counterRef, {
      teamNumbers: { ...teamNumbers, [String(currentTeam.teamNumber)]: false },
    }, { merge: true });
    transaction.delete(teamRef);
  });
  saveState(s => {
    s.teams = s.teams.filter(item => item.id !== team.id);
    const venue = s.venues.find(item => item.id === team.venueId);
    if (venue) {
      const occupied = { ...(venue.occupiedTables || {}) };
      Object.entries(occupied).forEach(([key, value]) => {
        if (value === team.id) delete occupied[key];
      });
      venue.occupiedTables = occupied;
    }
  });
  selectedTeamProfileId = '';
  showAdminView('teams');
}

async function removeJudge(judgeId) {
  const judge = state.judges.find(item => item.id === judgeId);
  if (!judge) throw new Error('Judge roster entry is no longer available.');
  const batch = writeBatch(db);
  batch.delete(doc(db, 'judges', judge.id));
  await batch.commit();
  saveState(s => { s.judges = s.judges.filter(item => item.id !== judge.id); });
  if (selectedJudgeProfileId === judge.id) selectedJudgeProfileId = '';
  showAdminView('judges');
}

async function removeVenue(venueId) {
  const venue = state.venues.find(item => item.id === venueId);
  if (!venue) throw new Error('Venue is no longer available.');
  if (state.teams.some(team => team.venueId === venue.id) || occupiedCount(venue)) throw new Error('Move or remove the teams assigned to this venue first.');
  const judges = state.judges.filter(judge => judge.defaultVenueId === venue.id || judge.assignedVenue === venue.name);
  const batch = writeBatch(db);
  batch.delete(doc(db, 'venues', venue.id));
  judges.forEach(judge => batch.set(doc(db, 'judges', judge.id), { defaultVenueId: '', assignedVenue: '' }, { merge: true }));
  await batch.commit();
  saveState(s => {
    s.venues = s.venues.filter(item => item.id !== venue.id);
    s.judges.forEach(judge => {
      if (judge.defaultVenueId === venue.id || judge.assignedVenue === venue.name) Object.assign(judge, { defaultVenueId: '', assignedVenue: '' });
    });
  });
  showAdminView('venues');
}

function bindJudgeEvents() {
  const routeParts = location.hash.split('/');
  const stage = Number(routeParts[3]);
  const teamId = routeParts[4];
  const applyFilters = () => {
    const query = document.querySelector('#team-search')?.value.trim().toLowerCase() || '';
    const module = document.querySelector('#module-filter')?.value || '';
    const venue = document.querySelector('#venue-filter')?.value || '';
    const evaluation = document.querySelector('#evaluation-filter')?.value || '';
    const stage = Number(location.hash.split('/').pop());
    const session = JSON.parse(localStorage.getItem('mobilix_judge_session') || 'null');
    const cap = Number(state.event.maxStage1Evaluations) || 5;
    const cards = [...document.querySelectorAll('.judge-directory .team-card')];
    cards.forEach(card => {
      const team = state.teams.find(item => item.id === card.dataset.teamId);
      const evaluated = Boolean(team && state.evaluations[`${stage}_${team.id}_${session.id}`]);
      const count = Number(team?.stage1EvalCount) || 0;
      const matches = card.textContent.toLowerCase().includes(query)
        && (!module || team?.module === module)
        && (!venue || team?.venueId === venue)
        && (!evaluation || (evaluation === 'not-evaluated' && !evaluated) || (evaluation === 'evaluated' && evaluated) || (evaluation === 'available' && stage === 1 && count < cap));
      card.style.display = matches ? '' : 'none';
    });
  };
  ['#team-search', '#module-filter', '#venue-filter', '#evaluation-filter'].forEach(selector => {
    const element = document.querySelector(selector);
    element?.addEventListener(selector === '#team-search' ? 'input' : 'change', applyFilters);
  });

  const form = document.querySelector('#evaluation-form');
  if (form) bindEvaluationForm(form);
  const deleteButton = document.querySelector('#delete-evaluation');
  deleteButton?.addEventListener('click', () => {
    if (!window.confirm('Delete this evaluation? It cannot be edited after submission. You can submit a new evaluation from zero afterward.')) return;
    void withButtonLoading(deleteButton, 'Deleting evaluation…', async () => {
      const session = JSON.parse(localStorage.getItem('mobilix_judge_session') || 'null');
      const evalId = `${stage}_${team.id}_${session.id}`;
      const evaluationRef = doc(db, 'evaluations', evalId);
      const teamRef = doc(db, 'teams', team.id);
      let updatedStage1Count = Number(team.stage1EvalCount) || 0;
      try {
        await runTransaction(db, async transaction => {
          const evaluationSnapshot = await transaction.get(evaluationRef);
          if (!evaluationSnapshot.exists()) throw new Error('This evaluation has already been deleted.');
          if (!stageIsOpen(stage)) throw new Error(`Stage ${stage} scoring is closed.`);
          if (evaluationSnapshot.data().judgeId !== auth.currentUser?.uid) {
            throw new Error('You can only delete your own evaluations.');
          }
          if (stage === 1) {
            const teamSnapshot = await transaction.get(teamRef);
            if (!teamSnapshot.exists()) throw new Error('The team for this evaluation no longer exists.');
            updatedStage1Count = Number(teamSnapshot.data().stage1EvalCount) || 0;
            updatedStage1Count = Math.max(0, updatedStage1Count - 1);
            transaction.update(teamRef, { stage1EvalCount: updatedStage1Count });
          }
          transaction.delete(evaluationRef);
        });
        const draftKey = `draft_${session.id}_${stage}_${team.id}`;
        localStorage.removeItem(draftKey);
        saveState(s => {
          delete s.evaluations[evalId];
          const teamRecord = s.teams.find(item => item.id === team.id);
          if (teamRecord && stage === 1) {
            teamRecord.stage1EvalCount = updatedStage1Count;
            teamRecord.firestoreStage1EvalCount = updatedStage1Count;
          }
          updateTeamEvaluationSummaries();
        });
        showToast('Evaluation deleted. You can now submit a new evaluation from zero.', 'success');
        render();
      } catch (error) {
        setSyncStatus('error');
        showToast(`Evaluation could not be deleted. ${error.message}`, 'error');
      }
    }, deleteButton).catch(error => showToast(`Evaluation could not be deleted. ${error.message}`, 'error'));
  });

  document.querySelectorAll('[data-retry-evaluation-email]').forEach(button => {
    button.addEventListener('click', () => {
      const evaluationId = button.dataset.retryEvaluationEmail;
      const key = pendingEvaluationEmailKey(evaluationId);
      void withButtonLoading(button, 'Sending email…', async () => {
        const pending = localStorage.getItem(key);
        if (!pending) throw new Error('No pending score email was found on this device.');
        await sendEventEmail(JSON.parse(pending));
        localStorage.removeItem(key);
        showToast('EmailJS accepted the score email for delivery.', 'success');
        render();
      }).catch(error => showToast(`Score email was not sent. ${error.message}`, 'error'));
    });
  });
}

function bindEvaluationForm(form) {
  const parts = location.hash.split('/');
  const stage = Number(parts[3]);
  const teamId = parts[4];
  const session = JSON.parse(localStorage.getItem('mobilix_judge_session') || 'null');
  const draftKey = `draft_${session.id}_${stage}_${teamId}`;
  const evalId = `${stage}_${teamId}_${session.id}`;
  let dirty = !state.evaluations[evalId];

  const saveDraft = () => {
    const scores = {};
    form.querySelectorAll('.score-slider').forEach(slider => { scores[slider.dataset.criterion] = Number(slider.value); });
    localStorage.setItem(draftKey, JSON.stringify({ scores, remarks: form.querySelector('#evaluation-remarks').value }));
  };

  form.querySelectorAll('.score-slider').forEach(slider => {
    slider.addEventListener('input', () => {
      dirty = true;
      document.querySelector(`[data-score-output="${slider.dataset.criterion}"]`).textContent = slider.value;
      const total = [...form.querySelectorAll('.score-slider')].reduce((sum, item) => sum + Number(item.value), 0);
      document.querySelector('#live-total').textContent = total;
      saveDraft();
      const badge = document.querySelector('#draft-badge');
      badge.textContent = 'Draft saved locally';
      badge.classList.add('saved');
    });
  });
  form.querySelector('#evaluation-remarks')?.addEventListener('input', () => { dirty = true; saveDraft(); });

  form.addEventListener('submit', event => {
    event.preventDefault();
    void withButtonLoading(form.querySelector('[type="submit"]'), 'Submitting evaluation…', async () => {
    let totalScore = 0;
    try {
      const team = state.teams.find(t => t.id === teamId);
      if (!team) throw new Error('This team is no longer available.');
      const criteria = criteriaForModule(team.module);
      const currentJudge = state.judges.find(item => item.id === session.id) || session;
      if (!judgeCanAccessStage(currentJudge, stage)) {
        throw new Error(`Your judge account is not assigned to Stage ${stage}.`);
      }
      if (!stageIsOpen(stage)) throw new Error(`Stage ${stage} scoring is closed.`);
      if (stage === 2 && (!team.promotedToStage2 || !state.event.stage2Unlocked)) {
        throw new Error('Stage 2 evaluation is not currently available for this team.');
      }
      const scores = {};
      form.querySelectorAll('.score-slider').forEach(slider => { scores[slider.dataset.criterion] = Number(slider.value); });
      totalScore = Object.values(scores).reduce((sum, value) => sum + value, 0);
      const evaluation = {
        id: evalId,
        stage,
        teamId,
        teamNumber: team.teamNumber,
        module: team.module,
        judgeId: session.id,
        judgeName: session.fullName,
        scores,
        totalScore,
        remarks: form.querySelector('#evaluation-remarks').value.trim(),
        submittedAt: new Date().toISOString(),
      };
      const teamRef = doc(db, 'teams', teamId);
      const evaluationRef = doc(db, 'evaluations', evalId);
      const configRef = doc(db, 'config', 'judging');
      let updatedStage1Count = Number(team.stage1EvalCount) || 0;
      const scoreLines = criteria.map(criterion => `${criterion.title}: ${scores[criterion.id]} / ${criterion.maxScore}`).join('\n');
      const scoreEmail = {
        subject: 'Judge evaluation submitted',
        message: `Judge: ${evaluation.judgeName}\nStage: ${stage}\nCategory: ${evaluation.module}\nTeam ${evaluation.teamNumber}: ${team.projectTitle}\n\nScores:\n${scoreLines}\n\nTotal: ${totalScore} / 100`,
      };
      await runTransaction(db, async transaction => {
        const [teamSnapshot, configSnapshot] = await Promise.all([
          transaction.get(teamRef),
          transaction.get(configRef),
        ]);
        if (!teamSnapshot.exists()) throw new Error('This team is no longer available.');
        const currentTeam = teamSnapshot.data();
        if (stage === 1 && (configSnapshot.data()?.stage1Open !== true || currentTeam.stage1CheckedIn === false)) {
          throw new Error('Stage 1 evaluation is only available while the stage is open and the team is checked in.');
        }
        if (stage === 2 && (currentTeam.promotedToStage2 !== true || currentTeam.stage2CheckedIn !== true || configSnapshot.data()?.stage2Unlocked !== true)) {
          throw new Error('Stage 2 evaluation is only available for finalists checked in on Day 2.');
        }
        if (stage === 1 && currentTeam.stage1CheckedIn === false) {
          throw new Error('This team is not checked in for Stage 1 evaluation.');
        }
        if (stage === 1) {
          const cap = Number(configSnapshot.data()?.maxStage1Evaluations) || 5;
          updatedStage1Count = Number(currentTeam.stage1EvalCount) || 0;
          if (updatedStage1Count >= cap) throw new Error(`This team has reached the Stage 1 limit of ${cap} evaluations.`);
          updatedStage1Count++;
          transaction.update(teamRef, { stage1EvalCount: updatedStage1Count });
        }
        transaction.set(evaluationRef, { ...evaluation, submittedAt: serverTimestamp() });
      });

      saveState(s => {
        s.evaluations[evaluation.id] = {
          ...evaluation,
        };
        const teamRecord = s.teams.find(t => t.id === teamId);
        if (teamRecord) {
          const key = stage === 1 ? 'stage1' : 'stage2';
          if (stage === 1) teamRecord.stage1EvalCount = updatedStage1Count;
          else teamRecord.stage2EvalCount = Math.max(Number(teamRecord.stage2EvalCount) || 0, Object.values(s.evaluations).filter(item => item.teamId === teamId && item.stage === 2).length);
          const evals = Object.values(s.evaluations).filter(item => item.teamId === teamId && item.stage === stage);
          teamRecord[`${key}AvgScore`] = evals.length ? evals.reduce((sum, item) => sum + item.totalScore, 0) / evals.length : 0;
          teamRecord[`${key}Status`] = evals.length ? 'Evaluated' : 'Pending';
        }
      });
    } catch (error) {
      setSyncStatus('error');
      const detail = error.code === 'permission-denied'
        ? 'Firestore denied the evaluation. Confirm your judge access and publish the current firestore.rules to Firebase.'
        : error.message;
      showToast(`Evaluation could not be submitted. Your draft is still saved on this device. ${detail}`, 'error');
      return;
    }
    localStorage.removeItem(draftKey);
    dirty = false;
    const pendingEmailKey = pendingEvaluationEmailKey(evalId);
    let emailRetrySaved = false;
    try {
      localStorage.setItem(pendingEmailKey, JSON.stringify(scoreEmail));
      emailRetrySaved = true;
    } catch (error) {
      console.error('Unable to save the score email retry on this device.', error);
    }
    let emailFailure = '';
    try {
      await sendEventEmail(scoreEmail);
      localStorage.removeItem(pendingEmailKey);
    } catch (error) {
      console.error('Evaluation was saved, but its score email was not sent.', error);
      emailFailure = error.message;
    }
    if (emailFailure) {
      const retryNote = emailRetrySaved
        ? 'Retry it from your submitted evaluations on the stage-selection screen.'
        : 'A retry could not be saved on this device, so please contact the organizers if needed.';
      showToast(`Evaluation saved: ${totalScore} / 100. Score email failed: ${emailFailure} ${retryNote}`, 'error');
    } else {
      showToast(`Evaluation submitted: ${totalScore} / 100. EmailJS accepted the score email for delivery.`, 'success');
    }
    location.hash = `#/judge/stage/${stage}`;
    }, form).catch(error => showToast(`Evaluation could not be submitted. ${error.message}`, 'error'));
  });

  const unloadWarning = event => {
    if (dirty) {
      event.preventDefault();
      event.returnValue = '';
    }
  };
  window.removeEventListener('beforeunload', unloadWarning);
  window.addEventListener('beforeunload', unloadWarning);
}

function openAdminDialog({ title, description, fields, submitLabel, onSubmit, danger = false }) {
  if (document.querySelector('.admin-dialog')) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'admin-dialog';
  const fieldMarkup = fields.map(field => {
    const common = `name="${escapeHtml(field.name)}" ${field.required === false ? '' : 'required'} ${field.minLength ? `minlength="${field.minLength}"` : ''} ${field.maxLength ? `maxlength="${field.maxLength}"` : ''}`;
    if (field.type === 'select') {
      return `<label>${escapeHtml(field.label)}<select ${common}>${field.options.map(option => `<option value="${escapeHtml(option.value)}" ${option.value === field.value ? 'selected' : ''}>${escapeHtml(option.label)}</option>`).join('')}</select></label>`;
    }
    if (field.type === 'textarea') return `<label>${escapeHtml(field.label)}<textarea ${common} rows="${field.rows || 3}" placeholder="${escapeHtml(field.placeholder || '')}">${escapeHtml(field.value || '')}</textarea></label>`;
    return `<label>${escapeHtml(field.label)}<input ${common} type="${escapeHtml(field.type || 'text')}" ${field.autocomplete ? `autocomplete="${escapeHtml(field.autocomplete)}"` : ''} ${field.min !== undefined ? `min="${field.min}"` : ''} ${field.max !== undefined ? `max="${field.max}"` : ''} ${field.step ? `step="${field.step}"` : ''} value="${escapeHtml(field.value || '')}" placeholder="${escapeHtml(field.placeholder || '')}" /></label>`;
  }).join('');
  dialog.innerHTML = `<form method="dialog" class="admin-dialog-card"><button class="dialog-close" type="button" aria-label="Close dialog">×</button><span class="eyebrow">Admin control</span><h2>${escapeHtml(title)}</h2><p>${escapeHtml(description)}</p><div class="dialog-fields">${fieldMarkup}</div><div class="dialog-actions"><button class="btn secondary" type="button" data-dialog-cancel>Cancel</button><button class="btn ${danger ? 'danger' : 'primary'}" type="submit">${escapeHtml(submitLabel)}</button></div><p class="dialog-error" role="alert"></p></form>`;
  document.body.append(dialog);
  const form = dialog.querySelector('form');
  const close = () => { dialog.close(); dialog.remove(); };
  dialog.querySelector('.dialog-close').addEventListener('click', close);
  dialog.querySelector('[data-dialog-cancel]').addEventListener('click', close);
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const submit = form.querySelector('[type="submit"]');
    const error = form.querySelector('.dialog-error');
    error.textContent = '';
    try {
      const result = await withButtonLoading(submit, `${submitLabel}…`, () => onSubmit(Object.fromEntries(new FormData(form))), form);
      close();
      if (typeof result === 'function') result();
    } catch (err) {
      error.textContent = err.message || 'The change could not be saved.';
    }
  });
  dialog.showModal();
  dialog.querySelector('input, select, textarea')?.focus();
}

function showToast(message, type = 'info') {
  let region = document.querySelector('#toast-region');
  if (!region) {
    region = document.createElement('div');
    region.id = 'toast-region';
    region.className = 'toast-region';
    region.setAttribute('aria-live', 'polite');
    region.setAttribute('aria-relevant', 'additions');
    document.body.append(region);
  }
  const toast = document.createElement('div');
  toast.className = `app-toast ${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
  const text = document.createElement('p');
  text.textContent = message;
  const dismiss = document.createElement('button');
  dismiss.className = 'toast-dismiss';
  dismiss.type = 'button';
  dismiss.setAttribute('aria-label', 'Dismiss notification');
  dismiss.textContent = '×';
  const remove = () => {
    toast.classList.add('is-leaving');
    toast.addEventListener('transitionend', () => toast.remove(), { once: true });
    setTimeout(() => toast.remove(), 250);
  };
  dismiss.addEventListener('click', remove);
  toast.append(text, dismiss);
  region.append(toast);
  setTimeout(remove, type === 'error' ? 8000 : 5500);
}

function showJudgeCredentials(fullName, passcode) {
  const dialog = document.createElement('dialog');
  dialog.className = 'feedback-dialog';
  dialog.innerHTML = `<form method="dialog" class="feedback-dialog-card">
    <span class="feedback-icon success" aria-hidden="true">✓</span>
    <span class="eyebrow">Judge account ready</span>
    <h2>Judge account created</h2>
    <p>Share these sign-in details with ${escapeHtml(fullName)}.</p>
    <div class="credential-field"><span>Login name</span><strong>${escapeHtml(fullName)}</strong></div>
    <div class="credential-field"><span>Passcode</span><code>${escapeHtml(passcode)}</code><button class="btn secondary" type="button" data-copy-passcode>Copy</button></div>
    <p class="form-help">This one-time password is random and shown only now. Share it securely with the judge.</p>
    <div class="dialog-actions"><button class="btn primary" type="submit">Done</button></div>
  </form>`;
  document.body.append(dialog);
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  dialog.querySelector('[data-copy-passcode]').addEventListener('click', async event => {
    try {
      await navigator.clipboard.writeText(passcode);
      event.currentTarget.textContent = 'Copied';
    } catch (error) {
      console.error('Unable to copy the judge passcode.', error);
      showToast('Could not copy the passcode. Select and copy it manually.', 'warning');
    }
  });
  dialog.showModal();
}

function addVenue() {
  openAdminDialog({
    title: 'Add a venue',
    description: 'Set the room, stage, and table capacity for team allocation.',
    submitLabel: 'Add venue',
    fields: [
      { name: 'name', label: 'Venue name', maxLength: 100 },
      { name: 'stage', label: 'Event stage', type: 'select', value: '1', options: [{ value: '1', label: 'Stage 1' }, { value: '2', label: 'Stage 2' }] },
      { name: 'totalTables', label: 'Table capacity', type: 'number', min: 1, max: 500, value: '15' },
      { name: 'tablePrefix', label: 'Table label prefix', value: 'T', maxLength: 12 },
    ],
    onSubmit: async values => {
      const totalTables = Number(values.totalTables);
      if (!Number.isSafeInteger(totalTables) || totalTables < 1) throw new Error('Table capacity must be a whole number greater than zero.');
      const cleanName = values.name.trim();
      if (!cleanName) throw new Error('Enter a venue name.');
      const venue = { id: createId(), name: cleanName, stage: Number(values.stage), totalTables, tablePrefix: values.tablePrefix.trim() || 'T', allowedModules: ['Theme-Based', 'FYP', 'Games'], occupiedTables: {}, active: true };
      await setDoc(doc(db, 'venues', venue.id), venue);
      saveState(s => { if (!s.venues.some(existing => existing.id === venue.id)) s.venues.push(venue); });
      showAdminView('venues');
    },
  });
}

function addJudge() {
  openAdminDialog({
    title: 'Add a judge',
    description: 'Create a judge login and assign evaluation access.',
    submitLabel: 'Create judge login',
    fields: [
      { name: 'firstName', label: 'First name', maxLength: 60 },
      { name: 'lastName', label: 'Last name', maxLength: 60 },
      { name: 'designation', label: 'Designation / department', value: 'Faculty', maxLength: 100 },
      { name: 'assignedStage', label: 'Assigned stage', type: 'select', value: 'Both', options: [{ value: 'Stage 1', label: 'Stage 1' }, { value: 'Stage 2', label: 'Stage 2' }, { value: 'Both', label: 'Both stages' }] },
    ],
    onSubmit: async values => {
      const firstName = values.firstName.trim();
      const lastName = values.lastName.trim();
      const designation = values.designation.trim();
      if (!firstName || !lastName) throw new Error('Enter both the judge’s first and last name.');
      const fullName = `${firstName} ${lastName}`;
      const passcode = generateJudgePassword();
      const judge = { id: createId(), firstName, lastName, fullName, designation, department: designation, assignedStage: values.assignedStage, active: true, assignedVenue: '', defaultVenueId: '', teamLimit: 0, assignedModule: '' };
      const email = judgeAuthEmail(judge);
      if (state.judges.some(existing => judgeAuthEmail(existing) === email)) throw new Error('A judge with this name already maps to the same Firebase sign-in email.');

      let secondaryApp;
      let secondaryUser;
      let createdJudgeAccount = false;
      try {
        secondaryApp = initializeApp(firebaseConfig, `Secondary-${createId()}`);
        const secondaryAuth = getAuth(secondaryApp);
        let credential;
        try {
          credential = await createUserWithEmailAndPassword(secondaryAuth, email, passcode);
          createdJudgeAccount = true;
        } catch (error) {
          if (error.code === 'auth/email-already-in-use') {
            throw new Error('A Firebase Authentication account already exists for this name. Ask the administrator to resolve that account before creating a new judge profile.');
          }
          throw error;
        }
        secondaryUser = credential.user;
        judge.id = credential.user.uid;
        await setDoc(doc(db, 'judges', judge.id), { ...judge, uid: credential.user.uid });
        saveState(s => s.judges.push(judge));
        showAdminView('judges');
        return () => showJudgeCredentials(fullName, passcode);
      } catch (error) {
        if (secondaryUser && createdJudgeAccount) await deleteUser(secondaryUser).catch(cleanupError => console.error('Unable to roll back the temporary judge account.', cleanupError));
        throw error;
      } finally {
        if (secondaryApp) await deleteApp(secondaryApp).catch(error => console.error('Unable to dispose of the secondary Firebase app.', error));
      }
    },
  });
}

function changeJudgePassword(judgeId) {
  const judge = state.judges.find(item => item.id === judgeId);
  if (!judge) {
    showToast('This judge is no longer in the roster. Refresh the list and try again.', 'error');
    return;
  }

  openAdminDialog({
    title: `Change password for ${judge.fullName}`,
    description: 'Enter the judge’s current password and choose a new password. The new password is saved only in Firebase Authentication.',
    submitLabel: 'Change password',
    fields: [
      { name: 'currentPassword', label: 'Judge’s current password', type: 'password', autocomplete: 'current-password', maxLength: 256 },
      { name: 'newPassword', label: 'New password (at least 6 characters)', type: 'password', autocomplete: 'new-password', minLength: 6, maxLength: 256 },
      { name: 'confirmPassword', label: 'Confirm new password', type: 'password', autocomplete: 'new-password', minLength: 6, maxLength: 256 },
    ],
    onSubmit: async values => {
      if (values.newPassword !== values.confirmPassword) throw new Error('The new passwords do not match.');
      if (values.newPassword === values.currentPassword) throw new Error('Choose a new password that is different from the current password.');

      let secondaryApp;
      try {
        secondaryApp = initializeApp(firebaseConfig, `Password-${createId()}`);
        const secondaryAuth = getAuth(secondaryApp);
        const credential = await signInWithEmailAndPassword(secondaryAuth, judgeAuthEmail(judge), values.currentPassword);
        if (credential.user.uid !== judge.id) {
          throw new Error('The Firebase account does not match this judge roster entry.');
        }
        await updatePassword(credential.user, values.newPassword);
        try {
          await setDoc(doc(db, 'judges', judge.id), { sessionValidAfter: serverTimestamp() }, { merge: true });
        } catch (error) {
          throw new Error(`The password changed, but session invalidation could not be saved. Existing sessions may remain usable until their one-hour limit. ${error.message}`);
        }
      } finally {
        if (secondaryApp) {
          await signOut(getAuth(secondaryApp)).catch(error => console.error('Unable to sign out of the temporary judge authentication session.', error));
          await deleteApp(secondaryApp).catch(error => console.error('Unable to dispose of the temporary judge authentication app.', error));
        }
      }

      showToast(`Password changed for ${judge.fullName}.`, 'success');
    },
  });
}

function changeAdminPassword() {
  openAdminDialog({
    title: 'Change Admin password',
    description: 'Confirm your current Admin password and choose a new password. The new password is saved only in Firebase Authentication.',
    submitLabel: 'Change password',
    fields: [
      { name: 'currentPassword', label: 'Current password', type: 'password', autocomplete: 'current-password', maxLength: 256 },
      { name: 'newPassword', label: 'New password (at least 6 characters)', type: 'password', autocomplete: 'new-password', minLength: 6, maxLength: 256 },
      { name: 'confirmPassword', label: 'Confirm new password', type: 'password', autocomplete: 'new-password', minLength: 6, maxLength: 256 },
    ],
    onSubmit: async values => {
      if (values.newPassword !== values.confirmPassword) throw new Error('The new passwords do not match.');
      if (values.newPassword === values.currentPassword) throw new Error('Choose a new password that is different from the current password.');

      const currentUser = auth.currentUser;
      if (!currentUser?.email) throw new Error('Your Admin session is no longer active. Sign in again before changing your password.');
      const credential = EmailAuthProvider.credential(currentUser.email, values.currentPassword);
      await reauthenticateWithCredential(currentUser, credential);
      await updatePassword(currentUser, values.newPassword);
      try {
        await getIdTokenResult(currentUser, true);
        await setDoc(doc(db, 'admins', currentUser.uid), { sessionValidAfter: serverTimestamp() }, { merge: true });
      } catch (error) {
        throw new Error(`The password changed, but session invalidation could not be saved. Existing sessions may remain usable until their one-hour limit. ${error.message}`);
      }
      return () => {
        void endPortalSession('Admin password changed. Sign in again with your new password.', '#/login/admin', 'success');
      };
    },
  });
}

function addCriterion(key) {
  openAdminDialog({
    title: 'Add rubric criterion',
    description: 'Give judges clear guidance and set the score range.',
    submitLabel: 'Add criterion',
    fields: [
      { name: 'title', label: 'Criterion title', maxLength: 120 },
      { name: 'description', label: 'Description / scoring guidance', type: 'textarea', required: false, maxLength: 500 },
      { name: 'maxScore', label: 'Maximum score', type: 'number', min: 1, max: 100, value: '10' },
      { name: 'weight', label: 'Weight (%)', type: 'number', min: 0, max: 100, value: '10' },
      { name: 'moduleHints', label: 'Judge tips', type: 'textarea', required: false, maxLength: 400 },
    ],
    onSubmit: async values => {
      const maxScore = Number(values.maxScore);
      const weight = Number(values.weight);
      if (!Number.isFinite(maxScore) || maxScore < 1 || !Number.isFinite(weight) || weight < 0 || weight > 100) throw new Error('Enter a maximum score above zero and a weight between 0 and 100.');
      const title = values.title.trim();
      if (!title) throw new Error('Enter a criterion title.');
      const updatedRubrics = structuredClone(state.rubrics);
      updatedRubrics.categoryCriteria[key].push({ id: createId(), title, description: values.description.trim(), maxScore, weight, moduleHints: values.moduleHints.trim() });
      await setDoc(doc(db, 'config', 'rubrics'), updatedRubrics, { merge: true });
      saveState(s => { s.rubrics = updatedRubrics; });
      showAdminView(activeAdminView);
    },
  });
}

function openResetDialog() {
  if (!adminDataLoaded) {
    showToast('Portal records are still loading. Wait for synchronization before resetting.', 'warning');
    return;
  }
  const teamCount = state.teams.length;
  const judgeCount = state.judges.length;
  openAdminDialog({
    title: 'Reset the portal?',
    description: `This permanently removes ${teamCount} team records and ${judgeCount} judge roster entries, then closes both judging stages. Submitted evaluations can only be deleted by their judge while the stage is open. Rubrics, venues, and event configuration will be preserved. Confirm with your Admin password.`,
    submitLabel: 'Reset portal data',
    danger: true,
    fields: [{ name: 'password', label: 'Admin password', type: 'password', maxLength: 256 }],
    onSubmit: async values => {
      const currentUser = auth.currentUser;
      if (!currentUser?.email) throw new Error('Your Admin session is no longer active. Sign in again before resetting.');
      try {
        const credential = EmailAuthProvider.credential(currentUser.email, values.password);
        await reauthenticateWithCredential(currentUser, credential);
      } catch {
        throw new Error('Password confirmation failed. No portal data was changed.');
      }

      setSyncStatus('saving');
      try {
        const teamIds = state.teams.map(team => team.id);
        const evaluationIds = Object.keys(state.evaluations);
        if (evaluationIds.length) {
          throw new Error('The portal cannot be reset while submitted evaluations exist. Only judges may delete their own scores while the matching stage is open.');
        }
        const judgeIds = state.judges.map(judge => judge.id);
        await commitDeleteChunks('teams', teamIds);
        await commitDeleteChunks('judges', judgeIds);

        for (const venue of state.venues) {
          await setDoc(doc(db, 'venues', venue.id), { occupiedTables: {} }, { merge: true });
        }
        await setDoc(doc(db, 'counters', 'checkin'), { nextCheckInOrder: 0, teamNumbers: {} }, { merge: true });
        await setDoc(doc(db, 'config', 'judging'), {
          stage1Open: false,
          stage2Unlocked: false,
        }, { merge: true });
        await setDoc(doc(db, 'config', 'publicEvent'), {
          finalWinners: [],
          finalWinnersAnnounced: false,
          finalWinnersAnnouncedAt: null,
        }, { merge: true });

        saveState(s => {
          s.teams = [];
          s.judges = [];
          s.evaluations = {};
          s.venues = s.venues.map(venue => ({ ...venue, occupiedTables: {} }));
          s.event.stage1Open = false;
          s.event.stage2Unlocked = false;
          s.event.finalWinners = [];
          s.event.finalWinnersAnnounced = false;
          s.event.finalWinnersAnnouncedAt = null;
        });
        finalResultsFeedback = null;
        selectedTeamProfileId = '';
        showAdminView('overview');
        updateSyncStatus();
        showToast('Portal entries and Stage 2 controls have been reset. Rubrics, venues, and event settings were preserved.', 'success');
      } catch (error) {
        setSyncStatus('error');
        throw new Error(`Reset could not be completed fully. Check the connection and Firestore permissions before retrying. ${error.message}`);
      }
    },
  });
}

async function commitDeleteChunks(collectionName, ids) {
  for (let start = 0; start < ids.length; start += 450) {
    const batch = writeBatch(db);
    ids.slice(start, start + 450).forEach(id => batch.delete(doc(db, collectionName, id)));
    await batch.commit();
  }
}

function calculateStage2Results() {
  if (!adminDataLoaded) throw new Error('Wait for live evaluation records to finish loading before announcing results.');
  const finalists = state.teams.filter(team => team.promotedToStage2 && team.stage2CheckedIn);
  if (!finalists.length) throw new Error('No Stage 2 finalists have checked in for Day 2.');

  const missingTeams = teamsBelowEvaluationRequirement(2);
  if (missingTeams.length) {
    const required = minimumEvaluationsForStage(2);
    throw new Error(`Every checked-in Stage 2 finalist needs at least ${required} evaluations before results can be announced. Missing: ${missingTeams.map(({ team, count }) => `Team ${team.teamNumber} (${count}/${required})`).join(', ')}.`);
  }

  const finalistIds = new Set(finalists.map(team => team.id));
  const evaluationsByTeam = new Map();
  Object.values(state.evaluations).forEach(evaluation => {
    if (evaluation.stage !== 2 || !finalistIds.has(evaluation.teamId)) return;
    const scores = evaluationsByTeam.get(evaluation.teamId) || [];
    scores.push(Number(evaluation.totalScore) || 0);
    evaluationsByTeam.set(evaluation.teamId, scores);
  });

  return ['Theme-Based', 'FYP', 'Games'].map(module => {
    const standings = finalists
      .filter(team => team.module === module)
      .map(team => {
        const scores = evaluationsByTeam.get(team.id) || [];
        return {
          teamId: team.id,
          teamNumber: team.teamNumber,
          projectTitle: team.projectTitle,
          averageScore: scores.reduce((sum, score) => sum + score, 0) / scores.length,
          evaluationCount: scores.length,
        };
      })
      .sort((a, b) => b.averageScore - a.averageScore || Number(a.teamNumber) - Number(b.teamNumber));

    let previousScore = null;
    let previousRank = 0;
    standings.forEach((team, index) => {
      team.rank = team.averageScore === previousScore ? previousRank : index + 1;
      previousScore = team.averageScore;
      previousRank = team.rank;
    });
    return { module, standings };
  });
}

async function announceFinalWinners(button) {
  try {
    await withButtonLoading(button, 'Calculating winners…', async () => {
      if (!adminDataLoaded) throw new Error('Wait for live team and evaluation records to finish loading before announcing results.');
      const missingTeams = teamsBelowEvaluationRequirement(2);
      if (missingTeams.length) {
        finalResultsFeedback = { success: false, message: 'Final winners cannot be announced until every checked-in Stage 2 finalist meets the evaluation requirement.' };
        showAdminView('monitor');
        showEvaluationRequirementDialog(2, missingTeams);
        return;
      }
      const finalWinners = calculateStage2Results();
      await setDoc(doc(db, 'config', 'publicEvent'), {
        finalWinners,
        finalWinnersAnnounced: true,
        finalWinnersAnnouncedAt: serverTimestamp(),
      }, { merge: true });
      saveState(s => {
        s.event.finalWinners = finalWinners;
        s.event.finalWinnersAnnounced = true;
        s.event.finalWinnersAnnouncedAt = new Date().toISOString();
      });
      finalResultsFeedback = { success: true, message: 'Stage 2 results are now visible on the public event page.' };
      showAdminView('monitor');
    });
  } catch (error) {
    if (error.code) {
      console.error('Unable to publish final Stage 2 results.', error);
      setSyncStatus('error');
    }
    finalResultsFeedback = { success: false, message: error.message || 'The final results could not be announced.' };
    showAdminView('monitor');
  }
}

async function promoteFinalists(button) {
  const counts = { 'Theme-Based': 5, FYP: 5, Games: 3 };
  await withButtonLoading(button, 'Promoting finalists…', async () => {
    if (!adminDataLoaded) {
      showToast('Wait for live team and evaluation records to finish loading before promoting finalists.', 'warning');
      return;
    }
    const missingTeams = teamsBelowEvaluationRequirement(1);
    if (missingTeams.length) {
      showEvaluationRequirementDialog(1, missingTeams);
      return;
    }
    const promoted = new Set();
    const slots = new Map();
    Object.entries(counts).forEach(([module, count]) => {
      checkedInTeamsForStage(1).filter(t => t.module === module).sort((a, b) => (b.stage1AvgScore || 0) - (a.stage1AvgScore || 0)).slice(0, count).forEach((team, index) => {
        promoted.add(team.id);
        slots.set(team.id, `Slot ${index + 1}`);
      });
    });
    const batch = writeBatch(db);
    state.teams.forEach(team => batch.set(doc(db, 'teams', team.id), {
      promotedToStage2: promoted.has(team.id),
      stage2Slot: slots.get(team.id) || '',
    }, { merge: true }));
    batch.set(doc(db, 'config', 'judging'), {
      stage1Open: false,
      stage2Unlocked: true,
    }, { merge: true });
    batch.set(doc(db, 'config', 'publicEvent'), {
      finalWinners: [],
      finalWinnersAnnounced: false,
      finalWinnersAnnouncedAt: null,
    }, { merge: true });
    await batch.commit();
    saveState(s => {
      s.teams.forEach(team => {
        team.promotedToStage2 = promoted.has(team.id);
        team.stage2Slot = slots.get(team.id) || '';
      });
      s.event.stage1Open = false;
      s.event.stage2Unlocked = true;
      s.event.finalWinners = [];
      s.event.finalWinnersAnnounced = false;
      s.event.finalWinnersAnnouncedAt = null;
    });
    finalResultsFeedback = null;
    showAdminView('monitor');
  }).catch(reportCloudWriteError);
}

function downloadBackup() {
  downloadFile('app-development-exhibition-full-backup.json', JSON.stringify({ exportedAt: new Date().toISOString(), ...state }, null, 2), 'application/json');
}
function downloadCsv() {
  const headers = ['teamNumber', 'teamName', 'projectTitle', 'module', 'totalMembers', 'leadName', 'contact', 'members', 'techStack', 'venueName', 'tableNumber', 'stage1Status', 'stage1AvgScore', 'stage1EvalCount', 'promotedToStage2', 'stage2Slot'];
  const rows = state.teams.map(team => headers.map(header => {
    let value = team[header] ?? '';
    if (header === 'members') value = (team.members || []).map(member => typeof member === 'string' ? member : `${member.name} (${member.contact || ''})`).join('; ');
    return `"${String(value).replaceAll('"', '""')}"`;
  }).join(','));
  downloadFile('app-development-exhibition-teams.csv', [headers.join(','), ...rows].join('\n'), 'text/csv');
}
function downloadFinalistsPdf() {
  if (!state.event.stage2Unlocked) {
    showToast('Unlock Stage 2 before exporting the finalist report.', 'warning');
    return;
  }
  const moduleOrder = ['Theme-Based', 'FYP', 'Games'];
  const finalists = state.teams
    .filter(team => team.promotedToStage2)
    .slice()
    .sort((a, b) => moduleOrder.indexOf(a.module) - moduleOrder.indexOf(b.module)
      || (Number(b.stage1AvgScore) || 0) - (Number(a.stage1AvgScore) || 0)
      || Number(a.teamNumber) - Number(b.teamNumber));
  if (!finalists.length) {
    showToast('There are no Stage 2 finalists to export.', 'warning');
    return;
  }
  const reportWindow = window.open('', '_blank');
  if (!reportWindow) {
    showToast('The finalist report window was blocked. Allow pop-ups and try again.', 'error');
    return;
  }
  const rows = finalists.map(team => {
    const evaluations = Object.values(state.evaluations)
      .filter(evaluation => evaluation.teamId === team.id)
      .sort((a, b) => a.stage - b.stage || String(a.judgeName || '').localeCompare(String(b.judgeName || '')));
    const summary = teamScoreSummary(team);
    const members = Array.isArray(team.members) ? team.members.map(member =>
      typeof member === 'string' ? member : `${member.name}${member.contact ? ` (${member.contact})` : ''}`).filter(Boolean).join(', ') : '';
    return `<article class="team-report">
      <h2>Team ${escapeHtml(team.teamNumber)} · ${escapeHtml(team.teamName || team.leadName || 'Unnamed team')}</h2>
      <p class="project"><strong>${escapeHtml(team.projectTitle)}</strong> · ${escapeHtml(team.module)}</p>
      <dl>
        <div><dt>Lead</dt><dd>${escapeHtml(team.leadName || '—')}</dd></div>
        <div><dt>Contact</dt><dd>${escapeHtml(team.contact || '—')}</dd></div>
        <div><dt>Team members</dt><dd>${escapeHtml(team.totalMembers || (members ? members.split(', ').length + 1 : 1))}${members ? ` · ${escapeHtml(members)}` : ''}</dd></div>
        <div><dt>Venue / table</dt><dd>${escapeHtml(team.venueName || '—')} · ${escapeHtml(team.tableNumber || team.teamNumber)}</dd></div>
        <div><dt>Tech stack / notes</dt><dd>${escapeHtml(team.techStack || '—')}</dd></div>
        <div><dt>Stage 1 average</dt><dd>${summary.stage1Average === null ? 'No evaluations' : `${summary.stage1Average.toFixed(1)} / 100`}</dd></div>
        <div><dt>Stage 2 average</dt><dd>${summary.stage2Average === null ? 'No evaluations' : `${summary.stage2Average.toFixed(1)} / 100`}</dd></div>
        <div><dt>All-evaluations average</dt><dd>${summary.average === null ? 'No evaluations' : `${summary.average.toFixed(1)} / 100`}</dd></div>
      </dl>
      <h3>Judge evaluations (${evaluations.length})</h3>
      ${evaluations.length ? `<table><thead><tr><th>Stage</th><th>Judge</th><th>Score</th></tr></thead><tbody>${evaluations.map(evaluation => `<tr><td>Stage ${evaluation.stage}</td><td>${escapeHtml(evaluation.judgeName || 'Judge')}</td><td>${Number(evaluation.totalScore || 0)} / 100</td></tr>`).join('')}</tbody></table>` : '<p>No evaluations recorded.</p>'}
    </article>`;
  }).join('');
  reportWindow.document.open();
  reportWindow.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>APP DEVELOPMENT EXHIBITION — Top ${finalists.length} Finalists</title>
    <style>
      body{font:12px Arial,sans-serif;color:#111827;margin:28px}h1{font-size:22px;color:#14295e;margin:0 0 5px}
      .report-meta{color:#64748b;margin:0 0 24px}.team-report{border-top:2px solid #1e3a8a;padding:14px 0 18px;break-inside:avoid}
      h2{font-size:17px;color:#14295e;margin:0 0 4px}.project{margin:0 0 12px;color:#475569}
      dl{display:grid;grid-template-columns:1fr 1fr;gap:7px 18px;margin:0 0 14px}
      dl div{display:grid;grid-template-columns:125px 1fr;gap:8px}dt{font-weight:bold;color:#475569}dd{margin:0;overflow-wrap:anywhere}
      h3{font-size:13px;margin:12px 0 5px;color:#14295e}table{width:100%;border-collapse:collapse}
      th,td{text-align:left;padding:5px 7px;border:1px solid #cbd5e1}th{background:#eff6ff}
      @media print{body{margin:12mm}.team-report{break-inside:avoid}}
    </style></head><body><h1>APP DEVELOPMENT EXHIBITION — Top ${finalists.length} Finalists</h1>
      <p class="report-meta">Generated ${escapeHtml(new Date().toLocaleString())} · Averages include every recorded Stage 1 and Stage 2 evaluation.</p>${rows}
    </body></html>`);
  reportWindow.document.close();
  reportWindow.focus();
  reportWindow.print();
}
function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function updateSyncStatus() {
  setSyncStatus(failedFirebaseListeners.size ? 'error' : !navigator.onLine ? 'offline' : hasPendingWrites ? 'saving' : 'synced');
  if (!window.mobilixNetworkListeners) {
    window.mobilixNetworkListeners = true;
    window.addEventListener('online', updateSyncStatus);
    window.addEventListener('offline', () => setSyncStatus('offline'));
    onSnapshotsInSync(db, () => {
      updateSyncStatus();
    });
  }
}

function setSyncStatus(status) {
  const pill = document.querySelector('#sync-pill');
  if (!pill) return;
  const messages = {
    synced: 'Synced',
    saving: 'Saving...',
    offline: 'Offline — changes may not sync',
    error: 'Sync error — changes may not be saved',
  };
  const explanations = {
    synced: 'Cloud changes have been confirmed.',
    saving: 'Changes are being saved to Firebase.',
    offline: 'Firebase is offline. Changes are not stored persistently on this device.',
    error: 'The latest change could not be confirmed by Firebase.',
  };
  pill.className = `sync-pill ${status === 'synced' ? 'online' : 'offline'}`;
  pill.textContent = messages[status] || messages.error;
  pill.title = explanations[status] || explanations.error;
}

function reportCloudWriteError(error) {
  console.error('Firebase write failed.', error);
  setSyncStatus('error');
  showToast(`Firebase could not confirm this change. ${error.message}`, 'error');
}

window.addEventListener('hashchange', render);
listenForPublicEvent();
onAuthStateChanged(auth, async user => {
  if (user) {
    try {
      sessionLogoutInProgress = false;
      const tokenResult = await getIdTokenResult(user);
      if (auth.currentUser?.uid !== user.uid) return;
      authenticatedAtMs = Number(tokenResult.claims.auth_time) * 1000;
      if (!Number.isFinite(authenticatedAtMs) || Date.now() >= authenticatedAtMs + maxSessionAgeMs) {
        await endPortalSession('Your one-hour session has expired. Sign in again.');
        return;
      }
      const [adminDoc, judgeDoc] = await Promise.all([
        getDoc(doc(db, 'admins', user.uid)),
        getDoc(doc(db, 'judges', user.uid)),
      ]);
      if (auth.currentUser?.uid !== user.uid) return;
      state = structuredClone(seed);
      state.rubrics = mergeRubrics(state.rubrics);
      if (adminDoc.exists()) {
        if (!isSessionCurrent(adminDoc.data())) {
          await endPortalSession('Your Admin session has been revoked. Sign in again.');
          return;
        }
        verifiedPortalRole = 'admin';
        localStorage.setItem('mobilix_admin_session', JSON.stringify({ email: user.email || '', uid: user.uid }));
        localStorage.removeItem('mobilix_judge_session');
        scheduleSessionExpiry(user);
        await ensureCloudDefaults();
        listenToCloudData(false);
      }
      else if (judgeDoc.exists() && judgeDoc.data().active) {
        const judge = { id: judgeDoc.id, ...judgeDoc.data() };
        if (!isSessionCurrent(judge)) {
          await endPortalSession('Your judge session has been revoked. Sign in again.');
          return;
        }
        verifiedPortalRole = 'judge';
        localStorage.setItem('mobilix_judge_session', JSON.stringify({ ...judge, uid: user.uid }));
        localStorage.removeItem('mobilix_admin_session');
        scheduleSessionExpiry(user);
        listenToCloudData(true);
      } else {
        await endPortalSession('This account does not have an active portal role.');
        return;
      }
      authStateReady = true;
      writeStore(state);
      render();
    } catch (error) {
      console.error('Unable to verify the authenticated portal role.', error);
      setSyncStatus('error');
      await endPortalSession('Your portal session could not be verified. Sign in again.');
    }
  } else {
    authStateReady = true;
    const publicEvent = publicEventData(state.event);
    clearLocalPortalState();
    state.event = { ...seed.event, ...publicEvent };
    writeStore(state);
    stopCloudListeners.forEach(stop => stop());
    stopCloudListeners = [];
    cloudListening = false;
    currentPortalIsJudge = false;
    adminDataLoaded = false;
    loadedAdminReferences.clear();
    pendingSnapshots.clear();
    hasPendingWrites = false;
    updateSyncStatus();
    render();
  }
});
render();
