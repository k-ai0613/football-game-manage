'use client';

import { useState } from 'react';
import { useLeagueData } from '@/hooks/useLeagueData';

export default function QuickActions() {
  const { data, createMatch, setCurrentMatch } = useLeagueData();
  const [showNewMatch, setShowNewMatch] = useState(false);
  const [homeTeamId, setHomeTeamId] = useState('');
  const [awayTeamId, setAwayTeamId] = useState('');

  const handleCreateMatch = () => {
    if (!homeTeamId || !awayTeamId || homeTeamId === awayTeamId) return;

    const matchId = createMatch(homeTeamId, awayTeamId, new Date().toISOString());
    if (matchId) {
      setCurrentMatch(matchId);
      setShowNewMatch(false);
      setHomeTeamId('');
      setAwayTeamId('');
    }
  };

  const startExistingMatch = (matchId: string) => {
    setCurrentMatch(matchId);
  };

  const availableTeams = data.teams.filter(team => team.id !== homeTeamId && team.id !== awayTeamId);
  const scheduledMatches = data.matches.filter(match => match.status === 'scheduled');

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">クイックアクション</h3>
      
      <div className="space-y-4">
        {/* 新しい試合を開始 */}
        <div>
          <button
            onClick={() => setShowNewMatch(!showNewMatch)}
            className="w-full px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
            disabled={data.teams.length < 2}
          >
            新しい試合を開始
          </button>
          
          {data.teams.length < 2 && (
            <p className="text-xs text-red-500 mt-1">
              試合には最低2チームが必要です
            </p>
          )}
        </div>

        {showNewMatch && data.teams.length >= 2 && (
          <div className="border rounded p-4 space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                ホームチーム
              </label>
              <select
                value={homeTeamId}
                onChange={(e) => setHomeTeamId(e.target.value)}
                className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-500"
              >
                <option value="">選択してください</option>
                {data.teams.map(team => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                アウェイチーム
              </label>
              <select
                value={awayTeamId}
                onChange={(e) => setAwayTeamId(e.target.value)}
                className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-500"
              >
                <option value="">選択してください</option>
                {data.teams
                  .filter(team => team.id !== homeTeamId)
                  .map(team => (
                    <option key={team.id} value={team.id}>
                      {team.name}
                    </option>
                  ))}
              </select>
            </div>

            <div className="flex space-x-2">
              <button
                onClick={handleCreateMatch}
                disabled={!homeTeamId || !awayTeamId}
                className="flex-1 px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50"
              >
                試合開始
              </button>
              <button
                onClick={() => {
                  setShowNewMatch(false);
                  setHomeTeamId('');
                  setAwayTeamId('');
                }}
                className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
              >
                キャンセル
              </button>
            </div>
          </div>
        )}

        {/* 予定されている試合 */}
        {scheduledMatches.length > 0 && (
          <div>
            <h4 className="font-medium text-gray-700 mb-2">予定されている試合</h4>
            <div className="space-y-2">
              {scheduledMatches.slice(0, 3).map(match => (
                <div key={match.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <div className="text-sm">
                    <span className="font-medium">{match.homeTeam.name}</span>
                    <span className="mx-2">vs</span>
                    <span className="font-medium">{match.awayTeam.name}</span>
                  </div>
                  <button
                    onClick={() => startExistingMatch(match.id)}
                    className="px-3 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600"
                  >
                    開始
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* その他のアクション */}
        <div className="border-t pt-4 space-y-2">
          <a
            href="/tournament"
            className="block w-full px-4 py-2 text-center bg-blue-100 text-blue-800 rounded hover:bg-blue-200 transition-colors font-medium"
          >
            ⚽ リーグ戦管理
          </a>
          <a
            href="/teams"
            className="block w-full px-4 py-2 text-center bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
          >
            チーム管理
          </a>
          <a
            href="/standings"
            className="block w-full px-4 py-2 text-center bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
          >
            完全な順位表
          </a>
          <a
            href="/matches"
            className="block w-full px-4 py-2 text-center bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
          >
            試合履歴
          </a>
          <a
            href="/settings"
            className="block w-full px-4 py-2 text-center bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
          >
            設定・データ管理
          </a>
        </div>
      </div>
    </div>
  );
}