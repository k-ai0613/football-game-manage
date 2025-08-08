'use client';

import { useState } from 'react';
import { useLeagueData } from '@/hooks/useLeagueData';
import { Team } from '@/types';
import { calculateRoundRobinMatchCount } from '@/lib/storage';

interface TournamentCreatorProps {
  onTournamentCreated?: (tournamentId: string) => void;
}

export default function TournamentCreator({ onTournamentCreated }: TournamentCreatorProps) {
  const { data, addTournament } = useLeagueData();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([]);
  const [rounds, setRounds] = useState(1);
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [isCreating, setIsCreating] = useState(false);

  const selectedTeams = data.teams.filter(team => selectedTeamIds.includes(team.id));
  const expectedMatches = calculateRoundRobinMatchCount(selectedTeams.length, rounds);

  const handleTeamToggle = (teamId: string) => {
    setSelectedTeamIds(prev => 
      prev.includes(teamId) 
        ? prev.filter(id => id !== teamId)
        : [...prev, teamId]
    );
  };

  const handleSelectAll = () => {
    setSelectedTeamIds(data.teams.map(team => team.id));
  };

  const handleClearAll = () => {
    setSelectedTeamIds([]);
  };

  const handleCreate = async () => {
    if (!name.trim() || selectedTeams.length < 2) return;

    setIsCreating(true);
    try {
      const tournamentId = addTournament(
        name.trim(),
        description.trim(),
        selectedTeams,
        rounds,
        true, // enableHalftime
        new Date(startDate)
      );
      
      // Reset form
      setName('');
      setDescription('');
      setSelectedTeamIds([]);
      setRounds(1);
      setStartDate(new Date().toISOString().split('T')[0]);
      
      onTournamentCreated?.(tournamentId);
    } catch (error) {
      console.error('Failed to create tournament:', error);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h3 className="text-xl font-bold text-gray-800 mb-4">
        🏆 新しい大会を作成
      </h3>

      <div className="space-y-4">
        {/* 大会名 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            大会名 *
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="例：春季リーグ戦2024"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={isCreating}
          />
        </div>

        {/* 説明 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            説明
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="大会の詳細や注意事項など"
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={isCreating}
          />
        </div>

        {/* 参加チーム選択 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            参加チーム * （最低2チーム必要）
          </label>
          
          {data.teams.length === 0 ? (
            <p className="text-red-600 text-sm">
              チームが登録されていません。まずチームを登録してください。
            </p>
          ) : (
            <>
              <div className="flex gap-2 mb-3">
                <button
                  onClick={handleSelectAll}
                  className="px-3 py-1 text-xs bg-blue-100 text-blue-800 rounded hover:bg-blue-200"
                  disabled={isCreating}
                >
                  全選択
                </button>
                <button
                  onClick={handleClearAll}
                  className="px-3 py-1 text-xs bg-gray-100 text-gray-800 rounded hover:bg-gray-200"
                  disabled={isCreating}
                >
                  全解除
                </button>
              </div>
              
              <div className="space-y-2 max-h-40 overflow-y-auto border rounded p-3">
                {data.teams.map(team => (
                  <label key={team.id} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={selectedTeamIds.includes(team.id)}
                      onChange={() => handleTeamToggle(team.id)}
                      className="mr-2"
                      disabled={isCreating}
                    />
                    <span className="text-sm">{team.name}</span>
                  </label>
                ))}
              </div>
              
              <p className="text-xs text-gray-500 mt-1">
                選択中: {selectedTeams.length}チーム
              </p>
            </>
          )}
        </div>

        {/* 周回数 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            周回数
          </label>
          <select
            value={rounds}
            onChange={(e) => setRounds(parseInt(e.target.value))}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={isCreating}
          >
            <option value={1}>1周回（通常のリーグ戦）</option>
            <option value={2}>2周回</option>
            <option value={3}>3周回</option>
            <option value={4}>4周回</option>
            <option value={5}>5周回</option>
          </select>
        </div>

        {/* 開始日 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            開始日
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={isCreating}
          />
        </div>

        {/* 試合数情報 */}
        {selectedTeams.length >= 2 && (
          <div className="bg-blue-50 p-4 rounded">
            <h4 className="font-semibold text-blue-800 mb-2">大会情報</h4>
            <div className="text-sm text-blue-700">
              <p>参加チーム: <span className="font-bold">{selectedTeams.length}</span>チーム</p>
              <p>周回数: <span className="font-bold">{rounds}</span>周回</p>
              <p>総試合数: <span className="font-bold">{expectedMatches}</span>試合</p>
            </div>
          </div>
        )}

        {/* 作成ボタン */}
        <button
          onClick={handleCreate}
          disabled={isCreating || !name.trim() || selectedTeams.length < 2}
          className={`w-full py-3 px-4 rounded-md font-medium transition-colors ${
            isCreating || !name.trim() || selectedTeams.length < 2
              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
              : 'bg-blue-600 text-white hover:bg-blue-700'
          }`}
        >
          {isCreating ? (
            <div className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
              作成中...
            </div>
          ) : (
            '大会を作成する'
          )}
        </button>
      </div>
    </div>
  );
}