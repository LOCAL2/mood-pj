import type { MoodEntry, SyncQueueItem } from '../types';
import { firestoreService } from './firestoreService';
import { localStorageService } from './localStorageService';
import { isFirebaseAvailable } from '../config/firebase';

class SyncService {
  private syncQueue: SyncQueueItem[] = [];
  private isOnline: boolean = navigator.onLine;
  private syncInProgress: boolean = false;
  private syncListeners: ((status: 'syncing' | 'synced' | 'error') => void)[] = [];
  private retryTimeouts: Map<string, number> = new Map();

  constructor() {
    window.addEventListener('online', this.handleOnline.bind(this));
    window.addEventListener('offline', this.handleOffline.bind(this));
    this.loadSyncQueue();
    this.startPeriodicSync();
  }
  private handleOnline(): void {
    this.isOnline = true;
    console.log('Connection restored, starting sync...');
    this.syncPendingOperations();
  }
  private handleOffline(): void {
    this.isOnline = false;
    console.log('Connection lost, switching to offline mode');
  }
  private canSync(): boolean {
    return this.isOnline && isFirebaseAvailable();
  }
  private loadSyncQueue(): void {
    try {
      const queueData = localStorage.getItem('mood_tracker_sync_queue');
      if (queueData) {
        this.syncQueue = JSON.parse(queueData);
      }
    } catch (error) {
      console.error('Error loading sync queue:', error);
      this.syncQueue = [];
    }
  }
  private saveSyncQueue(): void {
    try {
      localStorage.setItem('mood_tracker_sync_queue', JSON.stringify(this.syncQueue));
    } catch (error) {
      console.error('Error saving sync queue:', error);
    }
  }
  private addToSyncQueue(operation: 'create' | 'update' | 'delete', entry: MoodEntry): void {
    const queueItem: SyncQueueItem = {
      id: `${entry.userId}_${entry.date}_${Date.now()}`,
      operation,
      entry,
      timestamp: Date.now(),
      retryCount: 0,
    };

    this.syncQueue = this.syncQueue.filter(
      item => !(item.entry.userId === entry.userId && item.entry.date === entry.date)
    );

    this.syncQueue.push(queueItem);
    this.saveSyncQueue();

    if (this.canSync()) {
      this.syncPendingOperations();
    }
  }
  private removeFromSyncQueue(itemId: string): void {
    this.syncQueue = this.syncQueue.filter(item => item.id !== itemId);
    this.saveSyncQueue();
  }
  private startPeriodicSync(): void {
    setInterval(() => {
      if (this.canSync() && this.syncQueue.length > 0 && !this.syncInProgress) {
        this.syncPendingOperations();
      }
    }, 30000); // Check every 30 seconds
  }
  private notifySyncListeners(status: 'syncing' | 'synced' | 'error'): void {
    this.syncListeners.forEach(listener => listener(status));
  }
  private async syncPendingOperations(): Promise<void> {
    if (this.syncInProgress || !this.canSync() || this.syncQueue.length === 0) {
      return;
    }

    this.syncInProgress = true;
    this.notifySyncListeners('syncing');

    try {
      const itemsToSync = [...this.syncQueue];
      let successCount = 0;
      let errorCount = 0;

      for (const item of itemsToSync) {
        try {
          await this.syncSingleItem(item);
          this.removeFromSyncQueue(item.id);
          successCount++;
        } catch (error) {
          console.error(`Sync failed for item ${item.id}:`, error);
          await this.handleSyncError(item, error as Error);
          errorCount++;
        }
      }

      if (errorCount === 0) {
        this.notifySyncListeners('synced');
      } else {
        this.notifySyncListeners('error');
      }

      console.log(`Sync completed: ${successCount} success, ${errorCount} errors`);
    } catch (error) {
      console.error('Sync operation failed:', error);
      this.notifySyncListeners('error');
    } finally {
      this.syncInProgress = false;
    }
  }
  private async syncSingleItem(item: SyncQueueItem): Promise<void> {
    switch (item.operation) {
      case 'create':
      case 'update':
        await firestoreService.saveEntry(item.entry);
        await localStorageService.markEntriesAsSynced(item.entry.userId, [item.entry.date]);
        break;
      case 'delete':
        await firestoreService.deleteEntry(item.entry.userId, item.entry.date);
        break;
      default:
        throw new Error(`Unknown sync operation: ${item.operation}`);
    }
  }

