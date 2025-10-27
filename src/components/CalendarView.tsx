import React, { useState, useEffect } from 'react';
import type { CalendarViewProps, MoodEntry } from '../types';

interface CalendarDay {
  date: string;
  day: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  entry?: MoodEntry;
}

const CalendarView: React.FC<CalendarViewProps> = ({ entries, onDateSelect }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [calendarDays, setCalendarDays] = useState<CalendarDay[]>([]);

  // Generate calendar days for current month
  useEffect(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    // First day of the month
    const firstDay = new Date(year, month, 1);
    // Last day of the month
    const lastDay = new Date(year, month + 1, 0);
    
    // Start from the first day of the week containing the first day of the month
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());
    
    // End at the last day of the week containing the last day of the month
    const endDate = new Date(lastDay);
    endDate.setDate(endDate.getDate() + (6 - lastDay.getDay()));
    
    const days: CalendarDay[] = [];
    const today = new Date().toISOString().split('T')[0];
    
    for (let date = new Date(startDate); date <= endDate; date.setDate(date.getDate() + 1)) {
      const dateString = date.toISOString().split('T')[0];
      const isCurrentMonth = date.getMonth() === month;
      const isToday = dateString === today;
      const entry = entries.find(e => e.date === dateString);
      
      days.push({
        date: dateString,
        day: date.getDate(),
        isCurrentMonth,
        isToday,
        entry,
      });
    }
    
    setCalendarDays(days);
  }, [currentDate, entries]);

  // Navigate to previous month
  const goToPreviousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  // Navigate to next month
  const goToNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  // Navigate to today
  const goToToday = () => {
    setCurrentDate(new Date());
    setSelectedDate(null);
  };

  // Handle date selection
  const handleDateClick = (day: CalendarDay) => {
    if (!day.isCurrentMonth) return;
    
    setSelectedDate(day.date);
    onDateSelect(day.date);
  };

  // Get mood color for calendar day
  const getMoodColor = (entry?: MoodEntry): string => {
    if (!entry) return 'transparent';
    
    switch (entry.mood) {
      case 'green': return '#48bb78';
      case 'yellow': return '#ed8936';
      case 'red': return '#f56565';
      default: return 'transparent';
    }
  };

  // Get mood emoji
  const getMoodEmoji = (entry?: MoodEntry): string => {
    if (!entry) return '';
    
    switch (entry.mood) {
      case 'green': return '😊';
      case 'yellow': return '😐';
      case 'red': return '😢';
      default: return '';
    }
  };

  // Format month/year display
  const formatMonthYear = (date: Date): string => {
    return date.toLocaleDateString('th-TH', {
      year: 'numeric',
      month: 'long',
    });
  };

  // Get weekday names
  const weekdays = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

  return (
    <div className="calendar-view">
      {/* Calendar Header */}
      <div className="calendar-header">
        <div className="calendar-navigation">
          <button
            onClick={goToPreviousMonth}
            className="nav-button prev"
            aria-label="เดือนก่อนหน้า"
          >
            ‹
          </button>
          
          <h2 className="calendar-title">
            {formatMonthYear(currentDate)}
          </h2>
          
          <button
            onClick={goToNextMonth}
            className="nav-button next"
            aria-label="เดือนถัดไป"
          >
            ›
          </button>
        </div>
        
        <button
          onClick={goToToday}
          className="today-button"
        >
          วันนี้
        </button>
      </div>

      {/* Calendar Grid */}
      <div className="calendar-grid">
        {/* Weekday Headers */}
        <div className="weekday-headers">
          {weekdays.map((weekday) => (
            <div key={weekday} className="weekday-header">
              {weekday}
            </div>
          ))}
        </div>

        {/* Calendar Days */}
        <div className="calendar-days">
          {calendarDays.map((day) => (
            <button
              key={day.date}
              onClick={() => handleDateClick(day)}
              className={`calendar-day ${
                !day.isCurrentMonth ? 'other-month' : ''
              } ${
                day.isToday ? 'today' : ''
              } ${
                selectedDate === day.date ? 'selected' : ''
              } ${
                day.entry ? 'has-entry' : ''
              }`}
              style={{
                '--mood-color': getMoodColor(day.entry),
              } as React.CSSProperties}
              disabled={!day.isCurrentMonth}
            >
              <div className="day-number">{day.day}</div>
              {day.entry && (
                <div className="mood-indicator">
                  <span className="mood-emoji">{getMoodEmoji(day.entry)}</span>
                  <div 
                    className="mood-dot"
                    style={{ backgroundColor: getMoodColor(day.entry) }}
                  />
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Calendar Legend */}
      <div className="calendar-legend">
        <div className="legend-title">สีแสดงอารมณ์:</div>
        <div className="legend-items">
          <div className="legend-item">
            <div className="legend-dot green"></div>
            <span>ดี</span>
          </div>
          <div className="legend-item">
            <div className="legend-dot yellow"></div>
            <span>ปกติ</span>
          </div>
          <div className="legend-item">
            <div className="legend-dot red"></div>
            <span>แย่</span>
          </div>
        </div>
      </div>

      {/* Selected Date Info */}
      {selectedDate && (
        <div className="selected-date-info">
          <h3>
            {new Date(selectedDate + 'T00:00:00').toLocaleDateString('th-TH', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </h3>
          {(() => {
            const entry = entries.find(e => e.date === selectedDate);
            if (entry) {
              return (
                <div className="entry-summary">
                  <div className="mood-summary">
                    <span className="mood-emoji-large">{getMoodEmoji(entry)}</span>
                    <span className="mood-name">{entry.moodName}</span>
                  </div>
                  {entry.note && (
                    <div className="note-preview">
                      <strong>บันทึก:</strong> {entry.note}
                    </div>
                  )}
                  {(entry.smoking || entry.drinking) && (
                    <div className="behaviors">
                      <strong>พฤติกรรม:</strong>
                      {entry.smoking && <span className="behavior-tag">🚬 สูบบุหรี่</span>}
                      {entry.drinking && <span className="behavior-tag">🍺 ดื่มแอลกอฮอล์</span>}
                    </div>
                  )}
                </div>
              );
            } else {
              return (
                <div className="no-entry">
                  <p>ยังไม่มีการบันทึกอารมณ์ในวันนี้</p>
                </div>
              );
            }
          })()}
        </div>
      )}

      {/* Monthly Summary */}
      <div className="monthly-summary">
        <h3>สรุปเดือนนี้</h3>
        <div className="summary-stats">
          {(() => {
            const currentMonthEntries = entries.filter(entry => {
              const entryDate = new Date(entry.date + 'T00:00:00');
              return entryDate.getMonth() === currentDate.getMonth() &&
                     entryDate.getFullYear() === currentDate.getFullYear();
            });

            const totalDays = currentMonthEntries.length;
            const goodDays = currentMonthEntries.filter(e => e.mood === 'green').length;
            const neutralDays = currentMonthEntries.filter(e => e.mood === 'yellow').length;
            const badDays = currentMonthEntries.filter(e => e.mood === 'red').length;

            return (
              <>
                <div className="stat-item">
                  <span className="stat-label">วันที่บันทึก:</span>
                  <span className="stat-value">{totalDays} วัน</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">วันที่อารมณ์ดี:</span>
                  <span className="stat-value good">{goodDays} วัน</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">วันที่อารมณ์ปกติ:</span>
                  <span className="stat-value neutral">{neutralDays} วัน</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">วันที่อารมณ์แย่:</span>
                  <span className="stat-value bad">{badDays} วัน</span>
                </div>
              </>
            );
          })()}
        </div>
      </div>
    </div>
  );
};

export default CalendarView;