'use client';

import { useLeagueData } from '@/hooks/useLeagueData';
import { Tournament } from '@/types';

interface TournamentListProps {
  onSelectTournament?: (tournament: Tournament) => void;
}

export default function TournamentList({ onSelectTournament }: TournamentListProps) {
  const { data, setCurrentTournament, updateTournament } = useLeagueData();

  const getStatusColor = (status: Tournament['status']) => {
    switch (status) {
      case 'planning': return 'bg-yellow-100 text-yellow-800';
      case 'active': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: Tournament['status']) => {
    switch (status) {
      case 'planning': return '準備中';
      case 'active': return '開催中';
      case 'completed': return '終了';
      default: return '不明';
    }
  };

  const handleSelectTournament = (tournament: Tournament) => {
    setCurrentTournament(tournament.id);
    onSelectTournament?.(tournament);
  };

  const handleStartTournament = (tournamentId: string) => {
    updateTournament(tournamentId, { status: 'active' });
  };

  const handleCompleteTournament = (tournamentId: string) => {
    updateTournament(tournamentId, { status: 'completed' });
  };

  if (data.tournaments.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-4">
          📋 大会一覧
        </h3>
        <div className="text-center py-8">
          <div className="text-gray-400 mb-4">
            <svg className="w-16 h-16 mx-auto mb-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zm0 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V8zm0 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1v-2z" clipRule="evenodd" />
            </svg>
          </div>
          <h4 className="text-lg font-semibold text-gray-700 mb-2">
            大会がありません
          </h4>
          <p className="text-gray-500">
            新しい大会を作成してください
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h3 className="text-xl font-bold text-gray-800 mb-4">
        📋 大会一覧
      </h3>

      <div className="space-y-4">
        {data.tournaments.map(tournament => {
          const isCurrentTournament = data.currentTournamentId === tournament.id;
          const completedMatches = tournament.matches.filter(m => m.status === 'finished').length;
          const totalMatches = tournament.matches.length;
          const progress = totalMatches > 0 ? (completedMatches / totalMatches) * 100 : 0;

          return (
            <div
              key={tournament.id}
              className={`border rounded-lg p-4 transition-colors ${
                isCurrentTournament 
                  ? 'border-blue-500 bg-blue-50' 
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-semibold text-gray-800">{tournament.name}</h4>
                    <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(tournament.status)}`}>
                      {getStatusText(tournament.status)}
                    </span>
                    {isCurrentTournament && (
                      <span className="px-2 py-1 text-xs bg-blue-500 text-white rounded-full">
                        現在の大会
                      </span>
                    )}
                  </div>
                  {tournament.description && (
                    <p className="text-sm text-gray-600 mb-2">{tournament.description}</p>
                  )}
                  <div className="text-xs text-gray-500 space-y-1">
                    <p>参加チーム: {tournament.teams.length}チーム</p>
                    <p>周回数: {tournament.rounds}周回</p>
                    <p>試合進行: {completedMatches}/{totalMatches} ({progress.toFixed(0)}%)</p>
                    {tournament.startDate && (
                      <p>開始日: {new Date(tournament.startDate).toLocaleDateString('ja-JP')}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* 進行状況バー */}
              <div className="w-full bg-gray-200 rounded-full h-2 mb-3">
                <div 
                  className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>

              {/* アクションボタン */}
              <div className="flex gap-2">
                {!isCurrentTournament && (
                  <button
                    onClick={() => handleSelectTournament(tournament)}
                    className="px-3 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600"
                  >
                    選択
                  </button>
                )}
                
                {tournament.status === 'planning' && (
                  <button
                    onClick={() => handleStartTournament(tournament.id)}
                    className="px-3 py-1 text-sm bg-green-500 text-white rounded hover:bg-green-600"
                  >
                    開始
                  </button>
                )}
                
                {tournament.status === 'active' && (
                  <button
                    onClick={() => handleCompleteTournament(tournament.id)}
                    className="px-3 py-1 text-sm bg-gray-500 text-white rounded hover:bg-gray-600"
                  >
                    終了
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}