import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { MoodEntry } from '../../types';

// Import after mocking
const { localStorageService } = await import('../localStorageService');

describe('LocalStorageService', () => {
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
    localStorage.clear();
  });

  describe('Entry Operations', () => {
    it('should save and retrieve entry', async () => {
      await localStorageService.saveEntry(mockEntry);
      const retrieved = await localStorageService.getEntry('test_user', '2025-10-27');

      expect(retrieved).toEqual(expect.objectContaining({
        userId: 'test_user',
        date: '2025-10-27',
        mood: 'green',
        moodName: 'ดี',
        synced: false,
      }));
    });

    it('should update existing entry', async () => {
      await localStorageService.saveEntry(mockEntry);
      
      const updatedEntry = { ...mockEntry, note: 'Updated note', mood: 'yellow' as const };
      await localStorageService.updateEntry(updatedEntry);
      
      const retrieved = await localStorageService.getEntry('test_user', '2025-10-27');
      expect(retrieved?.note).toBe('Updated note');
      expect(retrieved?.mood).toBe('yellow');
    });

    it('should delete entry', async () => {
      await localStorageService.saveEntry(mockEntry);
      await localStorageService.deleteEntry('test_user', '2025-10-27');
      
      const retrieved = await localStorageService.getEntry('test_user', '2025-10-27');
      expect(retrieved).toBeNull();
    });

    it('should return null for non-existent entry', async () => {
      const retrieved = await localStorageService.getEntry('test_user', '2025-10-27');
      expect(retrieved).toBeNull();
    });
  });

  describe('Multiple Entries', () => {
    const entries: MoodEntry[] = [
      { ...mockEntry, date: '2025-10-25', timestamp: Date.now() - 2000 },
      { ...mockEntry, date: '2025-10-26', timestamp: Date.now() - 1000 },
      { ...mockEntry, date: '2025-10-27', timestamp: Date.now() },
    ];

    beforeEach(async () => {
      for (const entry of entries) {
        await localStorageService.saveEntry(entry);
      }
    });

    it('should get all entries for user', async () => {
      const retrieved = await localStorageService.getEntries('test_user');
      expect(retrieved).toHaveLength(3);
      // Should be sorted by date (newest first)
      expect(retrieved[0].date).toBe('2025-10-27');
      expect(retrieved[2].date).toBe('2025-10-25');
    });

    it('should filter entries by date range', async () => {
      const retrieved = await localStorageService.getEntries('test_user', '2025-10-26', '2025-10-27');
      expect(retrieved).toHaveLength(2);
      expect(retrieved.every(e => e.date >= '2025-10-26' && e.date <= '2025-10-27')).toBe(true);
    });

    it('should get recent entries with limit', async () => {
      const retrieved = await localStorageService.getRecentEntries('test_user', 2);
      expect(retrieved).toHaveLength(2);
      expect(retrieved[0].date).toBe('2025-10-27');
      expect(retrieved[1].date).toBe('2025-10-26');
    });

    it('should get entries for specific month', async () => {
      const retrieved = await localStorageService.getEntriesForMonth('test_user', 2025, 10);
      expect(retrieved).toHaveLength(3);
    });
  });

  describe('Sync Management', () => {
    it('should get unsynced entries', async () => {
      const unsyncedEntry = { ...mockEntry, synced: false };
      const syncedEntry = { ...mockEntry, date: '2025-10-26', synced: true };
      
      await localStorageService.saveEntry(unsyncedEntry);
      await localStorageService.saveEntry(syncedEntry);
      
      const unsynced = await localStorageService.getUnsyncedEntries('test_user');
      expect(unsynced).toHaveLength(1);
      expect(unsynced[0].synced).toBe(false);
    });

    it('should mark entries as synced', async () => {
      await localStorageService.saveEntry(mockEntry);
      await localStorageService.markEntriesAsSynced('test_user', ['2025-10-27']);
      
      const retrieved = await localStorageService.getEntry('test_user', '2025-10-27');
      expect(retrieved?.synced).toBe(true);
    });
  });

  describe('Data Management', () => {
    it('should clear user data', async () => {
      await localStorageService.saveEntry(mockEntry);
      await localStorageService.clearUserData('test_user');
      
      const retrieved = await localStorageService.getEntries('test_user');
      expect(retrieved).toHaveLength(0);
    });

    it('should export user data', async () => {
      await localStorageService.saveEntry(mockEntry);
      const exported = await localStorageService.exportUserData('test_user');
      
      const data = JSON.parse(exported);
      expect(data.userId).toBe('test_user');
      expect(data.entries).toHaveLength(1);
      expect(data.exportDate).toBeDefined();
    });

    it('should import user data', async () => {
      const importData = {
        userId: 'test_user',
        exportDate: new Date().toISOString(),
        entries: [mockEntry],
      };
      
      const count = await localStorageService.importUserData('test_user', JSON.stringify(importData));
      expect(count).toBe(1);
      
      const retrieved = await localStorageService.getEntry('test_user', '2025-10-27');
      expect(retrieved).toBeDefined();
    });

    it('should handle invalid import data', async () => {
      await expect(
        localStorageService.importUserData('test_user', 'invalid json')
      ).rejects.toThrow('ไม่สามารถนำเข้าข้อมูลได้');
    });
  });

  describe('Storage Info', () => {
    it('should return storage info', () => {
      const info = localStorageService.getStorageInfo();
      expect(info).toHaveProperty('used');
      expect(info).toHaveProperty('available');
      expect(info).toHaveProperty('percentage');
      expect(typeof info.used).toBe('number');
      expect(typeof info.available).toBe('number');
      expect(typeof info.percentage).toBe('number');
    });
  });

  describe('Error Handling', () => {
    it('should handle localStorage unavailable', async () => {
      // Mock localStorage to throw error
      const originalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = vi.fn(() => {
        throw new Error('QuotaExceededError');
      });

      await expect(localStorageService.saveEntry(mockEntry)).rejects.toThrow(
        'ไม่สามารถบันทึกข้อมูลได้'
      );

      // Restore original method
      Storage.prototype.setItem = originalSetItem;
    });

    it('should handle corrupted data gracefully', async () => {
      // Set corrupted data
      localStorage.setItem('mood_tracker_test_user_entries', 'corrupted json');
      
      const entries = await localStorageService.getEntries('test_user');
      expect(entries).toHaveLength(0);
    });
  });
});