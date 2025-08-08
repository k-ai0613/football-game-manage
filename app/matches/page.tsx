'use client';

import { useState } from 'react';
import { useLeagueData } from '@/hooks/useLeagueData';
import { Match } from '@/types';

export default function MatchesPage() {
  const { data, isLoaded, setCurrentMatch } = useLeagueData();
  const [filter, setFilter] = useState<'all' | 'scheduled' | 'live' | 'finished'>('all');
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">データを読み込み中...</p>
        </div>
      </div>
    );
  }

  const filteredMatches = data.matches.filter(match => {
    if (filter === 'all') return true;
    return match.status === filter;
  }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const getStatusBadge = (status: string) => {
    const badges = {
      scheduled: 'bg-blue-100 text-blue-800',
      live: 'bg-green-100 text-green-800',
      finished: 'bg-gray-100 text-gray-800'
    };
    const texts = {
      scheduled: '予定',
      live: '進行中',
      finished: '終了'
    };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${badges[status as keyof typeof badges]}`}>
        {texts[status as keyof typeof texts]}
      </span>
    );
  };

  const handleStartMatch = (matchId: string) => {
    setCurrentMatch(matchId);
  };

  const showMatchDetails = (match: Match) => {
    setSelectedMatch(match);
  };

  const closeMatchDetails = () => {
    setSelectedMatch(null);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-6xl mx-auto">
        <header className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 mb-2">試合履歴</h1>
              <p className="text-gray-600">全ての試合結果と詳細情報</p>
            </div>
            <a
              href="/"
              className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
            >
              ホームに戻る
            </a>
          </div>
        </header>

        {/* フィルター */}
        <div className="bg-white rounded-lg shadow-md p-4 mb-6">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded transition-colors ${
                filter === 'all' ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              すべて ({data.matches.length})
            </button>
            <button
              onClick={() => setFilter('scheduled')}
              className={`px-4 py-2 rounded transition-colors ${
                filter === 'scheduled' ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              予定 ({data.matches.filter(m => m.status === 'scheduled').length})
            </button>
            <button
              onClick={() => setFilter('live')}
              className={`px-4 py-2 rounded transition-colors ${
                filter === 'live' ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              進行中 ({data.matches.filter(m => m.status === 'live').length})
            </button>
            <button
              onClick={() => setFilter('finished')}
              className={`px-4 py-2 rounded transition-colors ${
                filter === 'finished' ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              終了 ({data.matches.filter(m => m.status === 'finished').length})
            </button>
          </div>
        </div>

        {/* 試合一覧 */}
        <div className="bg-white rounded-lg shadow-md">
          {filteredMatches.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <div className="text-4xl mb-4">⚽</div>
              <p className="text-lg mb-2">
                {filter === 'all' ? '試合データがありません' : `${filter === 'scheduled' ? '予定された' : filter === 'live' ? '進行中の' : '終了した'}試合がありません`}
              </p>
              <p className="text-sm">新しい試合を作成してください</p>
            </div>
          ) : (
            <div className="divide-y">
              {filteredMatches.map(match => (
                <div key={match.id} className="p-6 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-4 mb-2">
                        <div className="text-lg font-semibold">
                          {match.homeTeam.name}
                        </div>
                        <div className="text-2xl font-bold text-gray-600">
                          {match.status === 'scheduled' ? 'vs' : `${match.homeScore} - ${match.awayScore}`}
                        </div>
                        <div className="text-lg font-semibold">
                          {match.awayTeam.name}
                        </div>
                        <div>
                          {getStatusBadge(match.status)}
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-4 text-sm text-gray-600">
                        <span>
                          📅 {new Date(match.date).toLocaleDateString('ja-JP')}
                        </span>
                        {match.status !== 'scheduled' && (
                          <>
                            <span>⏱️ {Math.floor(match.timer.currentTime / 60)}:{(match.timer.currentTime % 60).toString().padStart(2, '0')}</span>
                            <span>🎯 得点: {match.homeGoals.length + match.awayGoals.length}</span>
                            <span>📋 カード: {match.cards.length}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex space-x-2">
                      <button
                        onClick={() => showMatchDetails(match)}
                        className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
                      >
                        詳細
                      </button>
                      {match.status === 'scheduled' && (
                        <button
                          onClick={() => handleStartMatch(match.id)}
                          className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
                        >
                          開始
                        </button>
                      )}
                      {match.status === 'live' && (
                        <button
                          onClick={() => handleStartMatch(match.id)}
                          className="px-4 py-2 bg-yellow-500 text-white rounded hover:bg-yellow-600"
                        >
                          再開
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 試合詳細モーダル */}
        {selectedMatch && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg max-w-2xl w-full max-h-[80vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold">試合詳細</h2>
                  <button
                    onClick={closeMatchDetails}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    ✕
                  </button>
                </div>

                <div className="space-y-6">
                  {/* 試合情報 */}
                  <div className="text-center">
                    <div className="flex items-center justify-center space-x-4 mb-4">
                      <div className="text-xl font-semibold">{selectedMatch.homeTeam.name}</div>
                      <div className="text-3xl font-bold text-gray-600">
                        {selectedMatch.status === 'scheduled' ? 'vs' : `${selectedMatch.homeScore} - ${selectedMatch.awayScore}`}
                      </div>
                      <div className="text-xl font-semibold">{selectedMatch.awayTeam.name}</div>
                    </div>
                    <div className="flex items-center justify-center space-x-4 text-sm text-gray-600">
                      <span>📅 {new Date(selectedMatch.date).toLocaleDateString('ja-JP')}</span>
                      {getStatusBadge(selectedMatch.status)}
                      {selectedMatch.status !== 'scheduled' && (
                        <span>⏱️ {Math.floor(selectedMatch.timer.currentTime / 60)}:{(selectedMatch.timer.currentTime % 60).toString().padStart(2, '0')}</span>
                      )}
                    </div>
                  </div>

                  {/* 得点詳細 */}
                  {selectedMatch.status !== 'scheduled' && (selectedMatch.homeGoals.length > 0 || selectedMatch.awayGoals.length > 0) && (
                    <div>
                      <h3 className="font-semibold mb-3">得点記録</h3>
                      <div className="space-y-2">
                        {[...selectedMatch.homeGoals.map(goal => ({ ...goal, team: selectedMatch.homeTeam.name })),
                          ...selectedMatch.awayGoals.map(goal => ({ ...goal, team: selectedMatch.awayTeam.name }))]
                          .sort((a, b) => a.time - b.time)
                          .map(goal => (
                            <div key={goal.id} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                              <div className="flex items-center space-x-2">
                                <span className="font-medium">{goal.playerName}</span>
                                <span className="text-sm text-gray-600">({goal.team})</span>
                              </div>
                              <span className="text-sm text-gray-500">{goal.time}'</span>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* カード詳細 */}
                  {selectedMatch.cards.length > 0 && (
                    <div>
                      <h3 className="font-semibold mb-3">カード記録</h3>
                      <div className="space-y-2">
                        {selectedMatch.cards
                          .sort((a, b) => a.time - b.time)
                          .map(card => (
                            <div key={card.id} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                              <div className="flex items-center space-x-2">
                                <div className={`w-4 h-4 rounded ${
                                  card.type === 'yellow' ? 'bg-yellow-400' : 'bg-red-500'
                                }`} />
                                <span className="font-medium">{card.playerName}</span>
                                {card.reason && (
                                  <span className="text-sm text-gray-600">({card.reason})</span>
                                )}
                              </div>
                              <span className="text-sm text-gray-500">{card.time}'</span>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}

                  {selectedMatch.status === 'scheduled' && (
                    <div className="text-center text-gray-500">
                      <p>試合が開始されていません</p>
                    </div>
                  )}
                </div>

                <div className="mt-6 flex justify-end">
                  <button
                    onClick={closeMatchDetails}
                    className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
                  >
                    閉じる
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}