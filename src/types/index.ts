export interface MoodEntry {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD format
  mood: 'green' | 'yellow' | 'red';
  moodName: string;
  smoking: boolean;
  drinking: boolean;
  note: string;
  image?: string; // base64 encoded
  timestamp: number;
  synced: boolean; // for offline/online sync tracking
}

export interface User {
  uid: string;
  email?: string;
  isAnonymous: boolean;
  displayName?: string;
}

export interface AppState {
  user: User | null;
  isAuthenticated: boolean;
  currentTab: 'record' | 'calendar' | 'stats' | 'history';
  entries: MoodEntry[];
  loading: boolean;
  error: string | null;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  email: string;
  password: string;
  confirmPassword: string;
}

export interface AuthError {
  code: string;
  message: string;
}

export interface DataError {
  type: 'firestore' | 'localStorage' | 'sync';
  message: string;
  retryable: boolean;
}

export interface ValidationError {
  field: string;
  message: string;
}

export interface NetworkError {
  message: string;
  offline: boolean;
}

export interface AuthenticationManagerProps {
  onAuthSuccess: (user: User | null) => void;
}

export interface MoodRecorderProps {
  user: User | null;
  onEntrySubmit: (entry: MoodEntry) => void;
}

export interface CalendarViewProps {
  entries: MoodEntry[];
  onDateSelect: (date: string) => void;
}

export interface StatsViewProps {
  entries: MoodEntry[];
}

export interface HistoryViewProps {
  entries: MoodEntry[];
  onEntryEdit: (entry: MoodEntry) => void;
}

export type MoodColor = 'green' | 'yellow' | 'red';
export type TabType = 'record' | 'calendar' | 'stats' | 'history';

export interface MoodOption {
  color: MoodColor;
  name: string;
  displayName: string;
}

export interface ChartData {
  labels: string[];
  datasets: {
    label: string;
    data: number[];
    backgroundColor: string[];
    borderColor?: string[];
  }[];
}

export interface StatsSummary {
  totalEntries: number;
  moodDistribution: Record<MoodColor, number>;
  smokingDays: number;
  drinkingDays: number;
  averageMoodScore: number;
  streaks: {
    current: number;
    longest: number;
  };
}

export interface ErrorHandler {
  handleAuthError(error: AuthError): void;
  handleDataError(error: DataError): Promise<boolean>;
  handleValidationError(error: ValidationError): void;
  handleNetworkError(error: NetworkError): Promise<void>;
}

export interface StorageAdapter {
  saveEntry(entry: MoodEntry): Promise<void>;
  getEntry(userId: string, date: string): Promise<MoodEntry | null>;
  getEntries(userId: string, startDate?: string, endDate?: string): Promise<MoodEntry[]>;
  deleteEntry(userId: string, date: string): Promise<void>;
  updateEntry(entry: MoodEntry): Promise<void>;
}

export interface SyncQueueItem {
  id: string;
  operation: 'create' | 'update' | 'delete';
  entry: MoodEntry;
  timestamp: number;
  retryCount: number;
}