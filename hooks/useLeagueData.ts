'use client';

import { useState, useEffect, useCallback } from 'react';
import { LeagueData, Team, Match, Player, Standing, Tournament } from '@/types';
import { loadLeagueData, saveLeagueData, calculateStandings, generateRoundRobinMatches, calculateRoundRobinMatchCount, createTournament } from '@/lib/storage';

const defaultData: LeagueData = {
  teams: [],
  players: [],
  matches: [],
  standings: [],
  tournaments: [],
  lastUpdated: 0, // サーバー側では0、クライアント側でlastUpdatedが設定される
};

export const useLeagueData = () => {
  const [data, setData] = useState<LeagueData>(defaultData);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    // クライアント側でのみLocalStorageからデータを読み込む
    if (typeof window !== 'undefined' && !isLoaded) {
      const loadedData = loadLeagueData();
      setData(loadedData);
      setIsLoaded(true);
    }
  }, [isLoaded]);

  const saveData = useCallback((newData: LeagueData) => {
    const updatedData = {
      ...newData,
      standings: calculateStandings(newData.teams, newData.matches),
    };
    setData(updatedData);
    saveLeagueData(updatedData);
  }, []);

  const addTeam = useCallback((team: Omit<Team, 'id'>) => {
    const newTeam: Team = {
      ...team,
      id: crypto.randomUUID(),
    };
    
    saveData({
      ...data,
      teams: [...data.teams, newTeam],
    });
  }, [data, saveData]);

  const updateTeam = useCallback((teamId: string, updates: Partial<Team>) => {
    saveData({
      ...data,
      teams: data.teams.map(team => 
        team.id === teamId ? { ...team, ...updates } : team
      ),
    });
  }, [data, saveData]);

  const deleteTeam = useCallback((teamId: string) => {
    saveData({
      ...data,
      teams: data.teams.filter(team => team.id !== teamId),
      players: data.players.filter(player => player.teamId !== teamId),
      matches: data.matches.filter(match => 
        match.homeTeamId !== teamId && match.awayTeamId !== teamId
      ),
    });
  }, [data, saveData]);

  const addPlayer = useCallback((player: Omit<Player, 'id'>) => {
    const newPlayer: Player = {
      ...player,
      id: crypto.randomUUID(),
    };
    
    saveData({
      ...data,
      players: [...data.players, newPlayer],
    });
  }, [data, saveData]);

  const createMatch = useCallback((homeTeamId: string, awayTeamId: string, date: string) => {
    let createdMatchId: string | undefined = undefined;
    
    setData(currentData => {
      const homeTeam = currentData.teams.find(t => t.id === homeTeamId);
      const awayTeam = currentData.teams.find(t => t.id === awayTeamId);
      
      if (!homeTeam || !awayTeam) {
        return currentData;
      }

      const newMatch: Match = {
        id: crypto.randomUUID(),
        homeTeamId,
        awayTeamId,
        homeTeam,
        awayTeam,
        date,
        status: 'scheduled',
        homeScore: 0,
        awayScore: 0,
        homeGoals: [],
        awayGoals: [],
        cards: [],
        timer: {
          isRunning: false,
          currentTime: 0,
          period: 'first',
          periodDuration: 480, // デフォルト8分
          showTimeLimit: true,
        },
      };

      createdMatchId = newMatch.id;

      const newData = {
        ...currentData,
        matches: [...currentData.matches, newMatch],
      };
      
      // 順位表も再計算
      newData.standings = calculateStandings(newData.teams, newData.matches);
      
      // LocalStorageにも保存
      saveLeagueData(newData);
      
      return newData;
    });

    return createdMatchId;
  }, []);

  const updateMatch = useCallback((matchId: string, updates: Partial<Match>) => {
    setData(currentData => {
      const newData = {
        ...currentData,
        matches: currentData.matches.map(match => 
          match.id === matchId ? { ...match, ...updates } : match
        ),
      };
      // 順位表も再計算
      newData.standings = calculateStandings(newData.teams, newData.matches);
      // LocalStorageにも保存
      saveLeagueData(newData);
      return newData;
    });
  }, []);

  const setCurrentMatch = useCallback((matchId: string | undefined) => {
    setData(currentData => {
      const newData = {
        ...currentData,
        currentMatchId: matchId,
      };
      // LocalStorageにも保存
      saveLeagueData(newData);
      return newData;
    });
  }, []);

  const generateRoundRobin = useCallback((rounds: number = 1, startDate?: Date) => {
    const matches = generateRoundRobinMatches(data.teams, rounds, startDate);
    
    setData(currentData => {
      const matchesWithIds = matches.map(match => ({
        ...match,
        id: crypto.randomUUID(),
      }));
      
      const newData = {
        ...currentData,
        matches: [...currentData.matches, ...matchesWithIds],
      };
      
      // 順位表も再計算
      newData.standings = calculateStandings(newData.teams, newData.matches);
      
      // LocalStorageにも保存
      saveLeagueData(newData);
      
      return newData;
    });
    
    return matches.length;
  }, [data.teams]);

  const getRoundRobinMatchCount = useCallback((rounds: number = 1) => {
    return calculateRoundRobinMatchCount(data.teams.length, rounds);
  }, [data.teams.length]);

  const addTournament = useCallback((
    name: string,
    description: string,
    selectedTeams: Team[],
    rounds: number = 1,
    enableHalftime: boolean = true,
    startDate?: Date
  ) => {
    const tournament = createTournament(name, description, selectedTeams, rounds, enableHalftime, startDate);
    
    setData(currentData => {
      const newData = {
        ...currentData,
        tournaments: [...currentData.tournaments, tournament],
        currentTournamentId: tournament.id,
      };
      
      saveLeagueData(newData);
      return newData;
    });
    
    return tournament.id;
  }, []);

  const updateTournament = useCallback((tournamentId: string, updates: Partial<Tournament>) => {
    setData(currentData => {
      const newData = {
        ...currentData,
        tournaments: currentData.tournaments.map(tournament => 
          tournament.id === tournamentId ? { ...tournament, ...updates } : tournament
        ),
      };
      
      saveLeagueData(newData);
      return newData;
    });
  }, []);

  const setCurrentTournament = useCallback((tournamentId: string | undefined) => {
    setData(currentData => {
      const newData = {
        ...currentData,
        currentTournamentId: tournamentId,
        // 大会が切り替わったら現在の試合もクリア
        currentMatchId: undefined,
      };
      
      saveLeagueData(newData);
      return newData;
    });
  }, []);

  const updateTournamentMatch = useCallback((tournamentId: string, matchId: string, updates: Partial<Match>) => {
    setData(currentData => {
      const newData = {
        ...currentData,
        tournaments: currentData.tournaments.map(tournament => {
          if (tournament.id === tournamentId) {
            const updatedMatches = tournament.matches.map(match => 
              match.id === matchId ? { ...match, ...updates } : match
            );
            return {
              ...tournament,
              matches: updatedMatches,
              standings: calculateStandings(tournament.teams, updatedMatches),
            };
          }
          return tournament;
        }),
      };
      
      saveLeagueData(newData);
      return newData;
    });
  }, []);

  const deleteTournament = useCallback((tournamentId: string) => {
    setData(currentData => {
      const newData = {
        ...currentData,
        tournaments: currentData.tournaments.filter(tournament => tournament.id !== tournamentId),
        // 削除された大会が現在選択中の場合はクリア
        currentTournamentId: currentData.currentTournamentId === tournamentId ? undefined : currentData.currentTournamentId,
        currentMatchId: currentData.currentTournamentId === tournamentId ? undefined : currentData.currentMatchId,
      };
      
      saveLeagueData(newData);
      return newData;
    });
  }, []);

  const refreshData = useCallback(() => {
    if (typeof window !== 'undefined') {
      const loadedData = loadLeagueData();
      setData(loadedData);
    }
  }, []);

  return {
    data,
    isLoaded,
    addTeam,
    updateTeam,
    deleteTeam,
    addPlayer,
    createMatch,
    updateMatch,
    setCurrentMatch,
    generateRoundRobin,
    getRoundRobinMatchCount,
    addTournament,
    updateTournament,
    deleteTournament,
    setCurrentTournament,
    updateTournamentMatch,
    refreshData,
  };
};