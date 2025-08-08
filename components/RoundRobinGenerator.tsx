'use client';

import { useState } from 'react';
import { useLeagueData } from '@/hooks/useLeagueData';

export default function RoundRobinGenerator() {
  const { data, generateRoundRobin, getRoundRobinMatchCount } = useLeagueData();
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [rounds, setRounds] = useState(1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [message, setMessage] = useState('');

  const handleGenerate = async () => {
    if (data.teams.length < 2) {
      setMessage('最低2チーム必要です。チームを追加してください。');
      return;
    }

    setIsGenerating(true);
    setMessage('');

    try {
      const matchCount = generateRoundRobin(rounds, new Date(startDate));
      setMessage(`${matchCount}試合のリーグ戦（${rounds}周回）を生成しました！`);
    } catch (error) {
      console.error('Failed to generate round robin:', error);
      setMessage('試合生成中にエラーが発生しました。');
    } finally {
      setIsGenerating(false);
    }
  };

  const expectedMatches = getRoundRobinMatchCount(rounds);
  const existingMatches = data.matches.length;

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h3 className="text-xl font-bold text-gray-800 mb-4">
        ⚽ リーグ戦（総当たり戦）の自動生成
      </h3>

      <div className="space-y-4">
        {/* チーム情報 */}
        <div className="bg-gray-50 p-4 rounded">
          <h4 className="font-semibold text-gray-700 mb-2">現在のチーム</h4>
          <div className="text-sm text-gray-600">
            <p>登録チーム数: <span className="font-bold">{data.teams.length}</span></p>
            {data.teams.length > 0 && (
              <div className="mt-2">
                <p className="mb-1">チーム一覧:</p>
                <div className="flex flex-wrap gap-2">
                  {data.teams.map(team => (
                    <span key={team.id} className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                      {team.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 試合数情報 */}
        {data.teams.length >= 2 && (
          <div className="bg-blue-50 p-4 rounded">
            <h4 className="font-semibold text-blue-800 mb-2">リーグ戦の情報</h4>
            <div className="text-sm text-blue-700">
              <p>周回数: <span className="font-bold">{rounds}</span>周回</p>
              <p>1周回あたりの試合数: <span className="font-bold">{getRoundRobinMatchCount(1)}</span>試合</p>
              <p>生成される総試合数: <span className="font-bold">{expectedMatches}</span>試合</p>
              <p>現在の試合数: <span className="font-bold">{existingMatches}</span>試合</p>
              {existingMatches > 0 && (
                <p className="text-orange-600 mt-1">
                  ※ 既存の試合に追加で生成されます
                </p>
              )}
            </div>
          </div>
        )}

        {/* 周回数設定 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            周回数
          </label>
          <select
            value={rounds}
            onChange={(e) => setRounds(parseInt(e.target.value))}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={isGenerating}
          >
            <option value={1}>1周回（通常のリーグ戦）</option>
            <option value={2}>2周回</option>
            <option value={3}>3周回</option>
            <option value={4}>4周回</option>
            <option value={5}>5周回</option>
          </select>
          <p className="text-xs text-gray-500 mt-1">
            {rounds >= 2 && "偶数周回ではホーム・アウェイが入れ替わります"}
            {rounds === 1 && "各チーム同士が1回ずつ対戦します"}
          </p>
        </div>

        {/* 開始日設定 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            試合開始日
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={isGenerating}
          />
          <p className="text-xs text-gray-500 mt-1">
            各試合は1日ずつ間隔をあけて設定されます
          </p>
        </div>

        {/* 生成ボタン */}
        <button
          onClick={handleGenerate}
          disabled={isGenerating || data.teams.length < 2}
          className={`w-full py-3 px-4 rounded-md font-medium transition-colors ${
            isGenerating || data.teams.length < 2
              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
              : 'bg-blue-600 text-white hover:bg-blue-700'
          }`}
        >
          {isGenerating ? (
            <div className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
              生成中...
            </div>
          ) : (
            'リーグ戦を生成する'
          )}
        </button>

        {/* メッセージ */}
        {message && (
          <div className={`p-3 rounded ${
            message.includes('エラー')
              ? 'bg-red-100 text-red-700'
              : 'bg-green-100 text-green-700'
          }`}>
            {message}
          </div>
        )}

        {/* 注意事項 */}
        <div className="bg-yellow-50 p-4 rounded border border-yellow-200">
          <h5 className="font-semibold text-yellow-800 mb-2">⚠️ 注意事項</h5>
          <ul className="text-sm text-yellow-700 space-y-1">
            <li>• 最低2チーム必要です</li>
            <li>• 既存の試合は削除されません（追加生成）</li>
            <li>• 複数周回では偶数周回でホーム・アウェイが入れ替わります</li>
            <li>• 各試合の日程は1日ずつ間隔をあけて自動設定されます</li>
            <li>• 生成後は個別に試合を編集・削除できます</li>
          </ul>
        </div>
      </div>
    </div>
  );
}