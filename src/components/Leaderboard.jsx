import React, { useState, useEffect } from 'react';
import { Trophy, Medal, Star, TrendingUp, Users, Award, Crown, Target } from 'lucide-react';
import api from '../services/api';

const Leaderboard = () => {
  const [leaderboards, setLeaderboards] = useState({
    overall: [],
    monthly: [],
    weekly: []
  });
  const [activeTab, setActiveTab] = useState('overall');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard();
  }, [activeTab]);

  const fetchLeaderboard = async () => {
    try {
      const response = await api.get(`/leaderboard/${activeTab}`);
      setLeaderboards(prev => ({
        ...prev,
        [activeTab]: response.data
      }));
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      // Mock data for demonstration
      const mockData = {
        overall: [
          {
            _id: '1',
            user: {
              name: 'Alice Johnson',
              email: 'alice@example.com',
              avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face',
              role: 'intern'
            },
            scores: { totalScore: 2850 },
            metrics: { examsCompleted: 15, averageExamScore: 92.3, streakDays: 12 },
            badges: [
              { name: 'Top Performer', color: 'gold' },
              { name: 'Consistency Master', color: 'blue' },
              { name: 'Quick Learner', color: 'green' }
            ],
            rank: 1,
            rankChange: 0
          },
          {
            _id: '2',
            user: {
              name: 'Bob Smith',
              email: 'bob@example.com',
              avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
              role: 'intern'
            },
            scores: { totalScore: 2720 },
            metrics: { examsCompleted: 14, averageExamScore: 88.5, streakDays: 8 },
            badges: [
              { name: 'Rising Star', color: 'purple' },
              { name: 'Problem Solver', color: 'orange' }
            ],
            rank: 2,
            rankChange: 1
          },
          {
            _id: '3',
            user: {
              name: 'Carol Davis',
              email: 'carol@example.com',
              avatar: 'https://images.unsplash.com/photo-1489424731084-a5d8b219a5bb?w=150&h=150&fit=crop&crop=face',
              role: 'intern'
            },
            scores: { totalScore: 2650 },
            metrics: { examsCompleted: 13, averageExamScore: 85.2, streakDays: 5 },
            badges: [
              { name: 'Dedicated Learner', color: 'blue' }
            ],
            rank: 3,
            rankChange: -1
          },
          {
            _id: '4',
            user: {
              name: 'David Wilson',
              email: 'david@example.com',
              avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face',
              role: 'intern'
            },
            scores: { totalScore: 2480 },
            metrics: { examsCompleted: 12, averageExamScore: 82.7, streakDays: 3 },
            badges: [
              { name: 'Steady Progress', color: 'green' }
            ],
            rank: 4,
            rankChange: 2
          },
          {
            _id: '5',
            user: {
              name: 'Emma Brown',
              email: 'emma@example.com',
              avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face',
              role: 'intern'
            },
            scores: { totalScore: 2350 },
            metrics: { examsCompleted: 11, averageExamScore: 79.8, streakDays: 6 },
            badges: [
              { name: 'Improvement Star', color: 'yellow' }
            ],
            rank: 5,
            rankChange: 1
          }
        ],
        monthly: [
          {
            _id: '2',
            user: {
              name: 'Bob Smith',
              email: 'bob@example.com',
              avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
              role: 'intern'
            },
            scores: { totalScore: 850 },
            metrics: { examsCompleted: 4, averageExamScore: 91.2, streakDays: 4 },
            badges: [
              { name: 'Monthly Champion', color: 'gold' }
            ],
            rank: 1,
            rankChange: 3
          },
          {
            _id: '1',
            user: {
              name: 'Alice Johnson',
              email: 'alice@example.com',
              avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face',
              role: 'intern'
            },
            scores: { totalScore: 820 },
            metrics: { examsCompleted: 4, averageExamScore: 89.5, streakDays: 4 },
            badges: [
              { name: 'Consistent Performer', color: 'blue' }
            ],
            rank: 2,
            rankChange: -1
          }
        ],
        weekly: [
          {
            _id: '5',
            user: {
              name: 'Emma Brown',
              email: 'emma@example.com',
              avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face',
              role: 'intern'
            },
            scores: { totalScore: 285 },
            metrics: { examsCompleted: 2, averageExamScore: 94.2, streakDays: 2 },
            badges: [
              { name: 'Weekly Winner', color: 'gold' }
            ],
            rank: 1,
            rankChange: 4
          }
        ]
      };

      setLeaderboards(prev => ({
        ...prev,
        [activeTab]: mockData[activeTab] || []
      }));
    } finally {
      setLoading(false);
    }
  };

  const getRankIcon = (rank) => {
    switch (rank) {
      case 1:
        return <Crown className="w-6 h-6 text-yellow-500" />;
      case 2:
        return <Medal className="w-6 h-6 text-gray-400" />;
      case 3:
        return <Award className="w-6 h-6 text-amber-600" />;
      default:
        return <span className="w-6 h-6 flex items-center justify-center text-lg font-bold text-gray-500">#{rank}</span>;
    }
  };

  const getRankColor = (rank) => {
    switch (rank) {
      case 1:
        return 'bg-gradient-to-r from-yellow-400 to-yellow-600 text-white';
      case 2:
        return 'bg-gradient-to-r from-gray-400 to-gray-600 text-white';
      case 3:
        return 'bg-gradient-to-r from-amber-500 to-amber-700 text-white';
      default:
        return 'bg-white border-2 border-gray-200';
    }
  };

  const getChangeIcon = (change) => {
    if (change > 0) {
      return <TrendingUp className="w-4 h-4 text-green-500" />;
    } else if (change < 0) {
      return <TrendingUp className="w-4 h-4 text-red-500 rotate-180" />;
    }
    return <div className="w-4 h-4 bg-gray-300 rounded-full"></div>;
  };

  const getBadgeColor = (color) => {
    const colors = {
      gold: 'bg-yellow-100 text-yellow-800',
      blue: 'bg-blue-100 text-blue-800',
      green: 'bg-green-100 text-green-800',
      purple: 'bg-purple-100 text-purple-800',
      orange: 'bg-orange-100 text-orange-800',
      yellow: 'bg-yellow-100 text-yellow-800'
    };
    return colors[color] || 'bg-gray-100 text-gray-800';
  };

  const tabs = [
    { id: 'overall', name: 'Overall', icon: Trophy },
    { id: 'monthly', name: 'This Month', icon: Target },
    { id: 'weekly', name: 'This Week', icon: Star }
  ];

  if (loading) {
    return (
      <div className="p-8 animate-pulse">
        <div className="h-8 bg-gray-300 rounded w-1/3 mb-6"></div>
        <div className="grid gap-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="bg-white p-6 rounded-xl h-24"></div>
          ))}
        </div>
      </div>
    );
  }

  const currentData = leaderboards[activeTab] || [];

  return (
    <div className="p-8 bg-gradient-to-br from-gray-50 to-yellow-50 min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-yellow-600 to-orange-600 bg-clip-text text-transparent">
          Performance Leaderboard
        </h1>
        <p className="text-gray-600 mt-2">Real-time rankings based on exam performance and learning progress</p>
      </div>

      {/* Tabs */}
      <div className="mb-8">
        <div className="flex space-x-1 bg-gray-100 p-1 rounded-xl">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-all duration-200 ${
                  activeTab === tab.id
                    ? 'bg-white text-yellow-600 shadow-md'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{tab.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Top 3 Podium */}
      {currentData.length >= 3 && (
        <div className="mb-8 bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-yellow-400 to-orange-500 p-6">
            <h2 className="text-2xl font-bold text-white text-center flex items-center justify-center">
              <Trophy className="w-8 h-8 mr-3" />
              Top Performers
            </h2>
          </div>
          <div className="p-8">
            <div className="flex items-end justify-center space-x-8">
              {/* 2nd Place */}
              <div className="text-center">
                <div className="relative">
                  <img
                    src={currentData[1]?.user.avatar}
                    alt={currentData[1]?.user.name}
                    className="w-20 h-20 rounded-full object-cover mx-auto border-4 border-gray-400 shadow-lg"
                  />
                  <div className="absolute -top-2 -right-2 w-8 h-8 bg-gray-400 rounded-full flex items-center justify-center">
                    <span className="text-white font-bold text-sm">2</span>
                  </div>
                </div>
                <div className="mt-4 bg-gray-100 p-4 rounded-lg min-h-[120px]">
                  <h3 className="font-bold text-gray-900">{currentData[1]?.user.name}</h3>
                  <p className="text-sm text-gray-600 mt-1">{currentData[1]?.scores.totalScore} points</p>
                  <p className="text-xs text-gray-500 mt-1">{currentData[1]?.metrics.averageExamScore}% avg</p>
                </div>
              </div>

              {/* 1st Place */}
              <div className="text-center">
                <div className="relative">
                  <img
                    src={currentData[0]?.user.avatar}
                    alt={currentData[0]?.user.name}
                    className="w-24 h-24 rounded-full object-cover mx-auto border-4 border-yellow-400 shadow-xl"
                  />
                  <div className="absolute -top-3 -right-3 w-10 h-10 bg-yellow-400 rounded-full flex items-center justify-center">
                    <Crown className="w-5 h-5 text-white" />
                  </div>
                </div>
                <div className="mt-4 bg-gradient-to-br from-yellow-100 to-orange-100 p-4 rounded-lg min-h-[120px]">
                  <h3 className="font-bold text-gray-900">{currentData[0]?.user.name}</h3>
                  <p className="text-sm text-gray-600 mt-1">{currentData[0]?.scores.totalScore} points</p>
                  <p className="text-xs text-gray-500 mt-1">{currentData[0]?.metrics.averageExamScore}% avg</p>
                </div>
              </div>

              {/* 3rd Place */}
              <div className="text-center">
                <div className="relative">
                  <img
                    src={currentData[2]?.user.avatar}
                    alt={currentData[2]?.user.name}
                    className="w-20 h-20 rounded-full object-cover mx-auto border-4 border-amber-600 shadow-lg"
                  />
                  <div className="absolute -top-2 -right-2 w-8 h-8 bg-amber-600 rounded-full flex items-center justify-center">
                    <span className="text-white font-bold text-sm">3</span>
                  </div>
                </div>
                <div className="mt-4 bg-amber-100 p-4 rounded-lg min-h-[120px]">
                  <h3 className="font-bold text-gray-900">{currentData[2]?.user.name}</h3>
                  <p className="text-sm text-gray-600 mt-1">{currentData[2]?.scores.totalScore} points</p>
                  <p className="text-xs text-gray-500 mt-1">{currentData[2]?.metrics.averageExamScore}% avg</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full Leaderboard */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <div className="bg-gradient-to-r from-yellow-50 to-orange-50 px-6 py-4 border-b">
          <h2 className="text-xl font-bold text-gray-900 flex items-center">
            <Users className="w-6 h-6 mr-2 text-yellow-600" />
            {tabs.find(t => t.id === activeTab)?.name} Rankings
          </h2>
        </div>
        <div className="divide-y divide-gray-200">
          {currentData.map((entry, index) => (
            <div key={entry._id} className="p-6 hover:bg-gray-50 transition-colors duration-200">
              <div className="flex items-center space-x-4">
                {/* Rank */}
                <div className={`w-16 h-16 rounded-full flex items-center justify-center ${getRankColor(entry.rank)}`}>
                  {getRankIcon(entry.rank)}
                </div>

                {/* User Info */}
                <div className="flex items-center space-x-4 flex-1">
                  <img
                    src={entry.user.avatar}
                    alt={entry.user.name}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <h3 className="font-semibold text-gray-900">{entry.user.name}</h3>
                      {getChangeIcon(entry.rankChange)}
                      {entry.rankChange !== 0 && (
                        <span className={`text-xs ${entry.rankChange > 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {Math.abs(entry.rankChange)}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-600">{entry.user.email}</p>
                  </div>
                </div>

                {/* Metrics */}
                <div className="grid grid-cols-3 gap-6 text-center">
                  <div>
                    <p className="text-lg font-bold text-yellow-600">{entry.scores.totalScore}</p>
                    <p className="text-xs text-gray-500">Total Score</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-blue-600">{entry.metrics.examsCompleted}</p>
                    <p className="text-xs text-gray-500">Exams</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-green-600">{entry.metrics.averageExamScore}%</p>
                    <p className="text-xs text-gray-500">Average</p>
                  </div>
                </div>

                {/* Badges */}
                <div className="flex flex-col items-end space-y-1">
                  {entry.badges.slice(0, 3).map((badge, badgeIndex) => (
                    <span key={badgeIndex} className={`px-2 py-1 text-xs rounded-full ${getBadgeColor(badge.color)}`}>
                      {badge.name}
                    </span>
                  ))}
                  {entry.badges.length > 3 && (
                    <span className="text-xs text-gray-500">+{entry.badges.length - 3} more</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Leaderboard;