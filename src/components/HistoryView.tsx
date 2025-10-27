import React, { useState, useEffect } from 'react';
import type { HistoryViewProps, MoodEntry } from '../types';

const HistoryView: React.FC<HistoryViewProps> = ({ entries, onEntryEdit }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'mood'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [filterMood, setFilterMood] = useState<'all' | 'green' | 'yellow' | 'red'>('all');
  const [filteredEntries, setFilteredEntries] = useState<MoodEntry[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedEntry, setSelectedEntry] = useState<MoodEntry | null>(null);
  const entriesPerPage = 10;

  // Filter and sort entries
  useEffect(() => {
    let filtered = [...entries];

    // Apply search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter(entry =>
        entry.note.toLowerCase().includes(searchQuery.toLowerCase()) ||
        entry.moodName.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply mood filter
    if (filterMood !== 'all') {
      filtered = filtered.filter(entry => entry.mood === filterMood);
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let comparison = 0;
      
      if (sortBy === 'date') {
        comparison = a.date.localeCompare(b.date);
      } else if (sortBy === 'mood') {
        const moodOrder = { red: 1, yellow: 2, green: 3 };
        comparison = moodOrder[a.mood] - moodOrder[b.mood];
      }
      
      return sortOrder === 'asc' ? comparison : -comparison;
    });

    setFilteredEntries(filtered);
    setCurrentPage(1); // Reset to first page when filters change
  }, [entries, searchQuery, sortBy, sortOrder, filterMood]);

  // Pagination
  const totalPages = Math.ceil(filteredEntries.length / entriesPerPage);
  const startIndex = (currentPage - 1) * entriesPerPage;
  const endIndex = startIndex + entriesPerPage;
  const currentEntries = filteredEntries.slice(startIndex, endIndex);

  // Handle page change
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  // Handle entry click
  const handleEntryClick = (entry: MoodEntry) => {
    setSelectedEntry(entry);
  };

  // Handle entry edit
  const handleEditEntry = (entry: MoodEntry) => {
    onEntryEdit(entry);
    setSelectedEntry(null);
  };

  // Close modal
  const closeModal = () => {
    setSelectedEntry(null);
  };

  // Get mood emoji
  const getMoodEmoji = (mood: string): string => {
    switch (mood) {
      case 'green': return '😊';
      case 'yellow': return '😐';
      case 'red': return '😢';
      default: return '😊';
    }
  };

  // Get mood color
  const getMoodColor = (mood: string): string => {
    switch (mood) {
      case 'green': return '#48bb78';
      case 'yellow': return '#ed8936';
      case 'red': return '#f56565';
      default: return '#718096';
    }
  };

  // Format date
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString + 'T00:00:00');
    return date.toLocaleDateString('th-TH', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  // Format relative date
  const formatRelativeDate = (dateString: string): string => {
    const date = new Date(dateString + 'T00:00:00');
    const today = new Date();
    const diffTime = today.getTime() - date.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'วันนี้';
    if (diffDays === 1) return 'เมื่อวาน';
    if (diffDays < 7) return `${diffDays} วันที่แล้ว`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} สัปดาห์ที่แล้ว`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} เดือนที่แล้ว`;
    return `${Math.floor(diffDays / 365)} ปีที่แล้ว`;
  };

  return (
    <div className="history-view">
      <div className="history-header">
        <h2>ประวัติการบันทึก</h2>
        <div className="history-stats">
          <span className="total-entries">ทั้งหมด {entries.length} รายการ</span>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="history-controls">
        <div className="search-section">
          <div className="search-input-wrapper">
            <input
              type="text"
              placeholder="ค้นหาจากบันทึกหรืออารมณ์..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
            <span className="search-icon">🔍</span>
          </div>
        </div>

        <div className="filter-section">
          <div className="filter-group">
            <label htmlFor="mood-filter">กรองตามอารมณ์:</label>
            <select
              id="mood-filter"
              value={filterMood}
              onChange={(e) => setFilterMood(e.target.value as any)}
              className="filter-select"
            >
              <option value="all">ทั้งหมด</option>
              <option value="green">อารมณ์ดี</option>
              <option value="yellow">อารมณ์ปกติ</option>
              <option value="red">อารมณ์แย่</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="sort-by">เรียงตาม:</label>
            <select
              id="sort-by"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="filter-select"
            >
              <option value="date">วันที่</option>
              <option value="mood">อารมณ์</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="sort-order">ลำดับ:</label>
            <select
              id="sort-order"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as any)}
              className="filter-select"
            >
              <option value="desc">ใหม่ไปเก่า</option>
              <option value="asc">เก่าไปใหม่</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Info */}
      <div className="results-info">
        <span>
          แสดง {startIndex + 1}-{Math.min(endIndex, filteredEntries.length)} จาก {filteredEntries.length} รายการ
        </span>
      </div>

      {/* Entries List */}
      {currentEntries.length === 0 ? (
        <div className="no-entries">
          <div className="no-entries-icon">📝</div>
          <h3>ไม่พบรายการที่ตรงกับการค้นหา</h3>
          <p>ลองเปลี่ยนคำค้นหาหรือตัวกรองดู</p>
        </div>
      ) : (
        <div className="entries-list">
          {currentEntries.map((entry) => (
            <div
              key={entry.id}
              className="entry-item"
              onClick={() => handleEntryClick(entry)}
            >
              <div className="entry-mood">
                <div
                  className="mood-indicator"
                  style={{ backgroundColor: getMoodColor(entry.mood) }}
                >
                  <span className="mood-emoji">{getMoodEmoji(entry.mood)}</span>
                </div>
                <div className="mood-info">
                  <div className="mood-name">{entry.moodName}</div>
                  <div className="mood-date">{formatRelativeDate(entry.date)}</div>
                </div>
              </div>

              <div className="entry-content">
                <div className="entry-date-full">
                  {formatDate(entry.date)}
                </div>
                {entry.note && (
                  <div className="entry-note">
                    {entry.note.length > 100 
                      ? `${entry.note.substring(0, 100)}...` 
                      : entry.note
                    }
                  </div>
                )}
                <div className="entry-behaviors">
                  {entry.smoking && <span className="behavior-tag">🚬 สูบบุหรี่</span>}
                  {entry.drinking && <span className="behavior-tag">🍺 ดื่มแอลกอฮอล์</span>}
                </div>
              </div>

              <div className="entry-actions">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEditEntry(entry);
                  }}
                  className="edit-button"
                  title="แก้ไข"
                >
                  ✏️
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pagination">
          <button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="pagination-button"
          >
            ‹ ก่อนหน้า
          </button>

          <div className="pagination-numbers">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => handlePageChange(page)}
                className={`pagination-number ${currentPage === page ? 'active' : ''}`}
              >
                {page}
              </button>
            ))}
          </div>

          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="pagination-button"
          >
            ถัดไป ›
          </button>
        </div>
      )}

      {/* Entry Detail Modal */}
      {selectedEntry && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{formatDate(selectedEntry.date)}</h3>
              <button onClick={closeModal} className="close-button">✕</button>
            </div>

            <div className="modal-body">
              <div className="entry-detail-mood">
                <div
                  className="mood-indicator-large"
                  style={{ backgroundColor: getMoodColor(selectedEntry.mood) }}
                >
                  <span className="mood-emoji-large">{getMoodEmoji(selectedEntry.mood)}</span>
                </div>
                <div className="mood-info-large">
                  <div className="mood-name-large">{selectedEntry.moodName}</div>
                  <div className="mood-time">
                    {formatRelativeDate(selectedEntry.date)}
                  </div>
                </div>
              </div>

              {selectedEntry.note && (
                <div className="entry-detail-note">
                  <h4>บันทึก</h4>
                  <p>{selectedEntry.note}</p>
                </div>
              )}

              {(selectedEntry.smoking || selectedEntry.drinking) && (
                <div className="entry-detail-behaviors">
                  <h4>พฤติกรรม</h4>
                  <div className="behavior-tags">
                    {selectedEntry.smoking && <span className="behavior-tag">🚬 สูบบุหรี่</span>}
                    {selectedEntry.drinking && <span className="behavior-tag">🍺 ดื่มแอลกอฮอล์</span>}
                  </div>
                </div>
              )}

              {selectedEntry.image && (
                <div className="entry-detail-image">
                  <h4>รูปภาพ</h4>
                  <img src={selectedEntry.image} alt="Mood entry" className="entry-image" />
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                onClick={() => handleEditEntry(selectedEntry)}
                className="edit-entry-button"
              >
                แก้ไขรายการนี้
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HistoryView;