  // Handle sync error
  private async handleSyncError(item: SyncQueueItem, _error: Error): Promise<void> {
    item.retryCount++;

    // Max retry attempts
    const maxRetries = 3;
    if (item.retryCount >= maxRetries) {
      console.error(`Max retries reached for item ${item.id}, removing from queue`);
      this.removeFromSyncQueue(item.id);
      return;
    }

    // Calculate retry delay (exponential backoff)
    const retryDelay = Math.min(1000 * Math.pow(2, item.retryCount), 30000);
    
    // Clear existing timeout
    const existingTimeout = this.retryTimeouts.get(item.id);
    if (existingTimeout) {
      window.clearTimeout(existingTimeout);
    }

    // Schedule retry
    const timeout = window.setTimeout(() => {
      this.retryTimeouts.delete(item.id);
      if (this.canSync()) {
        this.syncSingleItem(item).then(() => {
          this.removeFromSyncQueue(item.id);
        }).catch((retryError) => {
          console.error(`Retry failed for item ${item.id}:`, retryError);
          this.handleSyncError(item, retryError);
        });
      }
    }, retryDelay);

    this.retryTimeouts.set(item.id, timeout);
    this.saveSyncQueue();
  }

  // Save entry with sync
  async saveEntry(entry: MoodEntry): Promise<void> {
    // Always save to localStorage first
    await localStorageService.saveEntry(entry);

    if (this.canSync()) {
      try {
        // Try to save to Firestore immediately
        await firestoreService.saveEntry(entry);
        // Mark as synced in localStorage
        await localStorageService.markEntriesAsSynced(entry.userId, [entry.date]);
      } catch (error) {
        console.warn('Immediate sync failed, adding to queue:', error);
        this.addToSyncQueue('create', entry);
      }
    } else {
      // Add to sync queue for later
      this.addToSyncQueue('create', entry);
    }
  }

  // Update entry with sync
  async updateEntry(entry: MoodEntry): Promise<void> {
    // Always update in localStorage first
    await localStorageService.updateEntry(entry);

    if (this.canSync()) {
      try {
        // Try to update in Firestore immediately
        await firestoreService.updateEntry(entry);
        // Mark as synced in localStorage
        await localStorageService.markEntriesAsSynced(entry.userId, [entry.date]);
      } catch (error) {
        console.warn('Immediate sync failed, adding to queue:', error);
        this.addToSyncQueue('update', entry);
      }
    } else {
      // Add to sync queue for later
      this.addToSyncQueue('update', entry);
    }
  }

  // Delete entry with sync
  async deleteEntry(userId: string, date: string): Promise<void> {
    // Get entry before deleting for sync queue
    const entry = await localStorageService.getEntry(userId, date);
    
    // Always delete from localStorage first
    await localStorageService.deleteEntry(userId, date);

    if (entry) {
      if (this.canSync()) {
        try {
          // Try to delete from Firestore immediately
          await firestoreService.deleteEntry(userId, date);
        } catch (error) {
          console.warn('Immediate sync failed, adding to queue:', error);
          this.addToSyncQueue('delete', entry);
        }
      } else {
        // Add to sync queue for later
        this.addToSyncQueue('delete', entry);
      }
    }
  }

