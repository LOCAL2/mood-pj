import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { MoodEntry } from '../../types';

// Mock Firebase config
vi.mock('../../config/firebase', () => ({
  auth: null,
  db: null,
  isFirebaseConfigured: false,
  isFirebaseAvailable: () => false,
  isDevelopment: true,
  isProduction: false,
}));

// Mock Firestore functions
vi.mock('firebase/firestore', () => ({
  setDoc: vi.fn(),
  getDoc: vi.fn(),
  updateDoc: vi.fn(),
  deleteDoc: vi.fn(),
  getDocs: vi.fn(),
  onSnapshot: vi.fn(),
  doc: vi.fn(),
  collection: vi.fn(),
  query: vi.fn(),
  where: vi.fn(),
  orderBy: vi.fn(),
  limit: vi.fn(),
  Timestamp: {
    fromMillis: (ms: number) => ({ toMillis: () => ms }),
  },
}));

// Import after mocking
const { firestoreService } = await import('../firestoreService');

describe('FirestoreService', () => {
  const mockEntry: MoodEntry = {
    id: 'test_user_2025-10-27',
    userId: 'test_user',
    date: '2025-10-27',
    mood: 'green',
    moodName: 'ดี',
    smoking: false,
    drinking: true,
    note: 'วันนี้อารมณ์ดี',
    timestamp: Date.now(),
    synced: true,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Document ID Generation', () => {
    it('should generate correct document ID', () => {
      const docId = (firestoreService as any).getDocumentId('user123', '2025-10-27');
      expect(docId).toBe('user123_2025-10-27');
    });
  });

  describe('Data Mapping', () => {
    it('should map document to MoodEntry correctly', () => {
      const mockDoc = {
        data: () => ({
          userId: 'test_user',
          date: '2025-10-27',
          mood: 'green',
          moodName: 'ดี',
          smoking: false,
          drinking: true,
          note: 'วันนี้อารมณ์ดี',
          timestamp: { toMillis: () => 1730000000000 },
        }),
      };

      const entry = (firestoreService as any).mapDocumentToEntry(mockDoc, 'test_user_2025-10-27');

      expect(entry).toEqual({
        id: 'test_user_2025-10-27',
        userId: 'test_user',
        date: '2025-10-27',
        mood: 'green',
        moodName: 'ดี',
        smoking: false,
        drinking: true,
        note: 'วันนี้อารมณ์ดี',
        timestamp: 1730000000000,
        synced: true,
      });
    });

    it('should map MoodEntry to document correctly', () => {
      const documentData = (firestoreService as any).mapEntryToDocument(mockEntry);

      expect(documentData).toEqual({
        userId: 'test_user',
        date: '2025-10-27',
        mood: 'green',
        moodName: 'ดี',
        smoking: false,
        drinking: true,
        note: 'วันนี้อารมณ์ดี',
        image: undefined,
        timestamp: expect.objectContaining({
          toMillis: expect.any(Function),
        }),
        synced: true,
      });
    });
  });

  describe('Offline Mode', () => {
    it('should throw error when Firestore is not available', async () => {
      await expect(firestoreService.saveEntry(mockEntry)).rejects.toThrow(
        'Firestore is not available'
      );
    });

    it('should throw error when getting entry offline', async () => {
      await expect(firestoreService.getEntry('user123', '2025-10-27')).rejects.toThrow(
        'Firestore is not available'
      );
    });

    it('should throw error when getting entries offline', async () => {
      await expect(firestoreService.getEntries('user123')).rejects.toThrow(
        'Firestore is not available'
      );
    });

    it('should throw error when updating entry offline', async () => {
      await expect(firestoreService.updateEntry(mockEntry)).rejects.toThrow(
        'Firestore is not available'
      );
    });

    it('should throw error when deleting entry offline', async () => {
      await expect(firestoreService.deleteEntry('user123', '2025-10-27')).rejects.toThrow(
        'Firestore is not available'
      );
    });
  });

  describe('Subscription Management', () => {
    it('should return empty unsubscribe function when Firestore unavailable', () => {
      const mockCallback = vi.fn();
      const mockErrorCallback = vi.fn();

      const unsubscribe = firestoreService.subscribeToUserEntries(
        'user123',
        mockCallback,
        mockErrorCallback
      );

      expect(mockErrorCallback).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Firestore is not available',
        })
      );

      // Should return a function
      expect(typeof unsubscribe).toBe('function');

      // Should not throw when called
      expect(() => unsubscribe()).not.toThrow();
    });

    it('should cleanup listeners', () => {
      const mockUnsubscribe = vi.fn();
      (firestoreService as any).listeners.set('test_listener', mockUnsubscribe);

      firestoreService.cleanup();

      expect(mockUnsubscribe).toHaveBeenCalled();
      expect((firestoreService as any).listeners.size).toBe(0);
    });
  });

  describe('Utility Methods', () => {
    it('should return false for entryExists when offline', async () => {
      const exists = await firestoreService.entryExists('user123', '2025-10-27');
      expect(exists).toBe(false);
    });

    it('should handle batch save errors', async () => {
      const entries = [mockEntry];

      await expect(firestoreService.batchSaveEntries(entries)).rejects.toThrow(
        'Firestore is not available'
      );
    });
  });

  describe('Date Range Queries', () => {
    it('should handle month queries correctly', async () => {
      await expect(firestoreService.getEntriesForMonth('user123', 2025, 10)).rejects.toThrow(
        'Firestore is not available'
      );
    });

    it('should handle recent entries queries correctly', async () => {
      await expect(firestoreService.getRecentEntries('user123', 5)).rejects.toThrow(
        'Firestore is not available'
      );
    });
  });
});