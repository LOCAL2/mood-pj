import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInAnonymously,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import type { User as FirebaseUser, AuthError as FirebaseAuthError } from 'firebase/auth';
import { auth, isFirebaseAvailable } from '../config/firebase';
import type { User, LoginCredentials, RegisterCredentials, AuthError } from '../types';

class AuthService {
  private authStateListeners: ((user: User | null) => void)[] = [];

  constructor() {
    if (isFirebaseAvailable() && auth) {
      onAuthStateChanged(auth, (firebaseUser) => {
        const user = this.mapFirebaseUser(firebaseUser);
        this.notifyAuthStateListeners(user);
      });
    }
  }
  private mapFirebaseUser(firebaseUser: FirebaseUser | null): User | null {
    if (!firebaseUser) return null;

    return {
      uid: firebaseUser.uid,
      email: firebaseUser.email || undefined,
      isAnonymous: firebaseUser.isAnonymous,
      displayName: firebaseUser.displayName || undefined,
    };
  }
  private mapAuthError(error: FirebaseAuthError): AuthError {
    return {
      code: error.code,
      message: this.getReadableErrorMessage(error.code),
    };
  }
  private getReadableErrorMessage(errorCode: string): string {
    switch (errorCode) {
      case 'auth/user-not-found':
        return 'ไม่พบบัญชีผู้ใช้นี้';
      case 'auth/wrong-password':
        return 'รหัสผ่านไม่ถูกต้อง';
      case 'auth/email-already-in-use':
        return 'อีเมลนี้ถูกใช้งานแล้ว';
      case 'auth/weak-password':
        return 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร';
      case 'auth/invalid-email':
        return 'รูปแบบอีเมลไม่ถูกต้อง';
      case 'auth/too-many-requests':
        return 'มีการพยายามเข้าสู่ระบบมากเกินไป กรุณาลองใหม่ภายหลัง';
      case 'auth/network-request-failed':
        return 'เกิดข้อผิดพลาดในการเชื่อมต่อเครือข่าย';
      default:
        return 'เกิดข้อผิดพลาดในการยืนยันตัวตน';
    }
  }
  private generateAnonymousUserId(): string {
    return `anon_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
  }
  private getLocalAnonymousUser(): User {
    let userId = localStorage.getItem('mood_tracker_anonymous_user');
    if (!userId) {
      userId = this.generateAnonymousUserId();
      localStorage.setItem('mood_tracker_anonymous_user', userId);
    }

    return {
      uid: userId,
      isAnonymous: true,
    };
  }
  async loginWithEmail(credentials: LoginCredentials): Promise<User> {
    if (!isFirebaseAvailable() || !auth) {
      throw new Error('Firebase ไม่พร้อมใช้งาน กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต');
    }

    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        credentials.email,
        credentials.password
      );
      const user = this.mapFirebaseUser(userCredential.user);
      if (!user) throw new Error('ไม่สามารถสร้างข้อมูลผู้ใช้ได้');
      return user;
    } catch (error) {
      throw this.mapAuthError(error as FirebaseAuthError);
    }
  }
  async registerWithEmail(credentials: RegisterCredentials): Promise<User> {
    if (!isFirebaseAvailable() || !auth) {
      throw new Error('Firebase ไม่พร้อมใช้งาน กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต');
    }

    if (credentials.password !== credentials.confirmPassword) {
      throw {
        code: 'auth/passwords-dont-match',
        message: 'รหัสผ่านไม่ตรงกัน',
      } as AuthError;
    }

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        credentials.email,
        credentials.password
      );
      const user = this.mapFirebaseUser(userCredential.user);
      if (!user) throw new Error('ไม่สามารถสร้างข้อมูลผู้ใช้ได้');
      return user;
    } catch (error) {
      throw this.mapAuthError(error as FirebaseAuthError);
    }
  }
  async loginAnonymously(): Promise<User> {
    if (isFirebaseAvailable() && auth) {
      try {
        const userCredential = await signInAnonymously(auth);
        const user = this.mapFirebaseUser(userCredential.user);
        if (!user) throw new Error('ไม่สามารถสร้างข้อมูลผู้ใช้ได้');
        return user;
      } catch (error) {
        console.warn('Firebase anonymous login failed, using localStorage mode');
      }
    }

    const user = this.getLocalAnonymousUser();
    setTimeout(() => this.notifyAuthStateListeners(user), 0);
    return user;
  }
  async logout(): Promise<void> {
    if (isFirebaseAvailable() && auth && auth.currentUser) {
      try {
        await signOut(auth);
      } catch (error) {
        console.error('Firebase logout error:', error);
      }
    }

    localStorage.removeItem('mood_tracker_anonymous_user');
    this.notifyAuthStateListeners(null);
  }
  getCurrentUser(): User | null {
    if (isFirebaseAvailable() && auth && auth.currentUser) {
      return this.mapFirebaseUser(auth.currentUser);
    }

    const anonymousUserId = localStorage.getItem('mood_tracker_anonymous_user');
    if (anonymousUserId) {
      return {
        uid: anonymousUserId,
        isAnonymous: true,
      };
    }

    return null;
  }
  onAuthStateChanged(callback: (user: User | null) => void): () => void {
    this.authStateListeners.push(callback);

    setTimeout(() => {
      const currentUser = this.getCurrentUser();
      callback(currentUser);
    }, 0);

    return () => {
      const index = this.authStateListeners.indexOf(callback);
      if (index > -1) {
        this.authStateListeners.splice(index, 1);
      }
    };
  }

  private notifyAuthStateListeners(user: User | null): void {
    this.authStateListeners.forEach(callback => callback(user));
  }
  isAuthenticated(): boolean {
    return this.getCurrentUser() !== null;
  }
  isAnonymous(): boolean {
    const user = this.getCurrentUser();
    return user?.isAnonymous || false;
  }
}

export const authService = new AuthService();