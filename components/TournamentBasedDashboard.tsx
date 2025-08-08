'use client';

import { useState } from 'react';
import { useLeagueData } from '@/hooks/useLeagueData';
import { Team, Tournament, Match } from '@/types';
import Scoreboard from './Scoreboard';
import StandingsTable from './StandingsTable';
import { calculateRoundRobinMatchCount, createTournament } from '@/lib/storage';

export default function TournamentBasedDashboard() {
  const { 
    data, 
    isLoaded,
    addTeam, 
    addTournament, 
    setCurrentTournament,
    setCurrentMatch,
    updateTournamentMatch,
    updateTournament,
    deleteTournament
  } = useLeagueData();

  // States
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [editingTournament, setEditingTournament] = useState<Tournament | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    rounds: 1,
    enableHalftime: true,  // デフォルトで後半機能ON
    teams: ['', '']  // 最低2チーム
  });
  const [editFormData, setEditFormData] = useState({
    name: '',
    description: '',
    rounds: 1,
    enableHalftime: true,
    selectedTeamIds: [] as string[],
    newTeams: [] as string[]
  });

  // Current tournament and match
  const currentTournament = data.currentTournamentId 
    ? data.tournaments.find(t => t.id === data.currentTournamentId)
    : null;
  
  const currentMatch = data.currentMatchId && currentTournament
    ? currentTournament.matches.find(m => m.id === data.currentMatchId)
    : null;

  // Add team input to form
  const addTeamInput = () => {
    setFormData(prev => ({
      ...prev,
      teams: [...prev.teams, '']
    }));
  };

  // Remove team input from form
  const removeTeamInput = (index: number) => {
    if (formData.teams.length <= 2) return; // 最低2チーム必要
    setFormData(prev => ({
      ...prev,
      teams: prev.teams.filter((_, i) => i !== index)
    }));
  };

  // Update team name in form
  const updateTeamName = (index: number, name: string) => {
    setFormData(prev => ({
      ...prev,
      teams: prev.teams.map((team, i) => i === index ? name : team)
    }));
  };

  // Create tournament with teams
  const handleCreateTournament = async () => {
    const { name, description, rounds, enableHalftime, teams } = formData;
    
    // Validation
    const validTeams = teams.filter(team => team.trim());
    if (!name.trim() || validTeams.length < 2) return;

    try {
      // Create teams first
      const tournamentTeams: Team[] = [];
      for (const teamName of validTeams) {
        // Check if team already exists
        let existingTeam = data.teams.find(t => t.name === teamName.trim());
        
        if (!existingTeam) {
          // Create new team
          addTeam({ name: teamName.trim() });
          // Create temporary team object for tournament
          existingTeam = {
            id: crypto.randomUUID(),
            name: teamName.trim()
          };
        }
        
        tournamentTeams.push(existingTeam);
      }

      // Create tournament
      const tournamentId = addTournament(
        name.trim(),
        description.trim() || `${validTeams.length}チーム ${rounds}周回のリーグ戦`,
        tournamentTeams,
        rounds,
        enableHalftime,
        new Date()
      );

      // Reset form
      setFormData({
        name: '',
        description: '',
        rounds: 1,
        enableHalftime: true,
        teams: ['', '']
      });
      setShowCreateForm(false);

    } catch (error) {
      console.error('Failed to create tournament:', error);
    }
  };

  // Select tournament
  const handleSelectTournament = (tournament: Tournament) => {
    setCurrentTournament(tournament.id);
  };

  // Start match
  const handleStartMatch = (match: Match) => {
    setCurrentMatch(match.id);
  };

  // Quick result update
  const handleQuickResult = (matchId: string, homeScore: number, awayScore: number) => {
    if (!currentTournament) return;
    
    updateTournamentMatch(currentTournament.id, matchId, {
      homeScore,
      awayScore,
      status: 'finished'
    });
  };

  // Start/Complete tournament
  const handleStartTournament = (tournamentId: string) => {
    updateTournament(tournamentId, { status: 'active' });
  };

  const handleCompleteTournament = (tournamentId: string) => {
    updateTournament(tournamentId, { status: 'completed' });
  };

  const handleDeleteTournament = (tournamentId: string) => {
    if (window.confirm('この大会を削除してもよろしいですか？この操作は取り消せません。')) {
      deleteTournament(tournamentId);
    }
  };

  const handleEditTournament = (tournament: Tournament) => {
    setEditingTournament(tournament);
    setEditFormData({
      name: tournament.name,
      description: tournament.description || '',
      rounds: tournament.rounds,
      enableHalftime: tournament.enableHalftime,
      selectedTeamIds: tournament.teams.map(t => t.id),
      newTeams: []
    });
    setShowEditForm(true);
  };

  const handleSaveEdit = async () => {
    if (!editingTournament || !editFormData.name.trim()) return;

    try {
      // 新しいチームを作成
      const newlyCreatedTeams: Team[] = [];
      for (const teamName of editFormData.newTeams) {
        if (teamName.trim()) {
          addTeam({ name: teamName.trim() });
          // 作成されたチームを取得
          const createdTeam = data.teams.find(t => t.name === teamName.trim()) || {
            id: crypto.randomUUID(),
            name: teamName.trim()
          };
          newlyCreatedTeams.push(createdTeam);
        }
      }

      // 既存チームと新チームを組み合わせ
      const existingSelectedTeams = data.teams.filter(team => editFormData.selectedTeamIds.includes(team.id));
      const allSelectedTeams = [...existingSelectedTeams, ...newlyCreatedTeams];

      if (allSelectedTeams.length < 2) {
        alert('最低2チーム必要です');
        return;
      }

      // 大会を更新（新しい試合を生成）
      const updatedTournament = createTournament(
        editFormData.name.trim(),
        editFormData.description.trim(),
        allSelectedTeams,
        editFormData.rounds,
        editFormData.enableHalftime
      );

      // IDを保持して既存の大会を更新
      updateTournament(editingTournament.id, {
        ...updatedTournament,
        id: editingTournament.id,
        createdAt: editingTournament.createdAt,
        status: editingTournament.status
      });

      // フォームをリセット
      setShowEditForm(false);
      setEditingTournament(null);
      setEditFormData({
        name: '',
        description: '',
        rounds: 1,
        enableHalftime: true,
        selectedTeamIds: [],
        newTeams: []
      });
    } catch (error) {
      console.error('Failed to update tournament:', error);
    }
  };

  const handleAddNewTeamToEdit = () => {
    setEditFormData(prev => ({
      ...prev,
      newTeams: [...prev.newTeams, '']
    }));
  };

  const handleRemoveNewTeamFromEdit = (index: number) => {
    setEditFormData(prev => ({
      ...prev,
      newTeams: prev.newTeams.filter((_, i) => i !== index)
    }));
  };

  const handleUpdateNewTeamInEdit = (index: number, value: string) => {
    setEditFormData(prev => ({
      ...prev,
      newTeams: prev.newTeams.map((team, i) => i === index ? value : team)
    }));
  };

  const handleToggleTeamInEdit = (teamId: string) => {
    setEditFormData(prev => ({
      ...prev,
      selectedTeamIds: prev.selectedTeamIds.includes(teamId)
        ? prev.selectedTeamIds.filter(id => id !== teamId)
        : [...prev.selectedTeamIds, teamId]
    }));
  };

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--background-dark)' }}>
        <div className="animate-spin rounded-full h-32 w-32 border-b-2" style={{ borderColor: 'var(--accent-green)' }}></div>
      </div>
    );
  }

  const validTeamCount = formData.teams.filter(team => team.trim()).length;

  return (
    <div className="min-h-screen p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <header className="fotmob-card fotmob-animate mb-6">
          <div className="fotmob-card-header">
            <h1 className="fotmob-card-title cool-title" style={{ fontSize: 'var(--font-size-4xl)' }}>
              大会管理システム
            </h1>
          </div>
          <div className="fotmob-card-content">
            <p className="cool-subtitle" style={{ color: 'var(--text-secondary)' }}>
              大会ごとに個別作成・管理
            </p>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left: Tournament List & Creation */}
          <div className="lg:col-span-1 space-y-6">
            {/* Create New Tournament */}
            <div className="fotmob-card">
              <div className="fotmob-card-header">
                <div className="flex items-center justify-between">
                  <h3 className="fotmob-card-title">新しい大会</h3>
                  <button
                    onClick={() => setShowCreateForm(!showCreateForm)}
                    className="fotmob-btn fotmob-btn-primary"
                  >
                    {showCreateForm ? '閉じる' : '作成'}
                  </button>
                </div>
              </div>

              {showCreateForm && (
                <div className="fotmob-card-content">
                  <div className="space-y-4">
                  {/* Tournament Name */}
                    <input
                      type="text"
                      placeholder="大会名"
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      className="fotmob-input"
                    />

                  {/* Description */}
                    <textarea
                      placeholder="説明（任意）"
                      value={formData.description}
                      onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                      rows={2}
                      className="fotmob-input"
                    />

                  {/* Rounds */}
                  <select
                    value={formData.rounds}
                    onChange={(e) => setFormData(prev => ({ ...prev, rounds: parseInt(e.target.value) }))}
                    className="fotmob-input"
                  >
                    <option value={1}>1周回</option>
                    <option value={2}>2周回</option>
                    <option value={3}>3周回</option>
                  </select>

                  {/* Halftime Setting */}
                  <div className="p-3 rounded" style={{ backgroundColor: 'var(--background-hover)' }}>
                    <label className="flex items-center text-sm">
                      <input
                        type="checkbox"
                        checked={formData.enableHalftime}
                        onChange={(e) => setFormData(prev => ({ ...prev, enableHalftime: e.target.checked }))}
                        className="mr-2"
                      />
                      <span className="font-medium">後半機能を有効にする</span>
                    </label>
                    <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                      {formData.enableHalftime 
                        ? '✓ 前半/後半の切り替えボタンが表示されます' 
                        : '✗ 後半切り替えボタンは表示されません（1ピリオド制）'
                      }
                    </p>
                  </div>

                  {/* Teams */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>参加チーム</label>
                      <button
                        onClick={addTeamInput}
                        className="fotmob-btn"
                        style={{ background: 'var(--success-color)', color: 'var(--primary-color)', fontSize: 'var(--font-size-xs)', padding: 'var(--spacing-xs) var(--spacing-sm)' }}
                      >
                        +
                      </button>
                    </div>
                    
                    <div className="space-y-2">
                      {formData.teams.map((team, index) => (
                        <div key={index} className="flex gap-2">
                          <input
                            type="text"
                            placeholder={`チーム${index + 1}`}
                            value={team}
                            onChange={(e) => updateTeamName(index, e.target.value)}
                            className="fotmob-input flex-1"
                            style={{ fontSize: 'var(--font-size-sm)' }}
                          />
                          {formData.teams.length > 2 && (
                            <button
                              onClick={() => removeTeamInput(index)}
                              className="fotmob-btn"
                              style={{ color: 'var(--danger-color)', background: 'transparent', border: 'none', fontSize: 'var(--font-size-sm)', padding: 'var(--spacing-xs)' }}
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Preview */}
                  {validTeamCount >= 2 && (
                    <div className="p-3 rounded" style={{ backgroundColor: 'rgba(9, 132, 227, 0.1)', fontSize: 'var(--font-size-sm)' }}>
                      <div style={{ color: 'var(--accent-blue)' }}>
                        <div><strong>チーム数:</strong> {validTeamCount}</div>
                        <div><strong>試合数:</strong> {calculateRoundRobinMatchCount(validTeamCount, formData.rounds)}</div>
                        <div><strong>予想時間:</strong> {Math.round(calculateRoundRobinMatchCount(validTeamCount, formData.rounds) * 10 / 60)}時間</div>
                      </div>
                    </div>
                  )}

                    {/* Create Button */}
                    <button
                      onClick={handleCreateTournament}
                      disabled={!formData.name.trim() || validTeamCount < 2}
                      className="fotmob-btn fotmob-btn-primary w-full disabled:opacity-50"
                    >
                      大会を作成
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Edit Tournament Form */}
            {showEditForm && editingTournament && (
              <div className="fotmob-card">
                <div className="fotmob-card-header">
                  <div className="flex items-center justify-between">
                    <h3 className="fotmob-card-title">大会を編集</h3>
                    <button
                      onClick={() => setShowEditForm(false)}
                      className="fotmob-btn fotmob-btn-secondary"
                    >
                      キャンセル
                    </button>
                  </div>
                </div>

                <div className="fotmob-card-content">
                  <div className="space-y-4">
                    {/* Tournament Name */}
                    <input
                      type="text"
                      placeholder="大会名"
                      value={editFormData.name}
                      onChange={(e) => setEditFormData(prev => ({ ...prev, name: e.target.value }))}
                      className="fotmob-input"
                    />

                  {/* Description */}
                    <textarea
                      placeholder="説明（任意）"
                      value={editFormData.description}
                      onChange={(e) => setEditFormData(prev => ({ ...prev, description: e.target.value }))}
                      rows={2}
                      className="fotmob-input"
                    />

                  {/* Rounds */}
                    <select
                      value={editFormData.rounds}
                      onChange={(e) => setEditFormData(prev => ({ ...prev, rounds: parseInt(e.target.value) }))}
                      className="fotmob-input"
                    >
                    <option value={1}>1周回</option>
                    <option value={2}>2周回</option>
                    <option value={3}>3周回</option>
                  </select>

                  {/* Halftime Setting */}
                  <div className="p-3 rounded" style={{ backgroundColor: 'var(--background-hover)' }}>
                    <label className="flex items-center text-sm">
                      <input
                        type="checkbox"
                        checked={editFormData.enableHalftime}
                        onChange={(e) => setEditFormData(prev => ({ ...prev, enableHalftime: e.target.checked }))}
                        className="mr-2"
                      />
                      <span className="font-medium">後半機能を有効にする</span>
                    </label>
                  </div>

                  {/* Existing Teams */}
                  <div>
                    <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>参加チーム</label>
                    <div className="space-y-2 max-h-40 overflow-y-auto border rounded p-3">
                      {data.teams.map(team => (
                        <label key={team.id} className="flex items-center">
                          <input
                            type="checkbox"
                            checked={editFormData.selectedTeamIds.includes(team.id)}
                            onChange={() => handleToggleTeamInEdit(team.id)}
                            className="mr-2"
                          />
                          <span className="text-sm">{team.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Add New Teams */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>新しいチームを追加</label>
                      <button
                        onClick={handleAddNewTeamToEdit}
                        className="fotmob-btn"
                        style={{ background: 'var(--success-color)', color: 'var(--primary-color)', fontSize: 'var(--font-size-xs)', padding: 'var(--spacing-xs) var(--spacing-sm)' }}
                      >
                        +
                      </button>
                    </div>
                    <div className="space-y-2">
                      {editFormData.newTeams.map((team, index) => (
                        <div key={index} className="flex gap-2">
                          <input
                            type="text"
                            placeholder={`新チーム${index + 1}`}
                            value={team}
                            onChange={(e) => handleUpdateNewTeamInEdit(index, e.target.value)}
                            className="fotmob-input flex-1"
                            style={{ fontSize: 'var(--font-size-sm)' }}
                          />
                          <button
                            onClick={() => handleRemoveNewTeamFromEdit(index)}
                            className="fotmob-btn"
                            style={{ color: 'var(--danger-color)', background: 'transparent', border: 'none', fontSize: 'var(--font-size-sm)', padding: 'var(--spacing-xs)' }}
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Preview */}
                  {(editFormData.selectedTeamIds.length + editFormData.newTeams.filter(t => t.trim()).length) >= 2 && (
                    <div className="p-3 rounded" style={{ backgroundColor: 'rgba(9, 132, 227, 0.1)', fontSize: 'var(--font-size-sm)' }}>
                      <div style={{ color: 'var(--accent-blue)' }}>
                        <div><strong>チーム数:</strong> {editFormData.selectedTeamIds.length + editFormData.newTeams.filter(t => t.trim()).length}</div>
                        <div><strong>試合数:</strong> {calculateRoundRobinMatchCount(editFormData.selectedTeamIds.length + editFormData.newTeams.filter(t => t.trim()).length, editFormData.rounds)}</div>
                      </div>
                    </div>
                  )}

                  {/* Save Button */}
                  <div className="flex gap-2">
                    <button
                      onClick={handleSaveEdit}
                      disabled={!editFormData.name.trim() || (editFormData.selectedTeamIds.length + editFormData.newTeams.filter(t => t.trim()).length) < 2}
                      className="fotmob-btn fotmob-btn-primary flex-1 disabled:opacity-50"
                    >
                      変更を保存
                    </button>
                    <button
                      onClick={() => setShowEditForm(false)}
                      className="fotmob-btn fotmob-btn-secondary"
                    >
                      キャンセル
                    </button>
                  </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tournament List */}
            <div className="fotmob-card">
              <div className="fotmob-card-header">
                <h3 className="fotmob-card-title">大会一覧</h3>
              </div>
              <div className="fotmob-card-content">
                {data.tournaments.length === 0 ? (
                  <div className="text-center py-8" style={{ color: 'var(--text-muted)' }}>
                    <div className="mb-4">
                      <svg className="w-16 h-16 mx-auto" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zm0 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V8zm0 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1v-2z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <p>大会がありません</p>
                  </div>
              ) : (
                <div className="space-y-3">
                  {data.tournaments.map(tournament => (
                    <div
                      key={tournament.id}
                      className={`p-3 rounded border cursor-pointer transition-all duration-300 modern-accent-border modern-glow ${
                        currentTournament?.id === tournament.id ? 'border-2' : 'border'
                      }`}
                      style={{
                        backgroundColor: currentTournament?.id === tournament.id
                          ? 'rgba(0, 255, 136, 0.05)'
                          : 'var(--background-card)',
                        borderColor: currentTournament?.id === tournament.id
                          ? 'var(--accent-green)'
                          : 'var(--border-color)',
                        transform: currentTournament?.id === tournament.id ? 'scale(1.02)' : 'scale(1)'
                      }}
                      onClick={() => handleSelectTournament(tournament)}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <h4 className="font-medium text-sm cool-subtitle" style={{ color: 'var(--text-primary)' }}>{tournament.name}</h4>
                        <span className={`fotmob-badge ${
                          tournament.status === 'active' ? '' :
                          tournament.status === 'planning' ? 'fotmob-badge-round' :
                          'fotmob-badge-round'
                        }`}
                          style={{
                            background: tournament.status === 'active' ? 'var(--success-color)' :
                                       tournament.status === 'planning' ? 'var(--warning-color)' :
                                       'var(--secondary-color)',
                            color: tournament.status === 'active' ? 'var(--primary-color)' :
                                   tournament.status === 'planning' ? 'var(--primary-color)' :
                                   'var(--text-secondary)'
                          }}>
                          {tournament.status === 'active' ? 'LIVE' :
                           tournament.status === 'planning' ? 'READY' : 'ENDED'}
                        </span>
                      </div>
                      <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {tournament.teams.length}チーム • 
                        {tournament.matches.filter(m => m.status === 'finished').length}/{tournament.matches.length}試合
                      </div>
                      
                      {/* Quick Actions */}
                      <div className="flex gap-1 mt-2">
                        {tournament.status === 'planning' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStartTournament(tournament.id);
                            }}
                            className="fotmob-btn fotmob-btn-primary"
                            style={{ fontSize: 'var(--font-size-xs)', padding: 'var(--spacing-xs) var(--spacing-sm)' }}
                          >
                            開始
                          </button>
                        )}
                        {tournament.status === 'active' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCompleteTournament(tournament.id);
                            }}
                            className="fotmob-btn fotmob-btn-secondary"
                            style={{ fontSize: 'var(--font-size-xs)', padding: 'var(--spacing-xs) var(--spacing-sm)' }}
                          >
                            終了
                          </button>
                        )}
                        {/* 編集ボタン */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEditTournament(tournament);
                          }}
                          className="fotmob-btn"
                          style={{ background: 'var(--accent-blue)', color: 'var(--primary-color)', fontSize: 'var(--font-size-xs)', padding: 'var(--spacing-xs) var(--spacing-sm)' }}
                          title="大会を編集"
                        >
                          編集
                        </button>
                        {/* 削除ボタン（全ステータスで表示） */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteTournament(tournament.id);
                          }}
                          className="fotmob-btn fotmob-btn-danger"
                          style={{ fontSize: 'var(--font-size-xs)', padding: 'var(--spacing-xs) var(--spacing-sm)' }}
                          title="大会を削除"
                        >
                          削除
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                )
                }
              </div>
            </div>
          </div>

          {/* Center: Current Match or Match List */}
          <div className="lg:col-span-2">
            {currentMatch ? (
              <Scoreboard match={currentMatch} />
            ) : currentTournament ? (
              <div className="fotmob-card">
                <div className="fotmob-card-header">
                  <h3 className="fotmob-card-title">
                    {currentTournament.name} - 試合一覧
                  </h3>
                </div>
                <div className="fotmob-card-content">
                  <div className="space-y-3">
                  {currentTournament.matches.map((match, index) => (
                    <div
                      key={match.id}
                      className="flex items-center justify-between p-4 rounded border"
                      style={{
                        backgroundColor: match.status === 'finished' ? 'rgba(40, 167, 69, 0.1)' :
                                        match.status === 'live' ? 'rgba(9, 132, 227, 0.1)' :
                                        'var(--background-hover)',
                        borderColor: match.status === 'finished' ? 'var(--success-color)' :
                                    match.status === 'live' ? 'var(--accent-blue)' :
                                    'var(--border-color)'
                      }}
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="fotmob-badge fotmob-badge-round">
                            第{index + 1}回戦
                          </span>
                          <div className="font-medium" style={{ color: 'var(--text-primary)' }}>
                            {match.homeTeam.name} vs {match.awayTeam.name}
                          </div>
                        </div>
                        {match.status === 'finished' && (
                          <div className="text-sm ml-14" style={{ color: 'var(--text-secondary)' }}>
                            {match.homeScore} - {match.awayScore}
                          </div>
                        )}
                      </div>
                      
                      <div className="flex gap-2">
                        {match.status === 'scheduled' && (
                          <button
                            onClick={() => handleStartMatch(match)}
                            className="fotmob-btn fotmob-btn-primary"
                          >
                            開始
                          </button>
                        )}
                        
                        {match.status === 'finished' && (
                          <div className="flex gap-1">
                            <button
                              onClick={() => handleQuickResult(match.id, match.homeScore + 1, match.awayScore)}
                              className="fotmob-btn fotmob-btn-secondary"
                              style={{ fontSize: 'var(--font-size-xs)', padding: 'var(--spacing-xs) var(--spacing-sm)' }}
                              title="ホーム+1"
                            >
                              H+
                            </button>
                            <button
                              onClick={() => handleQuickResult(match.id, match.homeScore, match.awayScore + 1)}
                              className="fotmob-btn fotmob-btn-secondary"
                              style={{ fontSize: 'var(--font-size-xs)', padding: 'var(--spacing-xs) var(--spacing-sm)' }}
                              title="アウェイ+1"
                            >
                              A+
                            </button>
                            <button
                              onClick={() => handleStartMatch(match)}
                              className="fotmob-btn"
                              style={{ background: 'var(--warning-color)', color: 'var(--primary-color)', fontSize: 'var(--font-size-xs)', padding: 'var(--spacing-xs) var(--spacing-sm)' }}
                              title="再開"
                            >
                              再開
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                </div>
              </div>
            ) : (
              <div className="fotmob-card text-center">
                <div className="fotmob-card-content">
                  <div className="mb-6" style={{ color: 'var(--text-muted)' }}>
                    <svg className="w-16 h-16 mx-auto mb-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zm0 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V8zm0 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1v-2z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <h2 className="fotmob-card-title mb-4">
                    大会を選択してください
                  </h2>
                  <p style={{ color: 'var(--text-secondary)' }}>
                    左側から大会を選択するか、新しい大会を作成してください
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Right: Tournament Info & Standings */}
          <div className="lg:col-span-1 space-y-6">
            {/* Current Tournament Info */}
            {currentTournament && (
              <div className="fotmob-card">
                <div className="fotmob-card-header">
                  <h3 className="fotmob-card-title">
                    {currentTournament.name}
                  </h3>
                </div>
                <div className="fotmob-card-content">
                  <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--text-secondary)' }}>ステータス</span>
                    <span className={`fotmob-badge ${
                      currentTournament.status === 'active' ? '' :
                      currentTournament.status === 'planning' ? 'fotmob-badge-round' :
                      'fotmob-badge-round'
                    }`}
                      style={{
                        background: currentTournament.status === 'active' ? 'var(--success-color)' :
                                   currentTournament.status === 'planning' ? 'var(--warning-color)' :
                                   'var(--secondary-color)',
                        color: currentTournament.status === 'active' || currentTournament.status === 'planning' ? 'white' : 'var(--text-secondary)'
                      }}>
                      {currentTournament.status === 'active' ? 'LIVE' :
                       currentTournament.status === 'planning' ? 'READY' : 'ENDED'}
                    </span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--text-secondary)' }}>参加チーム</span>
                    <span className="font-medium">{currentTournament.teams.length}</span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--text-secondary)' }}>周回数</span>
                    <span className="font-medium">{currentTournament.rounds}</span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--text-secondary)' }}>後半機能</span>
                    <span className="font-medium" style={{ color: currentTournament.enableHalftime ? 'var(--success-color)' : 'var(--text-muted)' }}>
                      {currentTournament.enableHalftime ? '✓ 有効' : '✗ 無効'}
                    </span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--text-secondary)' }}>試合進行</span>
                    <span className="font-medium">
                      {currentTournament.matches.filter(m => m.status === 'finished').length}/
                      {currentTournament.matches.length}
                    </span>
                  </div>

                  {currentTournament.description && (
                    <div className="pt-3 border-t">
                      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{currentTournament.description}</p>
                    </div>
                  )}
                </div>
                </div>
              </div>
            )}

            {/* Standings */}
            {currentTournament && (
              <div className="fotmob-card">
                <div className="fotmob-card-header">
                  <h3 className="fotmob-card-title">順位表</h3>
                </div>
                <div className="fotmob-card-content">
                  <StandingsTable standings={currentTournament.standings} compact />
                </div>
              </div>
            )}

            {/* Global Stats */}
            <div className="fotmob-card">
              <div className="fotmob-card-header">
                <h3 className="fotmob-card-title">全体統計</h3>
              </div>
              <div className="fotmob-card-content">
                <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span style={{ color: 'var(--text-secondary)' }}>総大会数</span>
                  <span className="font-medium">{data.tournaments.length}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--text-secondary)' }}>開催中</span>
                  <span className="font-medium">{data.tournaments.filter(t => t.status === 'active').length}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--text-secondary)' }}>完了</span>
                  <span className="font-medium">{data.tournaments.filter(t => t.status === 'completed').length}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--text-secondary)' }}>登録チーム</span>
                  <span className="font-medium">{data.teams.length}</span>
                </div>
                </div>
              </div>
          </div>
        </div>
      </div>
    </div>
    </div>
  );
}