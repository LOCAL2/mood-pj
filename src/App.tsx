import React, { useState, useEffect } from 'react';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import MoodRecorder from './components/MoodRecorder';
import CalendarView from './components/CalendarView';
import StatsView from './components/StatsView';
import HistoryView from './components/HistoryView';
import { useAuth } from './contexts/AuthContext';
import { syncService } from './services/syncService';
import type { MoodEntry, TabType } from './types';

import './components/AuthenticationManager.css';
import './components/LoadingSpinner.css';
import './components/MoodRecorder.css';
import './components/CalendarView.css';
import './components/StatsView.css';
import './components/HistoryView.css';
import './App.css';

const MainApp: React.FC = () => {
  const { user, logout, isAnonymous } = useAuth();
  const [currentTab, setCurrentTab] = useState<TabType>('record');
  const [entries, setEntries] = useState<MoodEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<'syncing' | 'synced' | 'error' | null>(null);

  useEffect(() => {
    const loadEntries = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Timeout')), 3000)
        );
        
        const entriesPromise = syncService.getEntries(user.uid);
        
        try {
          const userEntries = await Promise.race([entriesPromise, timeoutPromise]) as any;
          setEntries(userEntries);
        } catch (timeoutError) {
          console.warn('Loading entries timed out, using empty array');
          setEntries([]);
        }
      } catch (error) {
        console.error('Error loading entries:', error);
        setEntries([]);
      } finally {
        setLoading(false);
      }
    };

    loadEntries();
  }, [user]);

  useEffect(() => {
    const unsubscribe = syncService.addSyncListener((status) => {
      setSyncStatus(status);
      if (status === 'synced' || status === 'error') {
        setTimeout(() => setSyncStatus(null), 3000);
      }
    });

    return unsubscribe;
  }, []);

  const handleEntrySubmit = (entry: MoodEntry) => {
    setEntries(prevEntries => {
      const existingIndex = prevEntries.findIndex(e => e.date === entry.date);
      if (existingIndex >= 0) {
        const newEntries = [...prevEntries];
        newEntries[existingIndex] = entry;
        return newEntries;
      } else {
        return [entry, ...prevEntries];
      }
    });
  };

  const handleDateSelect = (date: string) => {
    const entry = entries.find(e => e.date === date);
    if (entry) {
      setCurrentTab('record');
    }
  };

  const handleEntryEdit = (_entry: MoodEntry) => {
    setCurrentTab('record');
  };
  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };
  const getSyncStatusDisplay = () => {
    const status = syncService.getSyncStatus();
    
    if (!status.canSync && !status.isOnline) {
      return { text: 'ออฟไลน์', color: '#ed8936', icon: '📱' };
    }
    
    if (syncStatus === 'syncing') {
      return { text: 'กำลังซิงค์...', color: '#667eea', icon: '🔄' };
    }
    
    if (syncStatus === 'synced') {
      return { text: 'ซิงค์แล้ว', color: '#48bb78', icon: '✅' };
    }
    
    if (syncStatus === 'error') {
      return { text: 'ซิงค์ผิดพลาด', color: '#f56565', icon: '⚠️' };
    }
    
    if (status.queueLength > 0) {
      return { text: `รอซิงค์ ${status.queueLength} รายการ`, color: '#ed8936', icon: '⏳' };
    }
    
    return null;
  };

  const syncStatusDisplay = getSyncStatusDisplay();

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>กำลังโหลดข้อมูล...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <div className="app-title">
            <h1>Healthy Me</h1>
            <p>บันทึกอารมณ์รายวัน</p>
          </div>
          
          <div className="header-info">
            {syncStatusDisplay && (
              <div 
                className="sync-status"
                style={{ color: syncStatusDisplay.color }}
              >
                <span className="sync-icon">{syncStatusDisplay.icon}</span>
                <span className="sync-text">{syncStatusDisplay.text}</span>
              </div>
            )}
            
            <div className="user-info">
              <span className="user-greeting">
                สวัสดี {isAnonymous ? 'ผู้ใช้ชั่วคราว' : user?.email || 'ผู้ใช้'}
              </span>
              <button onClick={handleLogout} className="logout-button">
                ออกจากระบบ
              </button>
            </div>
          </div>
        </div>
      </header>

      <nav className="app-navigation">
        <div className="nav-tabs">
          <button
            className={`nav-tab ${currentTab === 'record' ? 'active' : ''}`}
            onClick={() => setCurrentTab('record')}
          >
            <span className="tab-icon">📝</span>
            <span className="tab-label">บันทึก</span>
          </button>
          
          <button
            className={`nav-tab ${currentTab === 'calendar' ? 'active' : ''}`}
            onClick={() => setCurrentTab('calendar')}
          >
            <span className="tab-icon">📅</span>
            <span className="tab-label">ปฏิทิน</span>
          </button>
          
          <button
            className={`nav-tab ${currentTab === 'stats' ? 'active' : ''}`}
            onClick={() => setCurrentTab('stats')}
          >
            <span className="tab-icon">📊</span>
            <span className="tab-label">สถิติ</span>
          </button>
          
          <button
            className={`nav-tab ${currentTab === 'history' ? 'active' : ''}`}
            onClick={() => setCurrentTab('history')}
          >
            <span className="tab-icon">📖</span>
            <span className="tab-label">ประวัติ</span>
          </button>
        </div>
      </nav>

      <main className="app-main">
        <div className="main-content">
          {currentTab === 'record' && (
            <MoodRecorder
              user={user}
              onEntrySubmit={handleEntrySubmit}
            />
          )}
          
          {currentTab === 'calendar' && (
            <CalendarView
              entries={entries}
              onDateSelect={handleDateSelect}
            />
          )}
          
          {currentTab === 'stats' && (
            <StatsView entries={entries} />
          )}
          
          {currentTab === 'history' && (
            <HistoryView
              entries={entries}
              onEntryEdit={handleEntryEdit}
            />
          )}
        </div>
      </main>

      <footer className="app-footer">
        <div className="footer-content">
          <p>&copy; 2025 Healthy Me - ดูแลสุขภาพจิตของคุณ</p>
          {isAnonymous && (
            <p className="anonymous-notice">
              คุณกำลังใช้งานแบบไม่ต้องสมัครสมาชิก ข้อมูลจะถูกเก็บในเครื่องของคุณ
            </p>
          )}
        </div>
      </footer>
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <ProtectedRoute>
        <MainApp />
      </ProtectedRoute>
    </AuthProvider>
  );
}

export default App;
