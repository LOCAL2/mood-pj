import React, { useState, useEffect } from 'react';
import type { MoodRecorderProps, MoodEntry, MoodColor, MoodOption } from '../types';
import { syncService } from '../services/syncService';

const MOOD_OPTIONS: MoodOption[] = [
  { color: 'green', name: 'good', displayName: 'ดี' },
  { color: 'yellow', name: 'neutral', displayName: 'ปกติ' },
  { color: 'red', name: 'bad', displayName: 'แย่' },
];

const MoodRecorder: React.FC<MoodRecorderProps> = ({ user, onEntrySubmit }) => {
  const [selectedMood, setSelectedMood] = useState<MoodColor | null>(null);
  const [note, setNote] = useState('');
  const [smoking, setSmoking] = useState(false);
  const [drinking, setDrinking] = useState(false);
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [existingEntry, setExistingEntry] = useState<MoodEntry | null>(null);

  const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format

  // Load existing entry for today
  useEffect(() => {
    const loadTodayEntry = async () => {
      if (!user) return;

      try {
        const entry = await syncService.getEntry(user.uid, today);
        if (entry) {
          setExistingEntry(entry);
          setSelectedMood(entry.mood);
          setNote(entry.note);
          setSmoking(entry.smoking);
          setDrinking(entry.drinking);
          setImage(entry.image || null);
        }
      } catch (error) {
        console.error('Error loading today entry:', error);
      }
    };

    loadTodayEntry();
  }, [user, today]);

  // Handle mood selection
  const handleMoodSelect = (mood: MoodColor) => {
    setSelectedMood(mood);
    setError(null);
  };

  // Handle image upload
  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('รูปภาพต้องมีขนาดไม่เกิน 5MB');
      return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('กรุณาเลือกไฟล์รูปภาพเท่านั้น');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setImage(result);
      setError(null);
    };
    reader.onerror = () => {
      setError('เกิดข้อผิดพลาดในการอ่านไฟล์รูปภาพ');
    };
    reader.readAsDataURL(file);
  };

  // Remove image
  const handleImageRemove = () => {
    setImage(null);
  };

  // Handle form submission
  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    
    if (!selectedMood) {
      setError('กรุณาเลือกอารมณ์ของคุณ');
      return;
    }

    if (!user) {
      setError('กรุณาเข้าสู่ระบบก่อน');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const moodOption = MOOD_OPTIONS.find(option => option.color === selectedMood);
      
      const entry: MoodEntry = {
        id: `${user.uid}_${today}`,
        userId: user.uid,
        date: today,
        mood: selectedMood,
        moodName: moodOption?.displayName || selectedMood,
        smoking,
        drinking,
        note: note.trim(),
        image: image || undefined,
        timestamp: Date.now(),
        synced: false,
      };

      if (existingEntry) {
        // Update existing entry
        await syncService.updateEntry(entry);
      } else {
        // Create new entry
        await syncService.saveEntry(entry);
      }

      setSuccess(true);
      onEntrySubmit(entry);

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(false), 3000);

    } catch (error) {
      console.error('Error saving mood entry:', error);
      setError('เกิดข้อผิดพลาดในการบันทึกข้อมูล กรุณาลองใหม่อีกครั้ง');
    } finally {
      setLoading(false);
    }
  };

  // Reset form
  const handleReset = () => {
    setSelectedMood(null);
    setNote('');
    setSmoking(false);
    setDrinking(false);
    setImage(null);
    setError(null);
    setSuccess(false);
    setExistingEntry(null);
  };

  const getMoodEmoji = (mood: MoodColor): string => {
    switch (mood) {
      case 'green': return '😊';
      case 'yellow': return '😐';
      case 'red': return '😢';
      default: return '😊';
    }
  };

  return (
    <div className="mood-recorder">
      <div className="mood-recorder-header">
        <h2>บันทึกอารมณ์วันนี้</h2>
        <p className="date-display">
          {new Date().toLocaleDateString('th-TH', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </p>
        {existingEntry && (
          <div className="existing-entry-notice">
            <span className="notice-icon">✏️</span>
            คุณได้บันทึกอารมณ์วันนี้แล้ว กำลังแก้ไขข้อมูล
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mood-form">
        {/* Mood Selection */}
        <div className="form-section">
          <label className="section-label">อารมณ์ของคุณวันนี้เป็นอย่างไร? *</label>
          <div className="mood-options">
            {MOOD_OPTIONS.map((option) => (
              <button
                key={option.color}
                type="button"
                className={`mood-option ${selectedMood === option.color ? 'selected' : ''}`}
                onClick={() => handleMoodSelect(option.color)}
                disabled={loading}
              >
                <div className="mood-emoji">{getMoodEmoji(option.color)}</div>
                <div className="mood-name">{option.displayName}</div>
                <div className={`mood-indicator ${option.color}`}></div>
              </button>
            ))}
          </div>
        </div>

        {/* Note Input */}
        <div className="form-section">
          <label htmlFor="mood-note" className="section-label">
            บันทึกเพิ่มเติม
            <span className="optional-label">(ไม่บังคับ)</span>
          </label>
          <textarea
            id="mood-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="เขียนเกี่ยวกับความรู้สึกของคุณวันนี้..."
            maxLength={500}
            rows={4}
            disabled={loading}
            className="note-textarea"
          />
          <div className="character-count">
            {note.length}/500 ตัวอักษร
          </div>
        </div>

        {/* Behavior Tracking */}
        <div className="form-section">
          <label className="section-label">พฤติกรรมวันนี้</label>
          <div className="behavior-options">
            <label className="behavior-option">
              <input
                type="checkbox"
                checked={smoking}
                onChange={(e) => setSmoking(e.target.checked)}
                disabled={loading}
              />
              <span className="behavior-icon">🚬</span>
              <span className="behavior-label">สูบบุหรี่</span>
            </label>
            <label className="behavior-option">
              <input
                type="checkbox"
                checked={drinking}
                onChange={(e) => setDrinking(e.target.checked)}
                disabled={loading}
              />
              <span className="behavior-icon">🍺</span>
              <span className="behavior-label">ดื่มแอลกอฮอล์</span>
            </label>
          </div>
        </div>

        {/* Image Upload */}
        <div className="form-section">
          <label className="section-label">
            แนบรูปภาพ
            <span className="optional-label">(ไม่บังคับ)</span>
          </label>
          {!image ? (
            <div className="image-upload">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                disabled={loading}
                className="image-input"
                id="image-upload"
              />
              <label htmlFor="image-upload" className="image-upload-label">
                <div className="upload-icon">📷</div>
                <div className="upload-text">เลือกรูปภาพ</div>
                <div className="upload-hint">ขนาดไม่เกิน 5MB</div>
              </label>
            </div>
          ) : (
            <div className="image-preview">
              <img src={image} alt="Mood image" className="preview-image" />
              <button
                type="button"
                onClick={handleImageRemove}
                className="remove-image-btn"
                disabled={loading}
              >
                ✕
              </button>
            </div>
          )}
        </div>

        {/* Error Display */}
        {error && (
          <div className="error-message">
            <span className="error-icon">⚠️</span>
            {error}
          </div>
        )}

        {/* Success Display */}
        {success && (
          <div className="success-message">
            <span className="success-icon">✅</span>
            บันทึกอารมณ์เรียบร้อยแล้ว!
          </div>
        )}

        {/* Form Actions */}
        <div className="form-actions">
          <button
            type="button"
            onClick={handleReset}
            className="reset-btn"
            disabled={loading}
          >
            ล้างข้อมูล
          </button>
          <button
            type="submit"
            className="submit-btn"
            disabled={loading || !selectedMood}
          >
            {loading ? 'กำลังบันทึก...' : existingEntry ? 'อัปเดต' : 'บันทึก'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default MoodRecorder;