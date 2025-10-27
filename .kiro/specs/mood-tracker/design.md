# Design Document - Healthy Me Mood Tracker

## Overview

The Healthy Me mood tracking system is a React-based single-page application built with TypeScript and Vite. The system provides a comprehensive mood tracking experience with four main functional areas: daily mood recording, calendar visualization, statistical analysis, and historical data review. The application supports both authenticated and anonymous users with Firebase integration for cloud storage and local storage fallback.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    A[React Frontend] --> B[Authentication Layer]
    A --> C[Data Management Layer]
    A --> D[UI Components Layer]
    
    B --> E[Firebase Auth]
    B --> F[Anonymous Session]
    
    C --> G[Firebase Firestore]
    C --> H[LocalStorage Fallback]
    C --> I[Data Synchronization]
    
    D --> J[Mood Recording]
    D --> K[Calendar View]
    D --> L[Statistics Dashboard]
    D --> M[History View]
```

### Component Architecture

The application follows a modular React component structure with clear separation of concerns:

- **App Component**: Main application shell with routing and authentication state
- **Authentication Components**: Login, register, and anonymous access
- **Core Feature Components**: Mood recorder, calendar, stats, and history
- **Shared Components**: UI elements, modals, and utility components
- **Services**: Firebase integration, data management, and storage utilities

## Components and Interfaces

### Core Components

#### 1. App Component (`App.tsx`)
- **Purpose**: Main application container and state management
- **State**: User authentication status, current tab, global loading states
- **Props**: None (root component)
- **Key Methods**: 
  - `handleAuthStateChange()`: Manages user authentication state
  - `switchTab()`: Handles navigation between main sections

#### 2. AuthenticationManager Component
- **Purpose**: Handles all authentication flows
- **State**: Login form data, registration form data, loading states
- **Props**: `onAuthSuccess: (user: User | null) => void`
- **Key Methods**:
  - `handleEmailLogin()`: Email/password authentication
  - `handleRegistration()`: New user registration
  - `handleAnonymousLogin()`: Anonymous session creation
  - `handleLogout()`: User logout and cleanup

#### 3. MoodRecorder Component
- **Purpose**: Daily mood entry creation and editing
- **State**: Current mood selection, note text, image data, behavior checkboxes
- **Props**: `user: User | null`, `onEntrySubmit: (entry: MoodEntry) => void`
- **Key Methods**:
  - `selectMood()`: Mood state selection
  - `handleImageUpload()`: Image attachment processing
  - `submitEntry()`: Entry validation and submission

#### 4. CalendarView Component
- **Purpose**: Visual calendar display of mood entries
- **State**: Current month/year, selected date, mood entries data
- **Props**: `entries: MoodEntry[]`, `onDateSelect: (date: string) => void`
- **Key Methods**:
  - `renderCalendarGrid()`: Calendar layout generation
  - `getMoodForDate()`: Retrieve mood data for specific date
  - `navigateMonth()`: Month navigation

#### 5. StatsView Component
- **Purpose**: Statistical analysis and chart visualization
- **State**: Chart data, selected time range, analysis metrics
- **Props**: `entries: MoodEntry[]`
- **Key Methods**:
  - `generateChartData()`: Process entries for chart display
  - `calculateTrends()`: Mood pattern analysis
  - `renderCharts()`: Chart.js integration

#### 6. HistoryView Component
- **Purpose**: Chronological list of mood entries
- **State**: Filtered entries, search query, pagination
- **Props**: `entries: MoodEntry[]`, `onEntryEdit: (entry: MoodEntry) => void`
- **Key Methods**:
  - `filterEntries()`: Search and filter functionality
  - `renderEntryList()`: Entry display formatting

### Data Interfaces

#### MoodEntry Interface
```typescript
interface MoodEntry {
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
```

#### User Interface
```typescript
interface User {
  uid: string;
  email?: string;
  isAnonymous: boolean;
  displayName?: string;
}
```

#### AppState Interface
```typescript
interface AppState {
  user: User | null;
  isAuthenticated: boolean;
  currentTab: 'record' | 'calendar' | 'stats' | 'history';
  entries: MoodEntry[];
  loading: boolean;
  error: string | null;
}
```

## Data Models

### Firebase Firestore Structure

**Collection**: `mood_entries`
**Document ID Pattern**: `${userId}_${date}`

```json
{
  "userId": "string",
  "date": "2025-10-27",
  "mood": "green",
  "moodName": "ดี",
  "smoking": false,
  "drinking": true,
  "note": "วันนี้อารมณ์ดีมาก",
  "image": "base64string",
  "timestamp": 1730000000000,
  "synced": true
}
```

### LocalStorage Structure

**Key Pattern**: `mood_entry_${date}`
**Fallback Key**: `mood_entries_backup`

LocalStorage maintains the same data structure as Firestore for seamless synchronization.

### Data Synchronization Strategy

1. **Online Mode**: Direct Firestore operations with immediate sync
2. **Offline Mode**: LocalStorage operations with sync queue
3. **Hybrid Mode**: LocalStorage first, then background Firestore sync
4. **Conflict Resolution**: Timestamp-based with user confirmation for conflicts

## Error Handling

### Error Categories and Responses

#### 1. Authentication Errors
- **Invalid Credentials**: Display user-friendly error message with retry option
- **Network Timeout**: Offer offline mode continuation
- **Account Exists**: Redirect to login with pre-filled email

#### 2. Data Storage Errors
- **Firestore Unavailable**: Automatic fallback to LocalStorage with user notification
- **Storage Quota Exceeded**: Prompt user to delete old entries or upgrade storage
- **Sync Failures**: Queue operations for retry with visual indicators

#### 3. Validation Errors
- **Missing Required Fields**: Inline validation with specific field highlighting
- **Invalid Date Format**: Auto-correction with user confirmation
- **Image Size Limits**: Automatic compression with quality options

#### 4. UI/UX Errors
- **Component Load Failures**: Graceful degradation with basic functionality
- **Chart Rendering Issues**: Fallback to table view with export options
- **Navigation Errors**: Reset to default tab with state preservation

### Error Recovery Mechanisms

```typescript
interface ErrorHandler {
  handleAuthError(error: AuthError): void;
  handleDataError(error: DataError): Promise<boolean>;
  handleValidationError(error: ValidationError): void;
  handleNetworkError(error: NetworkError): Promise<void>;
}
```

## Testing Strategy

### Unit Testing Approach

#### Component Testing
- **React Testing Library**: Component rendering and interaction testing
- **Jest**: Logic and utility function testing
- **Mock Services**: Firebase and external dependency mocking

#### Test Coverage Areas
1. **Authentication Flow**: Login, registration, anonymous access
2. **Mood Entry Operations**: Create, read, update, delete
3. **Data Synchronization**: Online/offline mode switching
4. **UI Interactions**: Tab navigation, form submissions, calendar interactions
5. **Error Scenarios**: Network failures, validation errors, storage issues

### Integration Testing

#### Firebase Integration
- **Firestore Operations**: CRUD operations with real Firebase instance
- **Authentication Flow**: Complete auth cycle testing
- **Offline Capabilities**: Network disconnection simulation

#### End-to-End User Flows
1. **New User Registration**: Account creation → first mood entry → data visualization
2. **Anonymous User Journey**: Anonymous access → mood tracking → optional account creation
3. **Data Migration**: Anonymous to registered user data transfer
4. **Cross-Session Persistence**: Data availability across browser sessions

### Performance Testing

#### Metrics and Benchmarks
- **Initial Load Time**: < 3 seconds on 3G connection
- **Tab Switching**: < 500ms transition time
- **Chart Rendering**: < 2 seconds for 365 days of data
- **Data Sync**: < 5 seconds for 100 entries

#### Optimization Strategies
- **Code Splitting**: Lazy loading for non-critical components
- **Image Optimization**: Automatic compression and WebP conversion
- **Data Caching**: Intelligent caching with invalidation strategies
- **Bundle Analysis**: Regular bundle size monitoring and optimization

## Security Considerations

### Data Protection
- **Client-Side Encryption**: Sensitive notes encrypted before storage
- **Image Sanitization**: Uploaded images processed for security
- **Input Validation**: Comprehensive validation on all user inputs
- **XSS Prevention**: Proper sanitization of user-generated content

### Authentication Security
- **Firebase Security Rules**: Proper Firestore access control
- **Session Management**: Secure token handling and expiration
- **Anonymous User Limits**: Rate limiting and data size restrictions
- **Password Requirements**: Strong password enforcement for registered users

### Privacy Compliance
- **Data Minimization**: Only collect necessary information
- **User Consent**: Clear privacy policy and data usage disclosure
- **Data Export**: User ability to export their data
- **Account Deletion**: Complete data removal option