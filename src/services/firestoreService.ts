import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  onSnapshot,
  Timestamp,
} from 'firebase/firestore';
import type { DocumentData, QuerySnapshot } from 'firebase/firestore';
import { db, isFirebaseAvailable } from '../config/firebase';
import type { MoodEntry, StorageAdapter } from '../types';

class FirestoreService implements StorageAdapter {
  private readonly collectionName = 'mood_entries';
  private listeners: Map<string, () => void> = new Map();

  // Generate document ID from userId and date
  private getDocumentId(userId: string, date: string): string {
    return `${userId}_${date}`;
  }

  // Convert Firestore document to MoodEntry
  private mapDocumentToEntry(doc: DocumentData, docId: string): MoodEntry {
    const data = doc.data();
    return {
      id: docId,
      userId: data.userId,
      date: data.date,
      mood: data.mood,
      moodName: data.moodName,
      smoking: data.smoking || false,
      drinking: data.drinking || false,
      note: data.note || '',
      image: data.image,
      timestamp: data.timestamp?.toMillis?.() || data.timestamp || Date.now(),
      synced: true,
    };
  }

  // Convert MoodEntry to Firestore document data
  private mapEntryToDocument(entry: MoodEntry): DocumentData {
    return {
      userId: entry.userId,
      date: entry.date,
      mood: entry.mood,
      moodName: entry.moodName,
      smoking: entry.smoking,
      drinking: entry.drinking,
      note: entry.note,
      image: entry.image,
      timestamp: Timestamp.fromMillis(entry.timestamp),
      synced: true,
    };
  }

  // Check if Firestore is available
  private checkAvailability(): void {
    if (!isFirebaseAvailable() || !db) {
      throw new Error('Firestore is not available');
    }
  }

  // Save mood entry
  async saveEntry(entry: MoodEntry): Promise<void> {
    this.checkAvailability();

    const docId = this.getDocumentId(entry.userId, entry.date);
    const docRef = doc(db, this.collectionName, docId);
    const documentData = this.mapEntryToDocument(entry);

    try {
      await setDoc(docRef, documentData);
    } catch (error) {
      console.error('Error saving entry to Firestore:', error);
      throw new Error('ไม่สามารถบันทึกข้อมูลได้ กรุณาลองใหม่อีกครั้ง');
    }
  }

  // Get single mood entry
  async getEntry(userId: string, date: string): Promise<MoodEntry | null> {
    this.checkAvailability();

    const docId = this.getDocumentId(userId, date);
    const docRef = doc(db, this.collectionName, docId);

    try {
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return this.mapDocumentToEntry(docSnap, docId);
      }
      return null;
    } catch (error) {
      console.error('Error getting entry from Firestore:', error);
      throw new Error('ไม่สามารถโหลดข้อมูลได้ กรุณาลองใหม่อีกครั้ง');
    }
  }

  // Get multiple mood entries with optional date range
  async getEntries(
    userId: string,
    startDate?: string,
    endDate?: string
  ): Promise<MoodEntry[]> {
    this.checkAvailability();

    const collectionRef = collection(db, this.collectionName);
    let q = query(
      collectionRef,
      where('userId', '==', userId),
      orderBy('date', 'desc')
    );

    // Add date range filters if provided
    if (startDate) {
      q = query(q, where('date', '>=', startDate));
    }
    if (endDate) {
      q = query(q, where('date', '<=', endDate));
    }

    try {
      const querySnapshot = await getDocs(q);
      const entries: MoodEntry[] = [];

      querySnapshot.forEach((doc) => {
        entries.push(this.mapDocumentToEntry(doc, doc.id));
      });

      return entries;
    } catch (error) {
      console.error('Error getting entries from Firestore:', error);
      throw new Error('ไม่สามารถโหลดข้อมูลได้ กรุณาลองใหม่อีกครั้ง');
    }
  }

  // Update mood entry
  async updateEntry(entry: MoodEntry): Promise<void> {
    this.checkAvailability();

    const docId = this.getDocumentId(entry.userId, entry.date);
    const docRef = doc(db, this.collectionName, docId);
    const documentData = this.mapEntryToDocument(entry);

    try {
      await updateDoc(docRef, documentData);
    } catch (error) {
      console.error('Error updating entry in Firestore:', error);
      throw new Error('ไม่สามารถอัปเดตข้อมูลได้ กรุณาลองใหม่อีกครั้ง');
    }
  }

  // Delete mood entry
  async deleteEntry(userId: string, date: string): Promise<void> {
    this.checkAvailability();

    const docId = this.getDocumentId(userId, date);
    const docRef = doc(db, this.collectionName, docId);

    try {
      await deleteDoc(docRef);
    } catch (error) {
      console.error('Error deleting entry from Firestore:', error);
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
    this.checkAvailability();

    const collectionRef = collection(db, this.collectionName);
    const q = query(
      collectionRef,
      where('userId', '==', userId),
      orderBy('date', 'desc'),
      limit(limitCount)
    );

    try {
      const querySnapshot = await getDocs(q);
      const entries: MoodEntry[] = [];

      querySnapshot.forEach((doc) => {
        entries.push(this.mapDocumentToEntry(doc, doc.id));
      });

      return entries;
    } catch (error) {
      console.error('Error getting recent entries from Firestore:', error);
      throw new Error('ไม่สามารถโหลดข้อมูลล่าสุดได้ กรุณาลองใหม่อีกครั้ง');
    }
  }

  // Real-time listener for user entries
  subscribeToUserEntries(
    userId: string,
    callback: (entries: MoodEntry[]) => void,
    onError?: (error: Error) => void
  ): () => void {
    if (!isFirebaseAvailable() || !db) {
      if (onError) {
        onError(new Error('Firestore is not available'));
      }
      return () => {};
    }

    const collectionRef = collection(db, this.collectionName);
    const q = query(
      collectionRef,
      where('userId', '==', userId),
      orderBy('date', 'desc')
    );

    const unsubscribe = onSnapshot(
      q,
      (querySnapshot: QuerySnapshot) => {
        const entries: MoodEntry[] = [];
        querySnapshot.forEach((doc) => {
          entries.push(this.mapDocumentToEntry(doc, doc.id));
        });
        callback(entries);
      },
      (error) => {
        console.error('Error in Firestore subscription:', error);
        if (onError) {
          onError(new Error('เกิดข้อผิดพลาดในการซิงค์ข้อมูล'));
        }
      }
    );

    // Store the unsubscribe function
    const listenerId = `${userId}_${Date.now()}`;
    this.listeners.set(listenerId, unsubscribe);

    // Return unsubscribe function
    return () => {
      unsubscribe();
      this.listeners.delete(listenerId);
    };
  }

  // Cleanup all listeners
  cleanup(): void {
    this.listeners.forEach((unsubscribe) => {
      unsubscribe();
    });
    this.listeners.clear();
  }

  // Batch operations for sync
  async batchSaveEntries(entries: MoodEntry[]): Promise<void> {
    this.checkAvailability();

    // For simplicity, we'll use individual saves
    // In production, you might want to use Firestore batch operations
    const promises = entries.map(entry => this.saveEntry(entry));
    
    try {
      await Promise.all(promises);
    } catch (error) {
      console.error('Error in batch save:', error);
      throw new Error('ไม่สามารถซิงค์ข้อมูลทั้งหมดได้ กรุณาลองใหม่อีกครั้ง');
    }
  }

  // Check if entry exists
  async entryExists(userId: string, date: string): Promise<boolean> {
    try {
      const entry = await this.getEntry(userId, date);
      return entry !== null;
    } catch (error) {
      return false;
    }
  }
}

// Export singleton instance
export const firestoreService = new FirestoreService();