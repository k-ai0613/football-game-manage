'use client';

import { useState } from 'react';
import { useLeagueData } from '@/hooks/useLeagueData';
import TournamentCreator from '@/components/TournamentCreator';
import TournamentList from '@/components/TournamentList';
import Link from 'next/link';
import { Tournament } from '@/types';

export default function TournamentPage() {
  const { data, isLoaded } = useLeagueData();
  const [showCreator, setShowCreator] = useState(false);
  const [selectedTournament, setSelectedTournament] = useState<Tournament | null>(null);

  const currentTournament = data.currentTournamentId 
    ? data.tournaments.find(t => t.id === data.currentTournamentId)
    : null;

  const handleTournamentCreated = (tournamentId: string) => {
    setShowCreator(false);
  };

  const handleSelectTournament = (tournament: Tournament) => {
    setSelectedTournament(tournament);
  };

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

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-6xl mx-auto">
        <header className="mb-8">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold text-gray-800">
              🏆 大会管理システム
            </h1>
            <Link
              href="/"
              className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
            >
              ← ホームに戻る
            </Link>
          </div>
          <p className="text-gray-600 mt-2">
            大会の作成・管理とリーグ戦の運営を行います
          </p>
        </header>

        {/* 現在の大会情報 */}
        {currentTournament && (
          <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-blue-800">
                  現在の大会: {currentTournament.name}
                </h2>
                <p className="text-blue-600 text-sm">
                  {currentTournament.teams.length}チーム参加 • {currentTournament.rounds}周回 • 
                  {currentTournament.matches.filter(m => m.status === 'finished').length}/{currentTournament.matches.length}試合完了
                </p>
              </div>
              <div className="flex gap-2">
                <Link
                  href="/matches"
                  className="px-3 py-1 bg-blue-500 text-white text-sm rounded hover:bg-blue-600"
                >
                  試合管理
                </Link>
                <Link
                  href="/standings"
                  className="px-3 py-1 bg-green-500 text-white text-sm rounded hover:bg-green-600"
                >
                  順位表
                </Link>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 左側：大会作成/一覧 */}
          <div className="space-y-6">
            {/* 新しい大会作成ボタン */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-gray-800">大会管理</h3>
                <button
                  onClick={() => setShowCreator(!showCreator)}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  {showCreator ? 'キャンセル' : '新しい大会を作成'}
                </button>
              </div>
              
              {showCreator && (
                <TournamentCreator onTournamentCreated={handleTournamentCreated} />
              )}
            </div>

            {/* 大会一覧 */}
            {!showCreator && <TournamentList onSelectTournament={handleSelectTournament} />}
          </div>

          {/* 右側：統計情報 */}
          <div className="space-y-6">
            {/* 全体統計 */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-xl font-bold text-gray-800 mb-4">
                📊 全体統計
              </h3>
              
              <div className="space-y-4">
                <div className="flex justify-between items-center p-3 bg-blue-50 rounded">
                  <span className="text-blue-800 font-medium">登録チーム</span>
                  <span className="text-blue-900 font-bold text-lg">{data.teams.length}</span>
                </div>
                
                <div className="flex justify-between items-center p-3 bg-green-50 rounded">
                  <span className="text-green-800 font-medium">大会数</span>
                  <span className="text-green-900 font-bold text-lg">{data.tournaments.length}</span>
                </div>
                
                <div className="flex justify-between items-center p-3 bg-purple-50 rounded">
                  <span className="text-purple-800 font-medium">開催中大会</span>
                  <span className="text-purple-900 font-bold text-lg">
                    {data.tournaments.filter(t => t.status === 'active').length}
                  </span>
                </div>
                
                <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                  <span className="text-gray-800 font-medium">完了大会</span>
                  <span className="text-gray-900 font-bold text-lg">
                    {data.tournaments.filter(t => t.status === 'completed').length}
                  </span>
                </div>
              </div>
            </div>

            {/* 現在の大会詳細 */}
            {currentTournament && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-xl font-bold text-gray-800 mb-4">
                  🏆 {currentTournament.name}
                </h3>
                
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">ステータス</span>
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      currentTournament.status === 'active' ? 'bg-green-100 text-green-800' :
                      currentTournament.status === 'planning' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {currentTournament.status === 'active' ? '開催中' :
                       currentTournament.status === 'planning' ? '準備中' : '終了'}
                    </span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-gray-600">参加チーム</span>
                    <span className="font-medium">{currentTournament.teams.length}チーム</span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-gray-600">周回数</span>
                    <span className="font-medium">{currentTournament.rounds}周回</span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-gray-600">試合進行</span>
                    <span className="font-medium">
                      {currentTournament.matches.filter(m => m.status === 'finished').length}/
                      {currentTournament.matches.length}
                    </span>
                  </div>

                  {currentTournament.description && (
                    <div className="pt-3 border-t">
                      <p className="text-sm text-gray-600">{currentTournament.description}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* クイックアクション */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">クイックアクション</h3>
              <div className="space-y-2">
                <Link
                  href="/teams"
                  className="block w-full px-4 py-2 text-center bg-blue-100 text-blue-800 rounded hover:bg-blue-200 transition-colors"
                >
                  チーム管理
                </Link>
                <Link
                  href="/matches"
                  className="block w-full px-4 py-2 text-center bg-green-100 text-green-800 rounded hover:bg-green-200 transition-colors"
                >
                  試合管理
                </Link>
                <Link
                  href="/standings"
                  className="block w-full px-4 py-2 text-center bg-purple-100 text-purple-800 rounded hover:bg-purple-200 transition-colors"
                >
                  順位表
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}