  // Get entry (try Firestore first, fallback to localStorage)
  async getEntry(userId: string, date: string): Promise<MoodEntry | null> {
    if (this.canSync()) {
      try {
        const firestoreEntry = await firestoreService.getEntry(userId, date);
        if (firestoreEntry) {
          // Update localStorage with latest data
          await localStorageService.saveEntry(firestoreEntry);
          return firestoreEntry;
        }
      } catch (error) {
        console.warn('Firestore get failed, using localStorage:', error);
      }
    }

    // Fallback to localStorage
    return localStorageService.getEntry(userId, date);
  }

  // Get entries (try Firestore first, fallback to localStorage)
  async getEntries(
    userId: string,
    startDate?: string,
    endDate?: string
  ): Promise<MoodEntry[]> {
    if (this.canSync()) {
      try {
        const firestoreEntries = await firestoreService.getEntries(userId, startDate, endDate);
        if (firestoreEntries.length > 0) {
          // Update localStorage with latest data
          for (const entry of firestoreEntries) {
            await localStorageService.saveEntry(entry);
          }
          return firestoreEntries;
        }
      } catch (error) {
        console.warn('Firestore get failed, using localStorage:', error);
      }
    }

    // Fallback to localStorage
    return localStorageService.getEntries(userId, startDate, endDate);
  }

  // Force sync all unsynced entries
  async forceSyncAll(userId: string): Promise<void> {
    if (!this.canSync()) {
      throw new Error('Cannot sync while offline');
    }

    const unsyncedEntries = await localStorageService.getUnsyncedEntries(userId);
    
    for (const entry of unsyncedEntries) {
      this.addToSyncQueue('create', entry);
    }

    await this.syncPendingOperations();
  }

  // Get sync status
  getSyncStatus(): {
    isOnline: boolean;
    canSync: boolean;
    queueLength: number;
    isSync: boolean;
  } {
    return {
      isOnline: this.isOnline,
      canSync: this.canSync(),
      queueLength: this.syncQueue.length,
      isSync: this.syncInProgress,
    };
  }

  // Add sync listener
  addSyncListener(callback: (status: 'syncing' | 'synced' | 'error') => void): () => void {
    this.syncListeners.push(callback);
    
    // Return unsubscribe function
    return () => {
      const index = this.syncListeners.indexOf(callback);
      if (index > -1) {
        this.syncListeners.splice(index, 1);
      }
    };
  }

  // Clear sync queue (for testing or reset)
  clearSyncQueue(): void {
    this.syncQueue = [];
    this.saveSyncQueue();
    
    // Clear retry timeouts
    this.retryTimeouts.forEach(timeout => window.clearTimeout(timeout));
    this.retryTimeouts.clear();
  }

  // Get conflict resolution for entries with same date
  async resolveConflicts(userId: string): Promise<void> {
    if (!this.canSync()) {
      return;
    }

    try {
      const localEntries = await localStorageService.getEntries(userId);
      const firestoreEntries = await firestoreService.getEntries(userId);

      const conflicts: { local: MoodEntry; firestore: MoodEntry }[] = [];

      // Find conflicts (same date, different timestamp)
      localEntries.forEach(localEntry => {
        const firestoreEntry = firestoreEntries.find(fe => fe.date === localEntry.date);
        if (firestoreEntry && firestoreEntry.timestamp !== localEntry.timestamp) {
          conflicts.push({ local: localEntry, firestore: firestoreEntry });
        }
      });

      // Resolve conflicts (use latest timestamp)
      for (const conflict of conflicts) {
        const winner = conflict.local.timestamp > conflict.firestore.timestamp 
          ? conflict.local 
          : conflict.firestore;
        
        // Save winner to both storages
        await localStorageService.saveEntry(winner);
        await firestoreService.saveEntry(winner);
      }

      console.log(`Resolved ${conflicts.length} conflicts`);
    } catch (error) {
      console.error('Error resolving conflicts:', error);
    }
  }
}

// Export singleton instance
export const syncService = new SyncService();