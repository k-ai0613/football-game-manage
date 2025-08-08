'use client';

import { useState, useEffect, useRef } from 'react';
import { Match } from '@/types';
import { useLeagueData } from '@/hooks/useLeagueData';

interface TimerProps {
  match: Match;
}

export default function Timer({ match }: TimerProps) {
  const { data, updateMatch, updateTournamentMatch } = useLeagueData();

  // 現在の大会を取得
  const currentTournament = data.currentTournamentId 
    ? data.tournaments.find(t => t.id === data.currentTournamentId)
    : null;

  // 後半機能が有効かどうかを判定
  const isHalftimeEnabled = currentTournament ? currentTournament.enableHalftime : true;

  // 大会内試合か通常試合かを判定して適切な更新関数を使用
  const handleMatchUpdate = (updates: Partial<Match>) => {
    if (currentTournament) {
      updateTournamentMatch(currentTournament.id, match.id, updates);
    } else {
      updateMatch(match.id, updates);
    }
  };
  const [currentTime, setCurrentTime] = useState(match.timer.currentTime);
  const [showSettings, setShowSettings] = useState(false);
  const [tempDuration, setTempDuration] = useState(Math.floor((match.timer.periodDuration || 480) / 60));
  const [tempShowLimit, setTempShowLimit] = useState(match.timer.showTimeLimit ?? true);
  const audioRef = useRef<HTMLAudioElement>(null);

  // アラーム音を再生する関数
  const playAlarm = () => {
    if (audioRef.current) {
      // 音量を設定
      audioRef.current.volume = 0.7;
      // 再生位置を最初にリセット
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(e => {
        console.log('MP3 alarm failed, falling back to beep:', e);
        // MP3再生に失敗した場合はbeep音で代替
        fallbackBeep();
      });
    } else {
      fallbackBeep();
    }
  };

  // フォールバック用のbeep音
  const fallbackBeep = () => {
    try {
      const context = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const oscillator = context.createOscillator();
      const gainNode = context.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(context.destination);
      
      oscillator.frequency.setValueAtTime(800, context.currentTime);
      gainNode.gain.setValueAtTime(0.3, context.currentTime);
      
      oscillator.start();
      setTimeout(() => oscillator.stop(), 500);
    } catch (error) {
      console.log('Audio playback not supported:', error);
    }
  };

  // 最新の試合データを取得
  const latestMatch = currentTournament 
    ? currentTournament.matches.find(m => m.id === match.id) || match
    : data.matches.find(m => m.id === match.id) || match;

  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (latestMatch.timer.isRunning && latestMatch.status === 'live') {
      interval = setInterval(() => {
        setCurrentTime(prev => {
          const newTime = prev + 1;
          
          // 制限時間チェック（現在の値を使用）
          const showTimeLimit = latestMatch.timer.showTimeLimit ?? true;
          const periodDuration = latestMatch.timer.periodDuration || 480;
          if (showTimeLimit && newTime >= periodDuration) {
            // アラーム再生
            playAlarm();
            
            // 自動停止（状態更新を一度だけ）
            handleMatchUpdate({
              timer: { 
                ...latestMatch.timer, 
                isRunning: false, 
                currentTime: newTime,
              },
            });
            
            // 通知表示
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification('試合時間終了！', {
                body: `${latestMatch.timer.period === 'first' ? '前半' : '後半'}終了です`,
                icon: '/favicon.ico'
              });
            }
          } else {
            // 通常の時間更新（毎秒1回のみ）
            handleMatchUpdate({
              timer: { 
                ...latestMatch.timer, 
                currentTime: newTime,
              },
            });
          }
          
          return newTime;
        });
      }, 1000);
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [latestMatch.timer.isRunning, latestMatch.status, latestMatch.id]);

  // 通知許可を求める
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  // latestMatch.timer.currentTimeが変更された時にローカルstateを同期
  useEffect(() => {
    setCurrentTime(latestMatch.timer.currentTime);
  }, [latestMatch.timer.currentTime]);

  const startTimer = () => {
    handleMatchUpdate({
      status: 'live',
      timer: {
        ...latestMatch.timer,
        isRunning: true,
        startTime: Date.now(),
        periodDuration: latestMatch.timer.periodDuration || 480, // デフォルト8分
        showTimeLimit: latestMatch.timer.showTimeLimit ?? true,
      },
    });
  };

  const pauseTimer = () => {
    handleMatchUpdate({
      timer: { ...latestMatch.timer, isRunning: false },
    });
  };

  const resetTimer = () => {
    const resetTime = 0;
    setCurrentTime(resetTime);
    handleMatchUpdate({
      timer: {
        ...latestMatch.timer,
        currentTime: resetTime,
        isRunning: false,
        period: 'first',
        periodDuration: latestMatch.timer.periodDuration || 480,
        showTimeLimit: latestMatch.timer.showTimeLimit ?? true,
      },
    });
  };

  const switchPeriod = () => {
    const newPeriod = latestMatch.timer.period === 'first' ? 'second' : 'first';
    handleMatchUpdate({
      timer: {
        ...latestMatch.timer,
        period: newPeriod,
        currentTime: 0, // 時間をリセット
        isRunning: false,
      },
    });
    setCurrentTime(0);
  };

  const saveSettings = () => {
    handleMatchUpdate({
      timer: {
        ...latestMatch.timer,
        periodDuration: tempDuration * 60, // 分を秒に変換
        showTimeLimit: tempShowLimit,
      },
    });
    setShowSettings(false);
  };

  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const formatTimeWithLimit = (current: number, limit: number): string => {
    const showTimeLimit = latestMatch.timer.showTimeLimit ?? true;
    if (showTimeLimit) {
      const remaining = Math.max(0, limit - current);
      const minutes = Math.floor(remaining / 60);
      const seconds = remaining % 60;
      return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return formatTime(current);
  };

  const getTimeColor = (): string => {
    const showTimeLimit = latestMatch.timer.showTimeLimit ?? true;
    const periodDuration = latestMatch.timer.periodDuration || 480;
    
    if (!showTimeLimit) return 'text-gray-800';
    
    const remaining = periodDuration - currentTime;
    if (remaining <= 0) return 'text-red-600 animate-pulse';
    if (remaining <= 60) return 'text-orange-600'; // 最後の1分
    if (remaining <= 120) return 'text-yellow-600'; // 最後の2分
    return 'text-gray-800';
  };

  const getPeriodText = (period: string): string => {
    switch (period) {
      case 'first':
        return '前半';
      case 'second':
        return '後半';
      case 'halftime':
        return 'ハーフタイム';
      case 'finished':
        return '試合終了';
      default:
        return '待機中';
    }
  };

  return (
    <div className="fotmob-card">
      <div className="fotmob-card-content text-center">
      {/* 隠しオーディオ要素（アラーム音） */}
      <audio ref={audioRef} preload="auto">
        <source src="/成功音.mp3" type="audio/mpeg" />
        <source src="data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmAZBkCY1vbJeCUHKH/N8NuJNgcZZLns4JtHCw5MpOPrvWqTF4UQEyIjb3iGgYWKhWxdd3SYr6yQYTY1YKHGgYyFa1pddpOrqJBiNzVgodDbqmE..." type="audio/wav" />
      </audio>
      
        <div className="flex justify-between items-center mb-4">
          <span className="fotmob-badge fotmob-badge-round">
            {getPeriodText(latestMatch.timer.period)}
          </span>
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="fotmob-btn fotmob-btn-secondary"
            style={{ fontSize: 'var(--font-size-xs)', padding: 'var(--spacing-xs) var(--spacing-sm)' }}
            disabled={latestMatch.timer.isRunning}
          >
            設定
          </button>
        </div>

        {/* 設定パネル */}
        {showSettings && (
          <div className="fotmob-card mb-4">
            <div className="fotmob-card-header">
              <h4 className="fotmob-card-title">タイマー設定</h4>
            </div>
            <div className="fotmob-card-content">
              <div className="space-y-4">
                <div>
                  <label className="block" style={{ fontSize: 'var(--font-size-xs)', fontWeight: '600', color: 'var(--text-primary)', marginBottom: 'var(--spacing-xs)' }}>
                    制限時間（分）
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="90"
                    value={tempDuration || 8}
                    onChange={(e) => {
                      const value = parseInt(e.target.value);
                      setTempDuration(isNaN(value) ? 8 : Math.max(1, Math.min(90, value)));
                    }}
                    className="fotmob-input"
                    style={{ width: '80px' }}
                  />
                </div>
                <div>
                  <label className="flex items-center" style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-primary)' }}>
                    <input
                      type="checkbox"
                      checked={tempShowLimit}
                      onChange={(e) => setTempShowLimit(e.target.checked)}
                      className="mr-2"
                    />
                    制限時間を表示（カウントダウン）
                  </label>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={saveSettings}
                    className="fotmob-btn fotmob-btn-primary flex-1"
                  >
                    保存
                  </button>
                  <button
                    onClick={() => setShowSettings(false)}
                    className="fotmob-btn fotmob-btn-secondary flex-1"
                  >
                    キャンセル
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      
        <div className={`text-6xl font-mono font-bold mb-4 timer-display ${getTimeColor()}`} style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--font-size-5xl)' }}>
          {(latestMatch.timer.showTimeLimit ?? true)
            ? formatTimeWithLimit(currentTime, latestMatch.timer.periodDuration || 480)
            : formatTime(currentTime)
          }
        </div>

        {/* 制限時間情報 */}
        {(latestMatch.timer.showTimeLimit ?? true) && (
          <div className="mb-4" style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>
            <span className="fotmob-badge fotmob-badge-round">
              制限時間: {Math.floor((latestMatch.timer.periodDuration || 480) / 60)}分
            </span>
            {currentTime >= (latestMatch.timer.periodDuration || 480) && (
              <span className="fotmob-badge ml-2" style={{ background: 'var(--danger-color)', color: 'white' }}>
                TIME UP!
              </span>
            )}
          </div>
        )}

        {latestMatch.status !== 'finished' && (
          <div className="flex flex-wrap gap-2 justify-center">
            {!latestMatch.timer.isRunning ? (
              <button
                onClick={startTimer}
                className="fotmob-btn fotmob-btn-primary"
              >
                開始
              </button>
            ) : (
              <button
                onClick={pauseTimer}
                className="fotmob-btn"
                style={{ background: 'var(--warning-color)', color: 'var(--primary-color)' }}
              >
                一時停止
              </button>
            )}
            
            <button
              onClick={resetTimer}
              className="fotmob-btn fotmob-btn-danger"
            >
              リセット
            </button>

            {/* 後半機能が有効な場合のみ表示 */}
            {isHalftimeEnabled && latestMatch.timer.period === 'first' && (
              <button
                onClick={switchPeriod}
                className="fotmob-btn fotmob-btn-secondary"
                style={{ borderColor: 'var(--accent-blue)', color: 'var(--accent-blue)' }}
              >
                後半へ
              </button>
            )}

            {isHalftimeEnabled && latestMatch.timer.period === 'second' && (
              <button
                onClick={switchPeriod}
                className="fotmob-btn fotmob-btn-secondary"
                style={{ borderColor: 'var(--accent-blue)', color: 'var(--accent-blue)' }}
              >
                前半へ
              </button>
            )}
          </div>
        )}

        {latestMatch.status === 'finished' && (
          <div className="fotmob-badge" style={{ background: 'var(--success-color)', color: 'var(--primary-color)' }}>
            試合終了
          </div>
        )}
      </div>
    </div>
  );
}