import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { MoodEntry } from '../../types';

// Mock dependencies
vi.mock('../firestoreService', () => ({
  firestoreService: {
    saveEntry: vi.fn(),
    getEntry: vi.fn(),
    getEntries: vi.fn(),
    updateEntry: vi.fn(),
    deleteEntry: vi.fn(),
  },
}));

vi.mock('../localStorageService', () => ({
  localStorageService: {
    saveEntry: vi.fn(),
    getEntry: vi.fn(),
    getEntries: vi.fn(),
    updateEntry: vi.fn(),
    deleteEntry: vi.fn(),
    getUnsyncedEntries: vi.fn(),
    markEntriesAsSynced: vi.fn(),
  },
}));

vi.mock('../../config/firebase', () => ({
  isFirebaseAvailable: vi.fn(() => true),
}));

// Import after mocking
const { syncService } = await import('../syncService');
const { firestoreService } = await import('../firestoreService');
const { localStorageService } = await import('../localStorageService');
const { isFirebaseAvailable } = await import('../../config/firebase');

describe('SyncService', () => {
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
    synced: false,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    syncService.clearSyncQueue();
    
    // Mock navigator.onLine
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      value: true,
    });
  });

  afterEach(() => {
    syncService.clearSyncQueue();
  });

  describe('Save Entry', () => {
    it('should save to localStorage and Firestore when online', async () => {
      vi.mocked(isFirebaseAvailable).mockReturnValue(true);
      vi.mocked(firestoreService.saveEntry).mockResolvedValue();
      vi.mocked(localStorageService.saveEntry).mockResolvedValue();
      vi.mocked(localStorageService.markEntriesAsSynced).mockResolvedValue();

      await syncService.saveEntry(mockEntry);

      expect(localStorageService.saveEntry).toHaveBeenCalledWith(mockEntry);
      expect(firestoreService.saveEntry).toHaveBeenCalledWith(mockEntry);
      expect(localStorageService.markEntriesAsSynced).toHaveBeenCalledWith('test_user', ['2025-10-27']);
    });

    it('should save to localStorage only when offline', async () => {
      Object.defineProperty(navigator, 'onLine', { value: false });
      vi.mocked(localStorageService.saveEntry).mockResolvedValue();

      await syncService.saveEntry(mockEntry);

      expect(localStorageService.saveEntry).toHaveBeenCalledWith(mockEntry);
      expect(firestoreService.saveEntry).not.toHaveBeenCalled();
    });

    it('should add to sync queue when Firestore fails', async () => {
      vi.mocked(isFirebaseAvailable).mockReturnValue(true);
      vi.mocked(localStorageService.saveEntry).mockResolvedValue();
      vi.mocked(firestoreService.saveEntry).mockRejectedValue(new Error('Network error'));

      await syncService.saveEntry(mockEntry);

      expect(localStorageService.saveEntry).toHaveBeenCalledWith(mockEntry);
      expect(firestoreService.saveEntry).toHaveBeenCalledWith(mockEntry);
      
      const status = syncService.getSyncStatus();
      expect(status.queueLength).toBe(1);
    });
  });

  describe('Get Entry', () => {
    it('should get from Firestore first when online', async () => {
      vi.mocked(isFirebaseAvailable).mockReturnValue(true);
      vi.mocked(firestoreService.getEntry).mockResolvedValue(mockEntry);
      vi.mocked(localStorageService.saveEntry).mockResolvedValue();

      const result = await syncService.getEntry('test_user', '2025-10-27');

      expect(firestoreService.getEntry).toHaveBeenCalledWith('test_user', '2025-10-27');
      expect(localStorageService.saveEntry).toHaveBeenCalledWith(mockEntry);
      expect(result).toEqual(mockEntry);
    });

    it('should fallback to localStorage when Firestore fails', async () => {
      vi.mocked(isFirebaseAvailable).mockReturnValue(true);
      vi.mocked(firestoreService.getEntry).mockRejectedValue(new Error('Network error'));
      vi.mocked(localStorageService.getEntry).mockResolvedValue(mockEntry);

      const result = await syncService.getEntry('test_user', '2025-10-27');

      expect(firestoreService.getEntry).toHaveBeenCalledWith('test_user', '2025-10-27');
      expect(localStorageService.getEntry).toHaveBeenCalledWith('test_user', '2025-10-27');
      expect(result).toEqual(mockEntry);
    });

    it('should use localStorage when offline', async () => {
      Object.defineProperty(navigator, 'onLine', { value: false });
      vi.mocked(localStorageService.getEntry).mockResolvedValue(mockEntry);

      const result = await syncService.getEntry('test_user', '2025-10-27');

      expect(firestoreService.getEntry).not.toHaveBeenCalled();
      expect(localStorageService.getEntry).toHaveBeenCalledWith('test_user', '2025-10-27');
      expect(result).toEqual(mockEntry);
    });
  });

  describe('Update Entry', () => {
    it('should update in localStorage and Firestore when online', async () => {
      vi.mocked(isFirebaseAvailable).mockReturnValue(true);
      vi.mocked(localStorageService.updateEntry).mockResolvedValue();
      vi.mocked(firestoreService.updateEntry).mockResolvedValue();
      vi.mocked(localStorageService.markEntriesAsSynced).mockResolvedValue();

      await syncService.updateEntry(mockEntry);

      expect(localStorageService.updateEntry).toHaveBeenCalledWith(mockEntry);
      expect(firestoreService.updateEntry).toHaveBeenCalledWith(mockEntry);
      expect(localStorageService.markEntriesAsSynced).toHaveBeenCalledWith('test_user', ['2025-10-27']);
    });

    it('should add to sync queue when Firestore update fails', async () => {
      vi.mocked(isFirebaseAvailable).mockReturnValue(true);
      vi.mocked(localStorageService.updateEntry).mockResolvedValue();
      vi.mocked(firestoreService.updateEntry).mockRejectedValue(new Error('Network error'));

      await syncService.updateEntry(mockEntry);

      expect(localStorageService.updateEntry).toHaveBeenCalledWith(mockEntry);
      expect(firestoreService.updateEntry).toHaveBeenCalledWith(mockEntry);
      
      const status = syncService.getSyncStatus();
      expect(status.queueLength).toBe(1);
    });
  });

  describe('Delete Entry', () => {
    it('should delete from localStorage and Firestore when online', async () => {
      vi.mocked(isFirebaseAvailable).mockReturnValue(true);
      vi.mocked(localStorageService.getEntry).mockResolvedValue(mockEntry);
      vi.mocked(localStorageService.deleteEntry).mockResolvedValue();
      vi.mocked(firestoreService.deleteEntry).mockResolvedValue();

      await syncService.deleteEntry('test_user', '2025-10-27');

      expect(localStorageService.getEntry).toHaveBeenCalledWith('test_user', '2025-10-27');
      expect(localStorageService.deleteEntry).toHaveBeenCalledWith('test_user', '2025-10-27');
      expect(firestoreService.deleteEntry).toHaveBeenCalledWith('test_user', '2025-10-27');
    });

    it('should add to sync queue when Firestore delete fails', async () => {
      vi.mocked(isFirebaseAvailable).mockReturnValue(true);
      vi.mocked(localStorageService.getEntry).mockResolvedValue(mockEntry);
      vi.mocked(localStorageService.deleteEntry).mockResolvedValue();
      vi.mocked(firestoreService.deleteEntry).mockRejectedValue(new Error('Network error'));

      await syncService.deleteEntry('test_user', '2025-10-27');

      expect(localStorageService.deleteEntry).toHaveBeenCalledWith('test_user', '2025-10-27');
      expect(firestoreService.deleteEntry).toHaveBeenCalledWith('test_user', '2025-10-27');
      
      const status = syncService.getSyncStatus();
      expect(status.queueLength).toBe(1);
    });
  });

  describe('Sync Status', () => {
    it('should return correct sync status', () => {
      const status = syncService.getSyncStatus();

      expect(status).toHaveProperty('isOnline');
      expect(status).toHaveProperty('canSync');
      expect(status).toHaveProperty('queueLength');
      expect(status).toHaveProperty('isSync');
      expect(typeof status.isOnline).toBe('boolean');
      expect(typeof status.canSync).toBe('boolean');
      expect(typeof status.queueLength).toBe('number');
      expect(typeof status.isSync).toBe('boolean');
    });

    it('should show offline status when navigator is offline', () => {
      Object.defineProperty(navigator, 'onLine', { value: false });
      
      const status = syncService.getSyncStatus();
      expect(status.isOnline).toBe(false);
      expect(status.canSync).toBe(false);
    });
  });

  describe('Force Sync', () => {
    it('should sync all unsynced entries', async () => {
      const unsyncedEntries = [mockEntry];
      vi.mocked(isFirebaseAvailable).mockReturnValue(true);
      vi.mocked(localStorageService.getUnsyncedEntries).mockResolvedValue(unsyncedEntries);

      await syncService.forceSyncAll('test_user');

      expect(localStorageService.getUnsyncedEntries).toHaveBeenCalledWith('test_user');
      
      const status = syncService.getSyncStatus();
      expect(status.queueLength).toBe(1);
    });

    it('should throw error when offline', async () => {
      Object.defineProperty(navigator, 'onLine', { value: false });

      await expect(syncService.forceSyncAll('test_user')).rejects.toThrow(
        'Cannot sync while offline'
      );
    });
  });

  describe('Sync Listeners', () => {
    it('should add and remove sync listeners', () => {
      const mockCallback = vi.fn();
      const unsubscribe = syncService.addSyncListener(mockCallback);

      expect(typeof unsubscribe).toBe('function');
      
      // Test unsubscribe
      unsubscribe();
      // Should not throw
    });
  });

  describe('Get Entries', () => {
    it('should get from Firestore and update localStorage when online', async () => {
      const entries = [mockEntry];
      vi.mocked(isFirebaseAvailable).mockReturnValue(true);
      vi.mocked(firestoreService.getEntries).mockResolvedValue(entries);
      vi.mocked(localStorageService.saveEntry).mockResolvedValue();

      const result = await syncService.getEntries('test_user');

      expect(firestoreService.getEntries).toHaveBeenCalledWith('test_user', undefined, undefined);
      expect(localStorageService.saveEntry).toHaveBeenCalledWith(mockEntry);
      expect(result).toEqual(entries);
    });

    it('should fallback to localStorage when Firestore fails', async () => {
      const entries = [mockEntry];
      vi.mocked(isFirebaseAvailable).mockReturnValue(true);
      vi.mocked(firestoreService.getEntries).mockRejectedValue(new Error('Network error'));
      vi.mocked(localStorageService.getEntries).mockResolvedValue(entries);

      const result = await syncService.getEntries('test_user');

      expect(firestoreService.getEntries).toHaveBeenCalledWith('test_user', undefined, undefined);
      expect(localStorageService.getEntries).toHaveBeenCalledWith('test_user', undefined, undefined);
      expect(result).toEqual(entries);
    });
  });
});