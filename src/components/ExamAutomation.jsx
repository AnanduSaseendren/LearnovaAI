import React, { useState, useEffect } from 'react';
import { BookOpen, Clock, Users, CheckCircle, AlertTriangle, Plus, Play, Pause, BarChart3 } from 'lucide-react';
import api from '../services/api';

const ExamAutomation = () => {
  const [exams, setExams] = useState([]);
  const [activeExams, setActiveExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newExam, setNewExam] = useState({
    title: '',
    description: '',
    duration: 60,
    totalMarks: 100,
    passingMarks: 60,
    questions: [],
    scheduledDate: '',
    participants: []
  });

  useEffect(() => {
    fetchExams();
  }, []);

  const fetchExams = async () => {
    try {
      const [examsRes, activeRes] = await Promise.all([
        api.get('/exams'),
        api.get('/exams/active')
      ]);
      
      setExams(examsRes.data);
      setActiveExams(activeRes.data);
    } catch (error) {
      console.error('Error fetching exams:', error);
      // Mock data for demonstration
      setExams([
        {
          _id: '1',
          title: 'React Fundamentals',
          description: 'Test on basic React concepts including components, props, and state',
          duration: 60,
          totalMarks: 100,
          passingMarks: 60,
          questions: 25,
          status: 'scheduled',
          scheduledDate: '2024-01-25T14:00:00Z',
          participants: 45,
          completed: 0,
          averageScore: 0,
          createdAt: '2024-01-15T10:00:00Z'
        },
        {
          _id: '2',
          title: 'JavaScript Advanced',
          description: 'Advanced JavaScript concepts including closures, promises, and async/await',
          duration: 90,
          totalMarks: 150,
          passingMarks: 90,
          questions: 30,
          status: 'completed',
          scheduledDate: '2024-01-20T10:00:00Z',
          participants: 38,
          completed: 38,
          averageScore: 78.5,
          createdAt: '2024-01-10T10:00:00Z'
        },
        {
          _id: '3',
          title: 'Node.js Basics',
          description: 'Introduction to Node.js, Express.js, and backend development',
          duration: 75,
          totalMarks: 120,
          passingMarks: 72,
          questions: 28,
          status: 'active',
          scheduledDate: '2024-01-22T16:00:00Z',
          participants: 32,
          completed: 15,
          averageScore: 65.2,
          createdAt: '2024-01-12T10:00:00Z'
        }
      ]);

      setActiveExams([
        {
          _id: '3',
          title: 'Node.js Basics',
          participants: 32,
          completed: 15,
          timeRemaining: 45,
          proctoring: {
            violations: 3,
            flaggedSubmissions: 1
          }
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const createExam = async () => {
    try {
      const response = await api.post('/exams', newExam);
      setExams([...exams, response.data]);
      setShowCreateModal(false);
      setNewExam({
        title: '',
        description: '',
        duration: 60,
        totalMarks: 100,
        passingMarks: 60,
        questions: [],
        scheduledDate: '',
        participants: []
      });
    } catch (error) {
      console.error('Error creating exam:', error);
    }
  };

  const addQuestion = () => {
    const newQuestion = {
      id: Date.now().toString(),
      question: '',
      type: 'multiple-choice',
      options: ['', '', '', ''],
      correctAnswer: 0,
      marks: 4
    };
    setNewExam({
      ...newExam,
      questions: [...newExam.questions, newQuestion]
    });
  };

  const updateQuestion = (index, field, value) => {
    const updatedQuestions = newExam.questions.map((q, i) => 
      i === index ? { ...q, [field]: value } : q
    );
    setNewExam({ ...newExam, questions: updatedQuestions });
  };

  const updateQuestionOption = (questionIndex, optionIndex, value) => {
    const updatedQuestions = newExam.questions.map((q, i) => {
      if (i === questionIndex) {
        const updatedOptions = [...q.options];
        updatedOptions[optionIndex] = value;
        return { ...q, options: updatedOptions };
      }
      return q;
    });
    setNewExam({ ...newExam, questions: updatedQuestions });
  };

  const removeQuestion = (index) => {
    const updatedQuestions = newExam.questions.filter((_, i) => i !== index);
    setNewExam({ ...newExam, questions: updatedQuestions });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'scheduled':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'active':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'completed':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      default:
        return 'bg-gray-100 text-gray-600 border-gray-200';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'scheduled':
        return <Clock className="w-4 h-4" />;
      case 'active':
        return <Play className="w-4 h-4" />;
      case 'completed':
        return <CheckCircle className="w-4 h-4" />;
      default:
        return <Pause className="w-4 h-4" />;
    }
  };

  if (loading) {
    return (
      <div className="p-8 animate-pulse">
        <div className="h-8 bg-gray-300 rounded w-1/3 mb-6"></div>
        <div className="grid gap-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white p-6 rounded-xl h-48"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 bg-gradient-to-br from-gray-50 to-indigo-50 min-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
            Exam Automation System
          </h1>
          <p className="text-gray-600 mt-2">AI-powered exam creation, proctoring, and auto-grading</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-6 py-3 rounded-lg hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 flex items-center space-x-2 shadow-lg"
        >
          <Plus className="w-5 h-5" />
          <span>Create Exam</span>
        </button>
      </div>

      {/* Active Exams Alert */}
      {activeExams.length > 0 && (
        <div className="mb-8 bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-green-800 mb-4 flex items-center">
            <Play className="w-5 h-5 mr-2" />
            Live Exam Monitoring
          </h2>
          <div className="grid gap-4">
            {activeExams.map((exam) => (
              <div key={exam._id} className="bg-white rounded-lg p-4 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-medium text-gray-900">{exam.title}</h3>
                  <div className="flex items-center space-x-4">
                    <span className="text-sm text-gray-600">
                      Time Remaining: {exam.timeRemaining} min
                    </span>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                      <span className="text-sm font-medium text-green-700">Live</span>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-indigo-600">{exam.participants}</p>
                    <p className="text-xs text-gray-500">Total Participants</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-green-600">{exam.completed}</p>
                    <p className="text-xs text-gray-500">Completed</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-yellow-600">{exam.proctoring.violations}</p>
                    <p className="text-xs text-gray-500">Violations Detected</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-red-600">{exam.proctoring.flaggedSubmissions}</p>
                    <p className="text-xs text-gray-500">Flagged Submissions</p>
                  </div>
                </div>
                <div className="mt-3">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-gradient-to-r from-indigo-500 to-purple-500 h-2 rounded-full" 
                      style={{ width: `${(exam.completed / exam.participants) * 100}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-gray-500 mt-1 text-center">
                    {Math.round((exam.completed / exam.participants) * 100)}% Completion Rate
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Exams List */}
      <div className="grid gap-6">
        {exams.map((exam) => (
          <div key={exam._id} className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
            <div className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{exam.title}</h3>
                  <p className="text-gray-600 mb-3">{exam.description}</p>
                  <div className="flex items-center space-x-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium border flex items-center space-x-1 ${getStatusColor(exam.status)}`}>
                      {getStatusIcon(exam.status)}
                      <span>{exam.status}</span>
                    </span>
                    <span className="text-sm text-gray-600">
                      Scheduled: {new Date(exam.scheduledDate).toLocaleDateString()} at {new Date(exam.scheduledDate).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-center space-x-2 mb-2">
                    <button className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors duration-200 text-sm">
                      View Details
                    </button>
                    <button className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors duration-200 text-sm">
                      View Results
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-4">
                <div className="bg-indigo-50 p-3 rounded-lg text-center">
                  <div className="flex items-center justify-center mb-1">
                    <Clock className="w-4 h-4 text-indigo-600 mr-1" />
                  </div>
                  <p className="text-lg font-bold text-indigo-600">{exam.duration} min</p>
                  <p className="text-xs text-gray-600">Duration</p>
                </div>
                <div className="bg-purple-50 p-3 rounded-lg text-center">
                  <div className="flex items-center justify-center mb-1">
                    <BookOpen className="w-4 h-4 text-purple-600 mr-1" />
                  </div>
                  <p className="text-lg font-bold text-purple-600">{exam.questions}</p>
                  <p className="text-xs text-gray-600">Questions</p>
                </div>
                <div className="bg-green-50 p-3 rounded-lg text-center">
                  <div className="flex items-center justify-center mb-1">
                    <BarChart3 className="w-4 h-4 text-green-600 mr-1" />
                  </div>
                  <p className="text-lg font-bold text-green-600">{exam.totalMarks}</p>
                  <p className="text-xs text-gray-600">Total Marks</p>
                </div>
                <div className="bg-yellow-50 p-3 rounded-lg text-center">
                  <div className="flex items-center justify-center mb-1">
                    <Users className="w-4 h-4 text-yellow-600 mr-1" />
                  </div>
                  <p className="text-lg font-bold text-yellow-600">{exam.participants}</p>
                  <p className="text-xs text-gray-600">Participants</p>
                </div>
                <div className="bg-blue-50 p-3 rounded-lg text-center">
                  <div className="flex items-center justify-center mb-1">
                    <CheckCircle className="w-4 h-4 text-blue-600 mr-1" />
                  </div>
                  <p className="text-lg font-bold text-blue-600">
                    {exam.status === 'completed' ? exam.averageScore.toFixed(1) : exam.completed}
                  </p>
                  <p className="text-xs text-gray-600">
                    {exam.status === 'completed' ? 'Avg Score' : 'Completed'}
                  </p>
                </div>
              </div>

              {exam.status === 'completed' && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-2">Exam Results Summary</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="text-center">
                      <p className="text-xl font-bold text-green-600">
                        {Math.round((exam.participants * 0.72))}
                      </p>
                      <p className="text-xs text-gray-600">Passed</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xl font-bold text-red-600">
                        {exam.participants - Math.round((exam.participants * 0.72))}
                      </p>
                      <p className="text-xs text-gray-600">Failed</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xl font-bold text-blue-600">
                        {Math.round((exam.participants * 0.72) / exam.participants * 100)}%
                      </p>
                      <p className="text-xs text-gray-600">Pass Rate</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Create Exam Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b bg-gradient-to-r from-indigo-50 to-purple-50">
              <h2 className="text-2xl font-bold text-gray-900">Create New Exam</h2>
              <p className="text-gray-600 mt-1">Set up automated exam with AI-powered features</p>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Exam Title</label>
                  <input
                    type="text"
                    value={newExam.title}
                    onChange={(e) => setNewExam({ ...newExam, title: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="Enter exam title"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Scheduled Date & Time</label>
                  <input
                    type="datetime-local"
                    value={newExam.scheduledDate}
                    onChange={(e) => setNewExam({ ...newExam, scheduledDate: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <textarea
                  value={newExam.description}
                  onChange={(e) => setNewExam({ ...newExam, description: e.target.value })}
                  rows="3"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="Enter exam description"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Duration (minutes)</label>
                  <input
                    type="number"
                    value={newExam.duration}
                    onChange={(e) => setNewExam({ ...newExam, duration: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Total Marks</label>
                  <input
                    type="number"
                    value={newExam.totalMarks}
                    onChange={(e) => setNewExam({ ...newExam, totalMarks: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Passing Marks</label>
                  <input
                    type="number"
                    value={newExam.passingMarks}
                    onChange={(e) => setNewExam({ ...newExam, passingMarks: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>
              </div>

              {/* Questions Section */}
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Questions</h3>
                  <button
                    onClick={addQuestion}
                    className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors duration-200 flex items-center space-x-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Question</span>
                  </button>
                </div>

                <div className="space-y-4 max-h-60 overflow-y-auto">
                  {newExam.questions.map((question, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-center mb-3">
                        <h4 className="font-medium text-gray-900">Question {index + 1}</h4>
                        <button
                          onClick={() => removeQuestion(index)}
                          className="text-red-600 hover:text-red-700"
                        >
                          Remove
                        </button>
                      </div>
                      
                      <div className="space-y-3">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Question</label>
                          <textarea
                            value={question.question}
                            onChange={(e) => updateQuestion(index, 'question', e.target.value)}
                            rows="2"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                            placeholder="Enter question"
                          />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                            <select
                              value={question.type}
                              onChange={(e) => updateQuestion(index, 'type', e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                            >
                              <option value="multiple-choice">Multiple Choice</option>
                              <option value="true-false">True/False</option>
                              <option value="short-answer">Short Answer</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Marks</label>
                            <input
                              type="number"
                              value={question.marks}
                              onChange={(e) => updateQuestion(index, 'marks', parseInt(e.target.value))}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                            />
                          </div>
                        </div>

                        {question.type === 'multiple-choice' && (
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Options</label>
                            <div className="space-y-2">
                              {question.options.map((option, optionIndex) => (
                                <div key={optionIndex} className="flex items-center space-x-2">
                                  <input
                                    type="radio"
                                    name={`correct-${index}`}
                                    checked={question.correctAnswer === optionIndex}
                                    onChange={() => updateQuestion(index, 'correctAnswer', optionIndex)}
                                    className="text-indigo-600 focus:ring-indigo-500"
                                  />
                                  <input
                                    type="text"
                                    value={option}
                                    onChange={(e) => updateQuestionOption(index, optionIndex, e.target.value)}
                                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                    placeholder={`Option ${optionIndex + 1}`}
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-6 border-t flex justify-end space-x-4">
              <button
                onClick={() => setShowCreateModal(false)}
                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200"
              >
                Cancel
              </button>
              <button
                onClick={createExam}
                disabled={!newExam.title || !newExam.scheduledDate}
                className="px-6 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Create Exam
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExamAutomation;