import type { MoodEntry, StorageAdapter } from '../types';

class LocalStorageService implements StorageAdapter {
  private readonly keyPrefix = 'mood_tracker_';
  private readonly entriesKey = 'entries';
  private readonly backupKey = 'entries_backup';

  // Generate storage key for a specific entry
  private getEntryKey(userId: string, date: string): string {
    return `${this.keyPrefix}${userId}_${date}`;
  }

  // Generate storage key for all entries of a user
  private getUserEntriesKey(userId: string): string {
    return `${this.keyPrefix}${userId}_${this.entriesKey}`;
  }

  // Generate backup key
  private getBackupKey(): string {
    return `${this.keyPrefix}${this.backupKey}`;
  }

  // Check if localStorage is available
  private isLocalStorageAvailable(): boolean {
    try {
      const test = '__localStorage_test__';
      localStorage.setItem(test, test);
      localStorage.removeItem(test);
      return true;
    } catch (e) {
      return false;
    }
  }

  // Serialize entry for storage
  private serializeEntry(entry: MoodEntry): string {
    return JSON.stringify(entry);
  }

  // Deserialize entry from storage
  private deserializeEntry(data: string): MoodEntry {
    return JSON.parse(data);
  }

  // Get all entries for a user from localStorage
  private getAllUserEntries(userId: string): MoodEntry[] {
    if (!this.isLocalStorageAvailable()) {
      return [];
    }

    try {
      const entriesData = localStorage.getItem(this.getUserEntriesKey(userId));
      if (entriesData) {
        return JSON.parse(entriesData);
      }
      return [];
    } catch (error) {
      console.error('Error reading user entries from localStorage:', error);
      return [];
    }
  }

  // Save all entries for a user to localStorage
  private saveAllUserEntries(userId: string, entries: MoodEntry[]): void {
    if (!this.isLocalStorageAvailable()) {
      throw new Error('LocalStorage is not available');
    }

    try {
      localStorage.setItem(this.getUserEntriesKey(userId), JSON.stringify(entries));
      
      // Also save to backup
      this.saveToBackup(entries);
    } catch (error) {
      console.error('Error saving user entries to localStorage:', error);
      throw new Error('ไม่สามารถบันทึกข้อมูลได้ พื้นที่เก็บข้อมูลเต็ม');
    }
  }

  // Save to backup
  private saveToBackup(entries: MoodEntry[]): void {
    try {
      const backup = {
        timestamp: Date.now(),
        entries: entries,
      };
      localStorage.setItem(this.getBackupKey(), JSON.stringify(backup));
    } catch (error) {
      console.warn('Failed to save backup:', error);
    }
  }

  // Save mood entry
  async saveEntry(entry: MoodEntry): Promise<void> {
    if (!this.isLocalStorageAvailable()) {
      throw new Error('LocalStorage is not available');
    }

    try {
      // Get all user entries
      const entries = this.getAllUserEntries(entry.userId);
      
      // Find existing entry index
      const existingIndex = entries.findIndex(e => e.date === entry.date);
      
      if (existingIndex >= 0) {
        // Update existing entry
        entries[existingIndex] = { ...entry, synced: false };
      } else {
        // Add new entry
        entries.push({ ...entry, synced: false });
      }

      // Sort entries by date (newest first)
      entries.sort((a, b) => b.date.localeCompare(a.date));

      // Save all entries
      this.saveAllUserEntries(entry.userId, entries);

      // Also save individual entry for quick access
      localStorage.setItem(this.getEntryKey(entry.userId, entry.date), this.serializeEntry(entry));
    } catch (error) {
      console.error('Error saving entry to localStorage:', error);
      throw new Error('ไม่สามารถบันทึกข้อมูลได้ กรุณาลองใหม่อีกครั้ง');
    }
  }

  // Get single mood entry
  async getEntry(userId: string, date: string): Promise<MoodEntry | null> {
    if (!this.isLocalStorageAvailable()) {
      return null;
    }

    try {
      // Try to get from individual entry first
      const entryData = localStorage.getItem(this.getEntryKey(userId, date));
      if (entryData) {
        return this.deserializeEntry(entryData);
      }

      // Fallback to searching in all entries
      const entries = this.getAllUserEntries(userId);
      return entries.find(entry => entry.date === date) || null;
    } catch (error) {
      console.error('Error getting entry from localStorage:', error);
      return null;
    }
  }

  // Get multiple mood entries with optional date range
  async getEntries(
    userId: string,
    startDate?: string,
    endDate?: string
  ): Promise<MoodEntry[]> {
    if (!this.isLocalStorageAvailable()) {
      return [];
    }

    try {
      let entries = this.getAllUserEntries(userId);

      // Apply date range filters if provided
      if (startDate) {
        entries = entries.filter(entry => entry.date >= startDate);
      }
      if (endDate) {
        entries = entries.filter(entry => entry.date <= endDate);
      }

      // Sort by date (newest first)
      entries.sort((a, b) => b.date.localeCompare(a.date));

      return entries;
    } catch (error) {
      console.error('Error getting entries from localStorage:', error);
      return [];
    }
  }

  // Update mood entry
  async updateEntry(entry: MoodEntry): Promise<void> {
    // Update is the same as save for localStorage
    await this.saveEntry(entry);
  }

  // Delete mood entry
  async deleteEntry(userId: string, date: string): Promise<void> {
    if (!this.isLocalStorageAvailable()) {
      throw new Error('LocalStorage is not available');
    }

    try {
      // Remove individual entry
      localStorage.removeItem(this.getEntryKey(userId, date));

      // Remove from all entries
      const entries = this.getAllUserEntries(userId);
      const filteredEntries = entries.filter(entry => entry.date !== date);
      this.saveAllUserEntries(userId, filteredEntries);
    } catch (error) {
      console.error('Error deleting entry from localStorage:', error);
      throw new Error('ไม่สามารถลบข้อมูลได้ กรุณาลองใหม่อีกครั้ง');
    }
  }

  // Get entries for a specific month
  async getEntriesForMonth(userId: string, year: number, month: number): Promise<MoodEntry[]> {
    const startDate = `${year}-${month.toString().padStart(2, '0')}-01`;
    const endDate = `${year}-${month.toString().padStart(2, '0')}-31`;
    return this.getEntries(userId, startDate, endDate);
  }

  // Get recent entries with limit
  async getRecentEntries(userId: string, limitCount: number = 10): Promise<MoodEntry[]> {
    const entries = await this.getEntries(userId);
    return entries.slice(0, limitCount);
  }

  // Get unsynced entries (for sync with Firestore)
  async getUnsyncedEntries(userId: string): Promise<MoodEntry[]> {
    const entries = await this.getEntries(userId);
    return entries.filter(entry => !entry.synced);
  }

  // Mark entries as synced
  async markEntriesAsSynced(userId: string, entryDates: string[]): Promise<void> {
    const entries = this.getAllUserEntries(userId);
    let hasChanges = false;

    entries.forEach(entry => {
      if (entryDates.includes(entry.date)) {
        entry.synced = true;
        hasChanges = true;
      }
    });

    if (hasChanges) {
      this.saveAllUserEntries(userId, entries);
    }
  }

  // Clear all data for a user
  async clearUserData(userId: string): Promise<void> {
    if (!this.isLocalStorageAvailable()) {
      return;
    }

    try {
      // Remove user entries
      localStorage.removeItem(this.getUserEntriesKey(userId));

      // Remove individual entries
      const entries = this.getAllUserEntries(userId);
      entries.forEach(entry => {
        localStorage.removeItem(this.getEntryKey(userId, entry.date));
      });
    } catch (error) {
      console.error('Error clearing user data from localStorage:', error);
    }
  }

  // Get storage usage info
  getStorageInfo(): { used: number; available: number; percentage: number } {
    if (!this.isLocalStorageAvailable()) {
      return { used: 0, available: 0, percentage: 0 };
    }

    try {
      let used = 0;
      for (let key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
          used += localStorage[key].length + key.length;
        }
      }

      // Estimate available space (5MB is typical localStorage limit)
      const estimated = 5 * 1024 * 1024; // 5MB in bytes
      const available = Math.max(0, estimated - used);
      const percentage = (used / estimated) * 100;

      return {
        used,
        available,
        percentage: Math.min(100, percentage),
      };
    } catch (error) {
      return { used: 0, available: 0, percentage: 0 };
    }
  }

  // Export all data for backup
  async exportUserData(userId: string): Promise<string> {
    const entries = await this.getEntries(userId);
    const exportData = {
      userId,
      exportDate: new Date().toISOString(),
      entries,
    };
    return JSON.stringify(exportData, null, 2);
  }

  // Import data from backup
  async importUserData(userId: string, data: string): Promise<number> {
    try {
      const importData = JSON.parse(data);
      if (!importData.entries || !Array.isArray(importData.entries)) {
        throw new Error('Invalid data format');
      }

      const entries = importData.entries.map((entry: any) => ({
        ...entry,
        userId, // Ensure correct userId
        synced: false, // Mark as unsynced for re-sync
      }));

      this.saveAllUserEntries(userId, entries);
      return entries.length;
    } catch (error) {
      console.error('Error importing user data:', error);
      throw new Error('ไม่สามารถนำเข้าข้อมูลได้ รูปแบบข้อมูลไม่ถูกต้อง');
    }
  }
}

// Export singleton instance
export const localStorageService = new LocalStorageService();