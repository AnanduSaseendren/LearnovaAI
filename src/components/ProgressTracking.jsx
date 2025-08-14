import React, { useState, useEffect } from 'react';
import { Target, TrendingUp, Clock, BookOpen, Award, Calendar, CheckCircle, AlertCircle } from 'lucide-react';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import api from '../services/api';

const ProgressTracking = () => {
  const [progressData, setProgressData] = useState({});
  const [selectedTimeframe, setSelectedTimeframe] = useState('month');
  const [selectedUser, setSelectedUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProgressData();
  }, [selectedTimeframe, selectedUser]);

  const fetchProgressData = async () => {
    try {
      const response = await api.get(`/progress/tracking?timeframe=${selectedTimeframe}&user=${selectedUser || ''}`);
      setProgressData(response.data);
    } catch (error) {
      console.error('Error fetching progress data:', error);
      // Mock data for demonstration
      setProgressData({
        overview: {
          totalStudents: 124,
          activePrograms: 8,
          completionRate: 78.5,
          averageProgress: 82.3,
          improvementRate: 15.2
        },
        skillsProgress: [
          { skill: 'JavaScript', current: 85, target: 90, improvement: 12 },
          { skill: 'React', current: 78, target: 85, improvement: 18 },
          { skill: 'Node.js', current: 70, target: 80, improvement: 25 },
          { skill: 'Database', current: 65, target: 75, improvement: 15 },
          { skill: 'DevOps', current: 45, target: 60, improvement: 30 }
        ],
        learningPaths: [
          {
            id: '1',
            name: 'Full Stack Development',
            students: 45,
            avgProgress: 75,
            milestones: [
              { name: 'Frontend Basics', completed: 42, total: 45, percentage: 93 },
              { name: 'Backend APIs', completed: 38, total: 45, percentage: 84 },
              { name: 'Database Design', completed: 32, total: 45, percentage: 71 },
              { name: 'Deployment', completed: 28, total: 45, percentage: 62 }
            ]
          },
          {
            id: '2',
            name: 'Data Science Track',
            students: 32,
            avgProgress: 68,
            milestones: [
              { name: 'Python Fundamentals', completed: 30, total: 32, percentage: 94 },
              { name: 'Data Analysis', completed: 25, total: 32, percentage: 78 },
              { name: 'Machine Learning', completed: 18, total: 32, percentage: 56 },
              { name: 'Deep Learning', completed: 12, total: 32, percentage: 38 }
            ]
          }
        ],
        individualProgress: [
          {
            id: '1',
            name: 'Alice Johnson',
            avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face',
            program: 'Full Stack Development',
            overallProgress: 88,
            weeklyHours: 35,
            completedTasks: 28,
            upcomingDeadlines: 3,
            strongAreas: ['JavaScript', 'React', 'Problem Solving'],
            improvementAreas: ['Database Design', 'Testing'],
            recentAchievements: ['Frontend Master', 'API Integration Pro'],
            progressTrend: 'increasing'
          },
          {
            id: '2',
            name: 'Bob Smith',
            avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
            program: 'Data Science Track',
            overallProgress: 72,
            weeklyHours: 28,
            completedTasks: 22,
            upcomingDeadlines: 2,
            strongAreas: ['Python', 'Data Analysis', 'Statistics'],
            improvementAreas: ['Machine Learning', 'Visualization'],
            recentAchievements: ['Data Analyst', 'Python Expert'],
            progressTrend: 'stable'
          }
        ],
        performanceMetrics: {
          examScores: [85, 78, 92, 88, 95, 82, 89],
          assignmentCompletion: [95, 88, 92, 85, 90, 94, 91],
          attendanceRates: [98, 95, 97, 92, 96, 99, 94],
          labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6', 'Week 7']
        }
      });
    } finally {
      setLoading(false);
    }
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: 'Performance Trends'
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100
      },
    },
  };

  const performanceChartData = {
    labels: progressData.performanceMetrics?.labels || [],
    datasets: [
      {
        label: 'Exam Scores',
        data: progressData.performanceMetrics?.examScores || [],
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.4,
      },
      {
        label: 'Assignment Completion',
        data: progressData.performanceMetrics?.assignmentCompletion || [],
        borderColor: 'rgb(16, 185, 129)',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        tension: 0.4,
      },
      {
        label: 'Attendance',
        data: progressData.performanceMetrics?.attendanceRates || [],
        borderColor: 'rgb(245, 158, 11)',
        backgroundColor: 'rgba(245, 158, 11, 0.1)',
        tension: 0.4,
      }
    ],
  };

  const skillsChartData = {
    labels: progressData.skillsProgress?.map(skill => skill.skill) || [],
    datasets: [
      {
        label: 'Current Level',
        data: progressData.skillsProgress?.map(skill => skill.current) || [],
        backgroundColor: 'rgba(59, 130, 246, 0.8)',
      },
      {
        label: 'Target Level',
        data: progressData.skillsProgress?.map(skill => skill.target) || [],
        backgroundColor: 'rgba(16, 185, 129, 0.8)',
      }
    ],
  };

  const getTrendIcon = (trend) => {
    if (trend === 'increasing') {
      return <TrendingUp className="w-4 h-4 text-green-500" />;
    } else if (trend === 'decreasing') {
      return <TrendingUp className="w-4 h-4 text-red-500 rotate-180" />;
    }
    return <div className="w-4 h-4 bg-gray-400 rounded-full"></div>;
  };

  if (loading) {
    return (
      <div className="p-8 animate-pulse">
        <div className="h-8 bg-gray-300 rounded w-1/3 mb-6"></div>
        <div className="grid gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white p-6 rounded-xl h-64"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 bg-gradient-to-br from-gray-50 to-emerald-50 min-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
            Progress Tracking & Analytics
          </h1>
          <p className="text-gray-600 mt-2">Comprehensive learning progress monitoring and insights</p>
        </div>
        <div className="flex space-x-4">
          <select
            value={selectedTimeframe}
            onChange={(e) => setSelectedTimeframe(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
          >
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="quarter">This Quarter</option>
            <option value="year">This Year</option>
          </select>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
        {progressData.overview && Object.entries(progressData.overview).map(([key, value]) => {
          const formatKey = (key) => {
            return key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
          };
          
          const getIcon = (key) => {
            switch (key) {
              case 'totalStudents': return Target;
              case 'activePrograms': return BookOpen;
              case 'completionRate': return CheckCircle;
              case 'averageProgress': return TrendingUp;
              case 'improvementRate': return Award;
              default: return Target;
            }
          };

          const Icon = getIcon(key);
          
          return (
            <div key={key} className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{formatKey(key)}</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    {typeof value === 'number' && key !== 'totalStudents' && key !== 'activePrograms' ? 
                      `${value}%` : value
                    }
                  </p>
                </div>
                <Icon className="w-8 h-8 text-emerald-500" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* Performance Trends */}
        <div className="bg-white p-6 rounded-xl shadow-lg">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Performance Trends</h3>
          <Line data={performanceChartData} options={chartOptions} />
        </div>

        {/* Skills Progress */}
        <div className="bg-white p-6 rounded-xl shadow-lg">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Skills Development</h3>
          <Bar data={skillsChartData} options={chartOptions} />
        </div>
      </div>

      {/* Learning Paths Progress */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden mb-8">
        <div className="bg-gradient-to-r from-emerald-50 to-teal-50 px-6 py-4 border-b">
          <h2 className="text-xl font-bold text-gray-900 flex items-center">
            <BookOpen className="w-6 h-6 mr-2 text-emerald-600" />
            Learning Paths Progress
          </h2>
        </div>
        <div className="p-6">
          <div className="grid gap-6">
            {progressData.learningPaths?.map((path) => (
              <div key={path.id} className="border border-gray-200 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{path.name}</h3>
                    <p className="text-sm text-gray-600">{path.students} students enrolled</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-emerald-600">{path.avgProgress}%</p>
                    <p className="text-xs text-gray-500">Average Progress</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {path.milestones.map((milestone, index) => (
                    <div key={index} className="bg-gray-50 p-4 rounded-lg">
                      <h4 className="font-medium text-gray-900 mb-2">{milestone.name}</h4>
                      <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                        <span>{milestone.completed}/{milestone.total}</span>
                        <span>{milestone.percentage}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-gradient-to-r from-emerald-500 to-teal-500 h-2 rounded-full" 
                          style={{ width: `${milestone.percentage}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Individual Student Progress */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <div className="bg-gradient-to-r from-teal-50 to-cyan-50 px-6 py-4 border-b">
          <h2 className="text-xl font-bold text-gray-900 flex items-center">
            <Target className="w-6 h-6 mr-2 text-teal-600" />
            Individual Student Progress
          </h2>
        </div>
        <div className="p-6">
          <div className="grid gap-6">
            {progressData.individualProgress?.map((student) => (
              <div key={student.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow duration-200">
                <div className="flex items-start space-x-4">
                  <img
                    src={student.avatar}
                    alt={student.name}
                    className="w-16 h-16 rounded-full object-cover"
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                          {student.name}
                          {getTrendIcon(student.progressTrend)}
                        </h3>
                        <p className="text-sm text-gray-600">{student.program}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-3xl font-bold text-teal-600">{student.overallProgress}%</p>
                        <p className="text-xs text-gray-500">Overall Progress</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                      <div className="text-center bg-blue-50 p-3 rounded-lg">
                        <Clock className="w-5 h-5 text-blue-600 mx-auto mb-1" />
                        <p className="text-lg font-bold text-blue-600">{student.weeklyHours}h</p>
                        <p className="text-xs text-gray-600">Weekly Hours</p>
                      </div>
                      <div className="text-center bg-green-50 p-3 rounded-lg">
                        <CheckCircle className="w-5 h-5 text-green-600 mx-auto mb-1" />
                        <p className="text-lg font-bold text-green-600">{student.completedTasks}</p>
                        <p className="text-xs text-gray-600">Completed Tasks</p>
                      </div>
                      <div className="text-center bg-orange-50 p-3 rounded-lg">
                        <Calendar className="w-5 h-5 text-orange-600 mx-auto mb-1" />
                        <p className="text-lg font-bold text-orange-600">{student.upcomingDeadlines}</p>
                        <p className="text-xs text-gray-600">Upcoming Deadlines</p>
                      </div>
                      <div className="text-center bg-purple-50 p-3 rounded-lg">
                        <Award className="w-5 h-5 text-purple-600 mx-auto mb-1" />
                        <p className="text-lg font-bold text-purple-600">{student.recentAchievements.length}</p>
                        <p className="text-xs text-gray-600">Recent Achievements</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Strong Areas</h4>
                        <div className="flex flex-wrap gap-1">
                          {student.strongAreas.map((area) => (
                            <span key={area} className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">
                              {area}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Improvement Areas</h4>
                        <div className="flex flex-wrap gap-1">
                          {student.improvementAreas.map((area) => (
                            <span key={area} className="px-2 py-1 bg-orange-100 text-orange-700 text-xs rounded-full">
                              {area}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {student.recentAchievements.length > 0 && (
                      <div className="mt-4">
                        <h4 className="font-medium text-gray-900 mb-2">Recent Achievements</h4>
                        <div className="flex flex-wrap gap-1">
                          {student.recentAchievements.map((achievement) => (
                            <span key={achievement} className="px-2 py-1 bg-purple-100 text-purple-700 text-xs rounded-full flex items-center">
                              <Award className="w-3 h-3 mr-1" />
                              {achievement}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProgressTracking;