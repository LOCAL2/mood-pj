import React, { useState, useEffect } from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Title } from 'chart.js';
import { Pie, Line } from 'react-chartjs-2';
import type { StatsViewProps, MoodEntry, StatsSummary } from '../types';

// Register Chart.js components
ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Title);

const StatsView: React.FC<StatsViewProps> = ({ entries }) => {
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'year' | 'all'>('month');
  const [filteredEntries, setFilteredEntries] = useState<MoodEntry[]>([]);
  const [stats, setStats] = useState<StatsSummary | null>(null);

  // Filter entries based on time range
  useEffect(() => {
    const now = new Date();
    let startDate: Date;

    switch (timeRange) {
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
      case 'all':
      default:
        startDate = new Date(0);
        break;
    }

    const filtered = entries.filter(entry => {
      const entryDate = new Date(entry.date + 'T00:00:00');
      return entryDate >= startDate;
    });

    setFilteredEntries(filtered);
  }, [entries, timeRange]);

  // Calculate statistics
  useEffect(() => {
    if (filteredEntries.length === 0) {
      setStats(null);
      return;
    }

    const moodDistribution = {
      green: filteredEntries.filter(e => e.mood === 'green').length,
      yellow: filteredEntries.filter(e => e.mood === 'yellow').length,
      red: filteredEntries.filter(e => e.mood === 'red').length,
    };

    const smokingDays = filteredEntries.filter(e => e.smoking).length;
    const drinkingDays = filteredEntries.filter(e => e.drinking).length;

    // Calculate average mood score (green=3, yellow=2, red=1)
    const totalScore = filteredEntries.reduce((sum, entry) => {
      switch (entry.mood) {
        case 'green': return sum + 3;
        case 'yellow': return sum + 2;
        case 'red': return sum + 1;
        default: return sum;
      }
    }, 0);
    const averageMoodScore = totalScore / filteredEntries.length;

    // Calculate streaks (consecutive good mood days)
    const sortedEntries = [...filteredEntries].sort((a, b) => a.date.localeCompare(b.date));
    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;

    for (let i = 0; i < sortedEntries.length; i++) {
      if (sortedEntries[i].mood === 'green') {
        tempStreak++;
        longestStreak = Math.max(longestStreak, tempStreak);
        
        // Check if this is part of current streak (recent days)
        const entryDate = new Date(sortedEntries[i].date + 'T00:00:00');
        const daysDiff = Math.floor((Date.now() - entryDate.getTime()) / (1000 * 60 * 60 * 24));
        if (daysDiff <= tempStreak - 1) {
          currentStreak = tempStreak;
        }
      } else {
        tempStreak = 0;
      }
    }

    setStats({
      totalEntries: filteredEntries.length,
      moodDistribution,
      smokingDays,
      drinkingDays,
      averageMoodScore,
      streaks: {
        current: currentStreak,
        longest: longestStreak,
      },
    });
  }, [filteredEntries]);

  // Prepare pie chart data
  const pieChartData = stats ? {
    labels: ['อารมณ์ดี', 'อารมณ์ปกติ', 'อารมณ์แย่'],
    datasets: [
      {
        data: [stats.moodDistribution.green, stats.moodDistribution.yellow, stats.moodDistribution.red],
        backgroundColor: ['#48bb78', '#ed8936', '#f56565'],
        borderColor: ['#38a169', '#dd6b20', '#e53e3e'],
        borderWidth: 2,
      },
    ],
  } : null;

  // Prepare line chart data (mood trends over time)
  const lineChartData = (() => {
    if (!filteredEntries.length) return null;

    const sortedEntries = [...filteredEntries].sort((a, b) => a.date.localeCompare(b.date));
    const labels = sortedEntries.map(entry => {
      const date = new Date(entry.date + 'T00:00:00');
      return date.toLocaleDateString('th-TH', { month: 'short', day: 'numeric' });
    });

    const moodScores = sortedEntries.map(entry => {
      switch (entry.mood) {
        case 'green': return 3;
        case 'yellow': return 2;
        case 'red': return 1;
        default: return 2;
      }
    });

    return {
      labels,
      datasets: [
        {
          label: 'คะแนนอารมณ์',
          data: moodScores,
          borderColor: '#667eea',
          backgroundColor: 'rgba(102, 126, 234, 0.1)',
          borderWidth: 3,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: moodScores.map(score => {
            switch (score) {
              case 3: return '#48bb78';
              case 2: return '#ed8936';
              case 1: return '#f56565';
              default: return '#667eea';
            }
          }),
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          pointRadius: 6,
        },
      ],
    };
  })();

  // Chart options
  const pieChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: {
          padding: 20,
          font: {
            size: 14,
          },
        },
      },
      tooltip: {
        callbacks: {
          label: (context: any) => {
            const total = context.dataset.data.reduce((a: number, b: number) => a + b, 0);
            const percentage = ((context.parsed / total) * 100).toFixed(1);
            return `${context.label}: ${context.parsed} วัน (${percentage}%)`;
          },
        },
      },
    },
  };

  const lineChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        callbacks: {
          label: (context: any) => {
            const moodNames = ['', 'อารมณ์แย่', 'อารมณ์ปกติ', 'อารมณ์ดี'];
            return `${moodNames[context.parsed.y]}: ${context.parsed.y}/3`;
          },
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 3,
        ticks: {
          stepSize: 1,
          callback: (value: any) => {
            const moodNames = ['', 'แย่', 'ปกติ', 'ดี'];
            return moodNames[value] || '';
          },
        },
        grid: {
          color: 'rgba(0, 0, 0, 0.1)',
        },
      },
      x: {
        grid: {
          display: false,
        },
      },
    },
  };

  const formatTimeRangeLabel = (range: string): string => {
    switch (range) {
      case 'week': return '7 วันที่ผ่านมา';
      case 'month': return 'เดือนนี้';
      case 'year': return 'ปีนี้';
      case 'all': return 'ทั้งหมด';
      default: return range;
    }
  };

  return (
    <div className="stats-view">
      <div className="stats-header">
        <h2>สถิติและการวิเคราะห์</h2>
        <div className="time-range-selector">
          <label htmlFor="time-range">ช่วงเวลา:</label>
          <select
            id="time-range"
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as any)}
            className="time-range-select"
          >
            <option value="week">7 วันที่ผ่านมา</option>
            <option value="month">เดือนนี้</option>
            <option value="year">ปีนี้</option>
            <option value="all">ทั้งหมด</option>
          </select>
        </div>
      </div>

      {!stats || filteredEntries.length === 0 ? (
        <div className="no-data">
          <div className="no-data-icon">📊</div>
          <h3>ยังไม่มีข้อมูลสถิติ</h3>
          <p>เริ่มบันทึกอารมณ์เพื่อดูสถิติและการวิเคราะห์</p>
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="summary-cards">
            <div className="summary-card">
              <div className="card-icon">📅</div>
              <div className="card-content">
                <div className="card-value">{stats.totalEntries}</div>
                <div className="card-label">วันที่บันทึก</div>
              </div>
            </div>

            <div className="summary-card">
              <div className="card-icon">😊</div>
              <div className="card-content">
                <div className="card-value">{stats.moodDistribution.green}</div>
                <div className="card-label">วันที่อารมณ์ดี</div>
              </div>
            </div>

            <div className="summary-card">
              <div className="card-icon">⭐</div>
              <div className="card-content">
                <div className="card-value">{stats.averageMoodScore.toFixed(1)}/3</div>
                <div className="card-label">คะแนนเฉลี่ย</div>
              </div>
            </div>

            <div className="summary-card">
              <div className="card-icon">🔥</div>
              <div className="card-content">
                <div className="card-value">{stats.streaks.current}</div>
                <div className="card-label">วันต่อเนื่อง</div>
              </div>
            </div>
          </div>

          {/* Charts Section */}
          <div className="charts-section">
            {/* Mood Distribution Pie Chart */}
            <div className="chart-container">
              <h3>การกระจายของอารมณ์</h3>
              <div className="chart-wrapper">
                {pieChartData && (
                  <Pie data={pieChartData} options={pieChartOptions} />
                )}
              </div>
            </div>

            {/* Mood Trends Line Chart */}
            <div className="chart-container">
              <h3>แนวโน้มอารมณ์ตามเวลา</h3>
              <div className="chart-wrapper">
                {lineChartData && (
                  <Line data={lineChartData} options={lineChartOptions} />
                )}
              </div>
            </div>
          </div>

          {/* Detailed Statistics */}
          <div className="detailed-stats">
            <h3>สถิติรายละเอียด</h3>
            <div className="stats-grid">
              <div className="stat-item">
                <div className="stat-label">วันที่อารมณ์ดี</div>
                <div className="stat-value good">
                  {stats.moodDistribution.green} วัน
                  <span className="stat-percentage">
                    ({((stats.moodDistribution.green / stats.totalEntries) * 100).toFixed(1)}%)
                  </span>
                </div>
              </div>

              <div className="stat-item">
                <div className="stat-label">วันที่อารมณ์ปกติ</div>
                <div className="stat-value neutral">
                  {stats.moodDistribution.yellow} วัน
                  <span className="stat-percentage">
                    ({((stats.moodDistribution.yellow / stats.totalEntries) * 100).toFixed(1)}%)
                  </span>
                </div>
              </div>

              <div className="stat-item">
                <div className="stat-label">วันที่อารมณ์แย่</div>
                <div className="stat-value bad">
                  {stats.moodDistribution.red} วัน
                  <span className="stat-percentage">
                    ({((stats.moodDistribution.red / stats.totalEntries) * 100).toFixed(1)}%)
                  </span>
                </div>
              </div>

              <div className="stat-item">
                <div className="stat-label">วันที่สูบบุหรี่</div>
                <div className="stat-value">
                  {stats.smokingDays} วัน
                  <span className="stat-percentage">
                    ({((stats.smokingDays / stats.totalEntries) * 100).toFixed(1)}%)
                  </span>
                </div>
              </div>

              <div className="stat-item">
                <div className="stat-label">วันที่ดื่มแอลกอฮอล์</div>
                <div className="stat-value">
                  {stats.drinkingDays} วัน
                  <span className="stat-percentage">
                    ({((stats.drinkingDays / stats.totalEntries) * 100).toFixed(1)}%)
                  </span>
                </div>
              </div>

              <div className="stat-item">
                <div className="stat-label">สถิติต่อเนื่องที่ยาวที่สุด</div>
                <div className="stat-value streak">
                  {stats.streaks.longest} วัน
                </div>
              </div>
            </div>
          </div>

          {/* Insights */}
          <div className="insights-section">
            <h3>ข้อมูลเชิงลึก</h3>
            <div className="insights">
              {stats.moodDistribution.green > stats.moodDistribution.red && (
                <div className="insight positive">
                  <span className="insight-icon">🎉</span>
                  <span>ยอดเยี่ยม! คุณมีวันที่อารมณ์ดีมากกว่าวันที่อารมณ์แย่</span>
                </div>
              )}
              
              {stats.streaks.current >= 3 && (
                <div className="insight positive">
                  <span className="insight-icon">🔥</span>
                  <span>เก่งมาก! คุณมีอารมณ์ดีต่อเนื่องมา {stats.streaks.current} วันแล้ว</span>
                </div>
              )}

              {stats.averageMoodScore >= 2.5 && (
                <div className="insight positive">
                  <span className="insight-icon">⭐</span>
                  <span>คะแนนอารมณ์เฉลี่ยของคุณอยู่ในระดับดี</span>
                </div>
              )}

              {stats.smokingDays === 0 && stats.totalEntries >= 7 && (
                <div className="insight positive">
                  <span className="insight-icon">🚭</span>
                  <span>ยอดเยี่ยม! คุณไม่ได้สูบบุหรี่เลยใน{formatTimeRangeLabel(timeRange)}</span>
                </div>
              )}

              {stats.drinkingDays === 0 && stats.totalEntries >= 7 && (
                <div className="insight positive">
                  <span className="insight-icon">🥤</span>
                  <span>ดีมาก! คุณไม่ได้ดื่มแอลกอฮอล์เลยใน{formatTimeRangeLabel(timeRange)}</span>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default StatsView;