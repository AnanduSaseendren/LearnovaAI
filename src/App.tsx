import React, { useState } from 'react';
import { BookOpen, Users, Calendar, Trophy, BarChart3, Settings, User, LogOut, PlusCircle, Clock, Target } from 'lucide-react';
import Dashboard from './components/Dashboard';
import InternScheduling from './components/InternScheduling';
import MentorMatching from './components/MentorMatching';
import ExamAutomation from './components/ExamAutomation';
import Leaderboard from './components/Leaderboard';
import ProgressTracking from './components/ProgressTracking';

type ActiveView = 'dashboard' | 'scheduling' | 'matching' | 'exams' | 'leaderboard' | 'progress';

function App() {
  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const [userRole] = useState<'admin' | 'mentor' | 'intern'>('admin');

  const navigation = [
    { id: 'dashboard', name: 'Dashboard', icon: BarChart3 },
    { id: 'scheduling', name: 'Intern Scheduling', icon: Calendar },
    { id: 'matching', name: 'Mentor Matching', icon: Users },
    { id: 'exams', name: 'Exam Automation', icon: BookOpen },
    { id: 'leaderboard', name: 'Leaderboard', icon: Trophy },
    { id: 'progress', name: 'Progress Tracking', icon: Target },
  ];

  const renderActiveView = () => {
    switch (activeView) {
      case 'dashboard':
        return <Dashboard />;
      case 'scheduling':
        return <InternScheduling />;
      case 'matching':
        return <MentorMatching />;
      case 'exams':
        return <ExamAutomation />;
      case 'leaderboard':
        return <Leaderboard />;
      case 'progress':
        return <ProgressTracking />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg">
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center px-6 py-4 border-b border-gray-200">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-green-600 rounded-lg flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-green-600 bg-clip-text text-transparent">
                  learnovaAI
                </h1>
                <p className="text-xs text-gray-500">Education Platform</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-2">
            {navigation.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveView(item.id as ActiveView)}
                  className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-all duration-200 ${
                    activeView === item.id
                      ? 'bg-blue-50 text-blue-700 border-l-4 border-blue-600'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <Icon className="w-5 h-5 mr-3" />
                  {item.name}
                </button>
              );
            })}
          </nav>

          {/* User Profile */}
          <div className="px-4 py-4 border-t border-gray-200">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                <User className="w-4 h-4 text-gray-600" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">Admin User</p>
                <p className="text-xs text-gray-500 capitalize">{userRole}</p>
              </div>
              <button className="text-gray-400 hover:text-gray-600">
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="ml-64">
        <div className="flex-1">
          {renderActiveView()}
        </div>
      </div>
    </div>
  );
}

export default App;