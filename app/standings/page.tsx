'use client';

import { useLeagueData } from '@/hooks/useLeagueData';
import StandingsTable from '@/components/StandingsTable';

export default function StandingsPage() {
  const { data, isLoaded } = useLeagueData();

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
            <div>
              <h1 className="text-3xl font-bold text-gray-800 mb-2">順位表</h1>
              <p className="text-gray-600">リーグの順位と成績一覧</p>
            </div>
            <a
              href="/"
              className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
            >
              ホームに戻る
            </a>
          </div>
        </header>

        <div className="bg-white rounded-lg shadow-md p-6">
          <StandingsTable standings={data.standings} />
        </div>

        {/* 追加統計 */}
        {data.standings.length > 0 && (
          <div className="mt-6 bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4">リーグ統計</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-blue-50 rounded">
                <div className="text-2xl font-bold text-blue-600">
                  {data.matches.filter(m => m.status === 'finished').length}
                </div>
                <div className="text-sm text-blue-700">完了試合数</div>
              </div>
              <div className="text-center p-4 bg-green-50 rounded">
                <div className="text-2xl font-bold text-green-600">
                  {data.standings.reduce((sum, s) => sum + s.goalsFor, 0)}
                </div>
                <div className="text-sm text-green-700">総得点数</div>
              </div>
              <div className="text-center p-4 bg-yellow-50 rounded">
                <div className="text-2xl font-bold text-yellow-600">
                  {Math.round(data.standings.reduce((sum, s) => sum + s.goalsFor, 0) / 
                    Math.max(data.matches.filter(m => m.status === 'finished').length, 1) * 10) / 10}
                </div>
                <div className="text-sm text-yellow-700">1試合平均得点</div>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded">
                <div className="text-2xl font-bold text-purple-600">
                  {data.matches.reduce((sum, match) => sum + match.cards.length, 0)}
                </div>
                <div className="text-sm text-purple-700">総カード数</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}