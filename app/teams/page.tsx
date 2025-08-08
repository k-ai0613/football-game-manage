'use client';

import { useState } from 'react';
import { useLeagueData } from '@/hooks/useLeagueData';
import { Team } from '@/types';

export default function TeamsPage() {
  const { data, isLoaded, addTeam, updateTeam, deleteTeam, addPlayer } = useLeagueData();
  const [showAddTeam, setShowAddTeam] = useState(false);
  const [showAddPlayer, setShowAddPlayer] = useState<string | null>(null);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [teamName, setTeamName] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [playerNumber, setPlayerNumber] = useState('');
  const [playerPosition, setPlayerPosition] = useState('');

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

  const handleAddTeam = () => {
    if (!teamName.trim()) return;
    
    addTeam({ name: teamName.trim() });
    setTeamName('');
    setShowAddTeam(false);
  };

  const handleUpdateTeam = () => {
    if (!editingTeam || !teamName.trim()) return;
    
    updateTeam(editingTeam.id, { name: teamName.trim() });
    setEditingTeam(null);
    setTeamName('');
  };

  const handleDeleteTeam = (teamId: string) => {
    if (confirm('このチームを削除しますか？関連する選手データと試合データも削除されます。')) {
      deleteTeam(teamId);
    }
  };

  const handleAddPlayer = (teamId: string) => {
    if (!playerName.trim() || !playerNumber.trim()) return;

    // Check if player number already exists in this team
    const existingPlayer = data.players.find(
      p => p.teamId === teamId && p.number === parseInt(playerNumber)
    );
    
    if (existingPlayer) {
      alert('この背番号は既に使用されています');
      return;
    }

    addPlayer({
      name: playerName.trim(),
      number: parseInt(playerNumber),
      teamId,
      position: playerPosition.trim() || 'フィールドプレーヤー',
    });

    setPlayerName('');
    setPlayerNumber('');
    setPlayerPosition('');
    setShowAddPlayer(null);
  };

  const startEditTeam = (team: Team) => {
    setEditingTeam(team);
    setTeamName(team.name);
    setShowAddTeam(true);
  };

  const getTeamPlayers = (teamId: string) => {
    return data.players
      .filter(player => player.teamId === teamId)
      .sort((a, b) => a.number - b.number);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-6xl mx-auto">
        <header className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 mb-2">チーム管理</h1>
              <p className="text-gray-600">チームと選手の登録・管理</p>
            </div>
            <a
              href="/"
              className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
            >
              ホームに戻る
            </a>
          </div>
        </header>

        {/* チーム追加 */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">チーム一覧</h2>
            <button
              onClick={() => {
                setShowAddTeam(!showAddTeam);
                setEditingTeam(null);
                setTeamName('');
              }}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
            >
              {showAddTeam ? 'キャンセル' : '新規チーム追加'}
            </button>
          </div>

          {showAddTeam && (
            <div className="border rounded p-4 mb-6 bg-gray-50">
              <div className="flex gap-4 items-end">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    チーム名
                  </label>
                  <input
                    type="text"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-500"
                    placeholder="チーム名を入力"
                    onKeyPress={(e) => e.key === 'Enter' && (editingTeam ? handleUpdateTeam() : handleAddTeam())}
                  />
                </div>
                <button
                  onClick={editingTeam ? handleUpdateTeam : handleAddTeam}
                  disabled={!teamName.trim()}
                  className="px-6 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50"
                >
                  {editingTeam ? '更新' : '追加'}
                </button>
              </div>
            </div>
          )}

          {/* チーム一覧 */}
          {data.teams.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <div className="text-4xl mb-4">⚽</div>
              <p className="text-lg mb-2">まだチームが登録されていません</p>
              <p className="text-sm">新規チーム追加ボタンからチームを追加してください</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {data.teams.map(team => (
                <div key={team.id} className="border rounded-lg p-4 bg-white">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-800">
                      {team.name}
                    </h3>
                    <div className="space-x-2">
                      <button
                        onClick={() => startEditTeam(team)}
                        className="px-3 py-1 bg-yellow-500 text-white text-sm rounded hover:bg-yellow-600"
                      >
                        編集
                      </button>
                      <button
                        onClick={() => handleDeleteTeam(team.id)}
                        className="px-3 py-1 bg-red-500 text-white text-sm rounded hover:bg-red-600"
                      >
                        削除
                      </button>
                    </div>
                  </div>

                  {/* 選手一覧 */}
                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium text-gray-700">選手一覧</h4>
                      <button
                        onClick={() => setShowAddPlayer(showAddPlayer === team.id ? null : team.id)}
                        className="px-2 py-1 bg-green-500 text-white text-xs rounded hover:bg-green-600"
                      >
                        {showAddPlayer === team.id ? 'キャンセル' : '選手追加'}
                      </button>
                    </div>

                    {showAddPlayer === team.id && (
                      <div className="border rounded p-3 mb-3 bg-gray-50">
                        <div className="grid grid-cols-2 gap-2 mb-2">
                          <input
                            type="text"
                            placeholder="選手名"
                            value={playerName}
                            onChange={(e) => setPlayerName(e.target.value)}
                            className="px-2 py-1 border rounded text-sm"
                          />
                          <input
                            type="number"
                            placeholder="背番号"
                            value={playerNumber}
                            onChange={(e) => setPlayerNumber(e.target.value)}
                            className="px-2 py-1 border rounded text-sm"
                            min="1"
                            max="99"
                          />
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="ポジション (任意)"
                            value={playerPosition}
                            onChange={(e) => setPlayerPosition(e.target.value)}
                            className="flex-1 px-2 py-1 border rounded text-sm"
                          />
                          <button
                            onClick={() => handleAddPlayer(team.id)}
                            disabled={!playerName.trim() || !playerNumber.trim()}
                            className="px-3 py-1 bg-green-500 text-white text-xs rounded hover:bg-green-600 disabled:opacity-50"
                          >
                            追加
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {getTeamPlayers(team.id).map(player => (
                        <div key={player.id} className="flex items-center justify-between text-sm p-2 bg-gray-50 rounded">
                          <div className="flex items-center space-x-2">
                            <span className="font-mono font-bold text-blue-600 min-w-[2rem]">
                              #{player.number}
                            </span>
                            <span className="font-medium">{player.name}</span>
                            <span className="text-gray-500">({player.position})</span>
                          </div>
                        </div>
                      ))}
                      {getTeamPlayers(team.id).length === 0 && (
                        <p className="text-gray-500 text-center py-2 text-sm">
                          選手が登録されていません
                        </p>
                      )}
                    </div>
                  </div>

                  {/* チーム統計 */}
                  <div className="text-sm text-gray-600 border-t pt-2">
                    <div className="flex justify-between">
                      <span>登録選手数:</span>
                      <span className="font-medium">{getTeamPlayers(team.id).length}名</span>
                    </div>
                    <div className="flex justify-between">
                      <span>試合出場数:</span>
                      <span className="font-medium">
                        {data.matches.filter(m => 
                          (m.homeTeamId === team.id || m.awayTeamId === team.id) && 
                          m.status === 'finished'
                        ).length}試合
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 統計情報 */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">リーグ統計</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded">
              <div className="text-2xl font-bold text-blue-600">{data.teams.length}</div>
              <div className="text-sm text-blue-700">登録チーム数</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded">
              <div className="text-2xl font-bold text-green-600">{data.players.length}</div>
              <div className="text-sm text-green-700">登録選手数</div>
            </div>
            <div className="text-center p-4 bg-yellow-50 rounded">
              <div className="text-2xl font-bold text-yellow-600">
                {data.matches.filter(m => m.status === 'finished').length}
              </div>
              <div className="text-sm text-yellow-700">完了試合数</div>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded">
              <div className="text-2xl font-bold text-purple-600">
                {data.matches.filter(m => m.status === 'scheduled').length}
              </div>
              <div className="text-sm text-purple-700">予定試合数</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}