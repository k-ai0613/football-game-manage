'use client';

import { useState } from 'react';
import { Match, Goal, Card } from '@/types';
import { useLeagueData } from '@/hooks/useLeagueData';
import Timer from './Timer';

interface ScoreboardProps {
  match: Match;
}

export default function Scoreboard({ match }: ScoreboardProps) {
  const { data, updateMatch, updateTournamentMatch, setCurrentMatch } = useLeagueData();
  const [goalScorer, setGoalScorer] = useState('');
  const [cardPlayer, setCardPlayer] = useState('');
  const [cardType, setCardType] = useState<'yellow' | 'red'>('yellow');

  // 現在の大会から試合データを取得
  const currentTournament = data.currentTournamentId 
    ? data.tournaments.find(t => t.id === data.currentTournamentId)
    : null;
  
  const latestMatch = currentTournament 
    ? currentTournament.matches.find(m => m.id === match.id) || match
    : data.matches.find(m => m.id === match.id) || match;

  // 試合の回戦数を取得する関数
  const getMatchRound = (targetMatch: Match): number => {
    if (currentTournament) {
      const matches = currentTournament.matches;
      const matchIndex = matches.findIndex(m => m.id === targetMatch.id);
      return matchIndex + 1; // 1から始める
    } else {
      const matches = data.matches;
      const matchIndex = matches.findIndex(m => m.id === targetMatch.id);
      return matchIndex + 1; // 1から始める
    }
  };

  // 次の試合を取得する関数
  const getNextMatch = (): Match | null => {
    if (currentTournament) {
      const matches = currentTournament.matches;
      const currentIndex = matches.findIndex(m => m.id === match.id);
      
      // 現在の試合より後の未開始試合を探す
      for (let i = currentIndex + 1; i < matches.length; i++) {
        if (matches[i].status === 'scheduled') {
          return matches[i];
        }
      }
    } else {
      const matches = data.matches;
      const currentIndex = matches.findIndex(m => m.id === match.id);
      
      // 現在の試合より後の未開始試合を探す
      for (let i = currentIndex + 1; i < matches.length; i++) {
        if (matches[i].status === 'scheduled') {
          return matches[i];
        }
      }
    }
    
    return null;
  };

  const nextMatch = getNextMatch();

  // 大会内試合か通常試合かを判定して適切な更新関数を使用
  const handleMatchUpdate = (updates: Partial<Match>) => {
    if (currentTournament) {
      updateTournamentMatch(currentTournament.id, match.id, updates);
    } else {
      updateMatch(match.id, updates);
    }
  };

  const updateScore = (team: 'home' | 'away', increment: number) => {
    const currentHomeScore = latestMatch.homeScore;
    const currentAwayScore = latestMatch.awayScore;
    
    const newHomeScore = team === 'home' 
      ? Math.max(0, currentHomeScore + increment)
      : currentHomeScore;
    
    const newAwayScore = team === 'away'
      ? Math.max(0, currentAwayScore + increment)
      : currentAwayScore;

    handleMatchUpdate({
      homeScore: newHomeScore,
      awayScore: newAwayScore,
    });
  };

  const addGoal = (team: 'home' | 'away') => {
    if (!goalScorer.trim()) return;

    const newGoal: Goal = {
      id: crypto.randomUUID(),
      playerId: crypto.randomUUID(),
      playerName: goalScorer,
      time: latestMatch.timer.currentTime,
    };

    const updatedMatch = { ...latestMatch };
    if (team === 'home') {
      updatedMatch.homeGoals = [...latestMatch.homeGoals, newGoal];
      updatedMatch.homeScore = latestMatch.homeScore + 1;
    } else {
      updatedMatch.awayGoals = [...latestMatch.awayGoals, newGoal];
      updatedMatch.awayScore = latestMatch.awayScore + 1;
    }

    handleMatchUpdate(updatedMatch);
    setGoalScorer('');
  };

  const addCard = (team: 'home' | 'away') => {
    if (!cardPlayer.trim()) return;

    const newCard: Card = {
      id: crypto.randomUUID(),
      matchId: latestMatch.id,
      playerId: crypto.randomUUID(),
      playerName: cardPlayer,
      type: cardType,
      time: latestMatch.timer.currentTime,
    };

    const updatedCards = [...latestMatch.cards, newCard];
    handleMatchUpdate({ cards: updatedCards });
    setCardPlayer('');
  };

  const finishMatch = () => {
    handleMatchUpdate({
      status: 'finished',
      timer: { ...latestMatch.timer, isRunning: false, period: 'finished' },
    });
  };

  const goToNextMatch = () => {
    if (nextMatch) {
      setCurrentMatch(nextMatch.id);
    }
  };

  return (
    <div className="fotmob-card fotmob-animate">
      {/* ヘッダー */}
      <div className="fotmob-card-header">
        <div className="flex items-center justify-between">
          <div>
            <span className="fotmob-badge fotmob-badge-round">
              第{getMatchRound(match)}回戦
            </span>
            <h2 className="fotmob-card-title mt-2">
              {match.homeTeam.name} vs {match.awayTeam.name}
            </h2>
          </div>
          {latestMatch.status === 'live' && (
            <span className="fotmob-badge fotmob-badge-live">LIVE</span>
          )}
        </div>
      </div>

      <div className="fotmob-card-content">
        <Timer match={latestMatch} />
      </div>

      <div className="fotmob-card-content">

        {/* スコア表示 */}
        <div className="fotmob-score-display">
          {/* ホームチーム */}
          <div className="fotmob-team">
            <div className="fotmob-team-name">{match.homeTeam.name}</div>
            <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>ホーム</div>
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => updateScore('home', 1)}
                className="fotmob-btn fotmob-btn-primary"
              >
                +1
              </button>
              <button
                onClick={() => updateScore('home', -1)}
                className="fotmob-btn fotmob-btn-secondary"
              >
                -1
              </button>
            </div>
          </div>

          {/* スコア */}
          <div className="text-center">
            <div className="fotmob-score">
              {latestMatch.homeScore} - {latestMatch.awayScore}
            </div>
          </div>

          {/* アウェイチーム */}
          <div className="fotmob-team">
            <div className="fotmob-team-name">{match.awayTeam.name}</div>
            <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>アウェイ</div>
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => updateScore('away', 1)}
                className="fotmob-btn fotmob-btn-primary"
              >
                +1
              </button>
              <button
                onClick={() => updateScore('away', -1)}
                className="fotmob-btn fotmob-btn-secondary"
              >
                -1
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="fotmob-card-content">

        {/* 得点・カード記録 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* 得点記録 */}
          <div className="fotmob-card">
            <div className="fotmob-card-header">
              <h4 className="fotmob-card-title">得点記録</h4>
            </div>
            <div className="fotmob-card-content">
              <div className="mb-4">
                <input
                  type="text"
                  placeholder="得点者名を入力"
                  value={goalScorer}
                  onChange={(e) => setGoalScorer(e.target.value)}
                  className="fotmob-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => addGoal('home')}
                  disabled={!goalScorer.trim()}
                  className="fotmob-btn fotmob-btn-primary disabled:opacity-50"
                >
                  ホーム得点
                </button>
                <button
                  onClick={() => addGoal('away')}
                  disabled={!goalScorer.trim()}
                  className="fotmob-btn fotmob-btn-danger disabled:opacity-50"
                >
                  アウェイ得点
                </button>
              </div>
            </div>
          </div>

          {/* カード記録 */}
          <div className="fotmob-card">
            <div className="fotmob-card-header">
              <h4 className="fotmob-card-title">カード記録</h4>
            </div>
            <div className="fotmob-card-content">
              <div className="flex gap-2 mb-4">
                <input
                  type="text"
                  placeholder="選手名を入力"
                  value={cardPlayer}
                  onChange={(e) => setCardPlayer(e.target.value)}
                  className="fotmob-input flex-1"
                />
                <select
                  value={cardType}
                  onChange={(e) => setCardType(e.target.value as 'yellow' | 'red')}
                  className="fotmob-select"
                  style={{ minWidth: '100px' }}
                >
                  <option value="yellow">YELLOW</option>
                  <option value="red">RED</option>
                </select>
              </div>
              <button
                onClick={() => addCard('home')}
                disabled={!cardPlayer.trim()}
                className={`fotmob-btn w-full disabled:opacity-50 ${
                  cardType === 'yellow' ? 'fotmob-btn-secondary' : 'fotmob-btn-danger'
                }`}
              >
                {cardType === 'yellow' ? 'YELLOWカード' : 'REDカード'}記録
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="fotmob-card-content">
        {/* 試合情報 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* 得点履歴 */}
          <div className="fotmob-card">
            <div className="fotmob-card-header">
              <h4 className="fotmob-card-title">⚽ 得点履歴</h4>
            </div>
            <div className="fotmob-card-content">
              <div className="space-y-3 max-h-40 overflow-y-auto">
                {[...match.homeGoals.map(goal => ({ ...goal, team: 'home' })),
                  ...match.awayGoals.map(goal => ({ ...goal, team: 'away' }))]
                  .sort((a, b) => a.time - b.time)
                  .map(goal => (
                    <div key={goal.id} className="flex justify-between items-center p-2 rounded" style={{ backgroundColor: 'var(--background-hover)' }}>
                      <div className="flex items-center gap-2">
                        <span className="fotmob-badge" style={{ backgroundColor: goal.team === 'home' ? 'var(--accent-green)' : 'var(--accent-blue)' }}>
                          {goal.team === 'home' ? 'H' : 'A'}
                        </span>
                        <span style={{ color: 'var(--text-primary)' }}>{goal.playerName}</span>
                      </div>
                      <span style={{ color: 'var(--text-secondary)' }}>{goal.time}'</span>
                    </div>
                  ))}
                {match.homeGoals.length === 0 && match.awayGoals.length === 0 && (
                  <div className="text-center py-4" style={{ color: 'var(--text-muted)' }}>
                    <span>得点記録なし</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* カード履歴 */}
          <div className="fotmob-card">
            <div className="fotmob-card-header">
              <h4 className="fotmob-card-title">🟨 カード履歴</h4>
            </div>
            <div className="fotmob-card-content">
              <div className="space-y-3 max-h-40 overflow-y-auto">
                {match.cards
                  .sort((a, b) => a.time - b.time)
                  .map(card => (
                    <div key={card.id} className="flex justify-between items-center p-2 rounded" style={{ backgroundColor: 'var(--background-hover)' }}>
                      <div className="flex items-center gap-2">
                        <span className={`w-4 h-4 rounded ${
                          card.type === 'yellow' ? 'bg-yellow-400' : 'bg-red-500'
                        }`} />
                        <span style={{ color: 'var(--text-primary)' }}>{card.playerName}</span>
                      </div>
                      <span style={{ color: 'var(--text-secondary)' }}>{card.time}'</span>
                    </div>
                  ))}
                {match.cards.length === 0 && (
                  <div className="text-center py-4" style={{ color: 'var(--text-muted)' }}>
                    <span>カード記録なし</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 次の対戦情報 */}
      {nextMatch && (
        <div className="fotmob-card-content">
          <div className="fotmob-card">
            <div className="fotmob-card-header" style={{ background: 'var(--accent-blue)' }}>
              <div className="flex items-center justify-between">
                <h4 className="fotmob-card-title flex items-center">
次の対戦
                </h4>
                {currentTournament && (
                  <span className="fotmob-badge fotmob-badge-round">
                    {currentTournament.matches.filter(m => m.status === 'finished').length} / {currentTournament.matches.length}
                  </span>
                )}
              </div>
            </div>
            <div className="fotmob-card-content">
              <div className="fotmob-score-display">
                <div className="fotmob-team">
                  <div className="fotmob-team-name">{nextMatch.homeTeam.name}</div>
                  <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>ホーム</div>
                </div>
                <div className="text-center">
                  <div className="fotmob-vs">VS</div>
                  <div className="fotmob-badge fotmob-badge-round mt-2">
                    第{getMatchRound(nextMatch)}回戦
                  </div>
                </div>
                <div className="fotmob-team">
                  <div className="fotmob-team-name">{nextMatch.awayTeam.name}</div>
                  <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>アウェイ</div>
                </div>
              </div>
              <div className="text-center mt-4">
                <button
                  onClick={goToNextMatch}
                  className="fotmob-btn fotmob-btn-primary"
                >
                  この試合に移動
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 次の対戦がない場合（全試合完了時） */}
      {!nextMatch && currentTournament && (
        <div className="fotmob-card-content">
          <div className="fotmob-card">
            <div className="fotmob-card-header" style={{ background: 'var(--success-color)' }}>
              <h4 className="fotmob-card-title text-center flex items-center justify-center">
                <span className="mr-2">🏆</span>
                すべての試合が完了
              </h4>
            </div>
            <div className="fotmob-card-content text-center">
              <div className="fotmob-badge fotmob-badge-round mb-3">
                {currentTournament.matches.filter(m => m.status === 'finished').length} / {currentTournament.matches.length} 試合完了
              </div>
              <div style={{ color: 'var(--text-secondary)' }}>
                順位表で最終結果をご確認ください
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 試合終了 */}
      <div className="fotmob-card-content text-center">
        {match.status === 'live' && (
          <button
            onClick={finishMatch}
            className="fotmob-btn fotmob-btn-secondary"
            style={{ padding: 'var(--spacing-md) var(--spacing-xl)' }}
          >
            試合終了
          </button>
        )}

        {match.status === 'finished' && (
          <div className="fotmob-badge" style={{ background: 'var(--success-color)', color: 'var(--primary-color)', padding: 'var(--spacing-sm) var(--spacing-lg)' }}>
            試合終了
          </div>
        )}
      </div>
    </div>
  );
}