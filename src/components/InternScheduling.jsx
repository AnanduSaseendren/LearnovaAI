import React, { useState, useEffect } from 'react';
import { Calendar, Clock, Plus, Edit, Trash2, Users, Target, CheckCircle, AlertCircle } from 'lucide-react';
import { format, addDays, startOfWeek } from 'date-fns';
import api from '../services/api';

const InternScheduling = () => {
  const [schedules, setSchedules] = useState([]);
  const [interns, setInterns] = useState([]);
  const [selectedWeek, setSelectedWeek] = useState(new Date());
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [newSchedule, setNewSchedule] = useState({
    internId: '',
    tasks: [],
    week: '',
    status: 'pending'
  });

  useEffect(() => {
    fetchSchedules();
    fetchInterns();
  }, [selectedWeek]);

  const fetchSchedules = async () => {
    try {
      const weekStart = startOfWeek(selectedWeek);
      const response = await api.get(`/schedules?week=${weekStart.toISOString()}`);
      setSchedules(response.data);
    } catch (error) {
      console.error('Error fetching schedules:', error);
      // Mock data for demonstration
      setSchedules([
        {
          _id: '1',
          intern: { _id: '1', name: 'Alice Johnson', email: 'alice@example.com' },
          tasks: [
            { id: '1', title: 'React Components', description: 'Build reusable components', day: 'Monday', hours: 4, status: 'completed' },
            { id: '2', title: 'API Integration', description: 'Connect frontend to backend', day: 'Tuesday', hours: 6, status: 'in-progress' },
            { id: '3', title: 'Testing', description: 'Write unit tests', day: 'Wednesday', hours: 4, status: 'pending' },
          ],
          week: startOfWeek(selectedWeek).toISOString(),
          status: 'active'
        },
        {
          _id: '2',
          intern: { _id: '2', name: 'Bob Smith', email: 'bob@example.com' },
          tasks: [
            { id: '4', title: 'Database Design', description: 'Design MongoDB schemas', day: 'Monday', hours: 5, status: 'completed' },
            { id: '5', title: 'Backend APIs', description: 'Create REST endpoints', day: 'Tuesday', hours: 6, status: 'completed' },
            { id: '6', title: 'Documentation', description: 'Write API documentation', day: 'Friday', hours: 3, status: 'pending' },
          ],
          week: startOfWeek(selectedWeek).toISOString(),
          status: 'active'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const fetchInterns = async () => {
    try {
      const response = await api.get('/users?role=intern');
      setInterns(response.data);
    } catch (error) {
      console.error('Error fetching interns:', error);
      // Mock data
      setInterns([
        { _id: '1', name: 'Alice Johnson', email: 'alice@example.com' },
        { _id: '2', name: 'Bob Smith', email: 'bob@example.com' },
        { _id: '3', name: 'Carol Davis', email: 'carol@example.com' },
      ]);
    }
  };

  const createSchedule = async () => {
    try {
      const scheduleData = {
        ...newSchedule,
        week: startOfWeek(selectedWeek).toISOString()
      };
      
      const response = await api.post('/schedules', scheduleData);
      setSchedules([...schedules, response.data]);
      setShowCreateModal(false);
      setNewSchedule({ internId: '', tasks: [], week: '', status: 'pending' });
    } catch (error) {
      console.error('Error creating schedule:', error);
    }
  };

  const updateTaskStatus = async (scheduleId, taskId, newStatus) => {
    try {
      await api.patch(`/schedules/${scheduleId}/tasks/${taskId}`, { status: newStatus });
      
      setSchedules(schedules.map(schedule => 
        schedule._id === scheduleId 
          ? {
              ...schedule,
              tasks: schedule.tasks.map(task => 
                task.id === taskId ? { ...task, status: newStatus } : task
              )
            }
          : schedule
      ));
    } catch (error) {
      console.error('Error updating task status:', error);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'in-progress':
        return <Clock className="w-4 h-4 text-yellow-500" />;
      default:
        return <AlertCircle className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'in-progress':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default:
        return 'bg-gray-100 text-gray-600 border-gray-200';
    }
  };

  const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

  const addTask = () => {
    const newTask = {
      id: Date.now().toString(),
      title: '',
      description: '',
      day: 'Monday',
      hours: 4,
      status: 'pending'
    };
    setNewSchedule({
      ...newSchedule,
      tasks: [...newSchedule.tasks, newTask]
    });
  };

  const updateTask = (index, field, value) => {
    const updatedTasks = newSchedule.tasks.map((task, i) => 
      i === index ? { ...task, [field]: value } : task
    );
    setNewSchedule({ ...newSchedule, tasks: updatedTasks });
  };

  const removeTask = (index) => {
    const updatedTasks = newSchedule.tasks.filter((_, i) => i !== index);
    setNewSchedule({ ...newSchedule, tasks: updatedTasks });
  };

  if (loading) {
    return (
      <div className="p-8 animate-pulse">
        <div className="h-8 bg-gray-300 rounded w-1/3 mb-6"></div>
        <div className="grid gap-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white p-6 rounded-xl h-40"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 bg-gradient-to-br from-gray-50 to-blue-50 min-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-green-600 bg-clip-text text-transparent">
            Intern Scheduling
          </h1>
          <p className="text-gray-600 mt-2">AI-powered weekly schedule management for interns</p>
        </div>
        <div className="flex space-x-4">
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700">Week of:</label>
            <input
              type="date"
              value={format(selectedWeek, 'yyyy-MM-dd')}
              onChange={(e) => setSelectedWeek(new Date(e.target.value))}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-gradient-to-r from-blue-600 to-green-600 text-white px-6 py-2 rounded-lg hover:from-blue-700 hover:to-green-700 transition-all duration-200 flex items-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>Create Schedule</span>
          </button>
        </div>
      </div>

      {/* Schedules Grid */}
      <div className="grid gap-6">
        {schedules.map((schedule) => (
          <div key={schedule._id} className="bg-white rounded-xl shadow-lg overflow-hidden">
            <div className="bg-gradient-to-r from-blue-50 to-green-50 px-6 py-4 border-b">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                    <Users className="w-5 h-5 mr-2 text-blue-600" />
                    {schedule.intern.name}
                  </h3>
                  <p className="text-sm text-gray-600">{schedule.intern.email}</p>
                </div>
                <div className="flex items-center space-x-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    schedule.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {schedule.status}
                  </span>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">
                      {schedule.tasks.filter(t => t.status === 'completed').length}/{schedule.tasks.length} Completed
                    </p>
                    <div className="w-24 bg-gray-200 rounded-full h-2 mt-1">
                      <div 
                        className="bg-gradient-to-r from-blue-500 to-green-500 h-2 rounded-full" 
                        style={{ 
                          width: `${(schedule.tasks.filter(t => t.status === 'completed').length / schedule.tasks.length) * 100}%` 
                        }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                {weekDays.map((day) => {
                  const dayTasks = schedule.tasks.filter(task => task.day === day);
                  return (
                    <div key={day} className="border border-gray-200 rounded-lg p-4 min-h-[200px]">
                      <h4 className="font-semibold text-gray-900 mb-3 text-center border-b pb-2">
                        {day}
                      </h4>
                      <div className="space-y-2">
                        {dayTasks.map((task) => (
                          <div key={task.id} className={`p-3 rounded-lg border transition-all duration-200 hover:shadow-md ${getStatusColor(task.status)}`}>
                            <div className="flex items-center justify-between mb-1">
                              <h5 className="font-medium text-sm">{task.title}</h5>
                              {getStatusIcon(task.status)}
                            </div>
                            <p className="text-xs text-gray-600 mb-2">{task.description}</p>
                            <div className="flex justify-between items-center text-xs">
                              <span className="flex items-center">
                                <Clock className="w-3 h-3 mr-1" />
                                {task.hours}h
                              </span>
                              <select
                                value={task.status}
                                onChange={(e) => updateTaskStatus(schedule._id, task.id, e.target.value)}
                                className="text-xs border-none bg-transparent focus:ring-1 focus:ring-blue-500 rounded"
                              >
                                <option value="pending">Pending</option>
                                <option value="in-progress">In Progress</option>
                                <option value="completed">Completed</option>
                              </select>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Create Schedule Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b">
              <h2 className="text-2xl font-bold text-gray-900">Create Weekly Schedule</h2>
              <p className="text-gray-600 mt-1">Generate AI-powered schedule for intern</p>
            </div>

            <div className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Select Intern</label>
                <select
                  value={newSchedule.internId}
                  onChange={(e) => setNewSchedule({ ...newSchedule, internId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Choose an intern...</option>
                  {interns.map((intern) => (
                    <option key={intern._id} value={intern._id}>{intern.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Tasks</h3>
                  <button
                    onClick={addTask}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors duration-200 flex items-center space-x-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Task</span>
                  </button>
                </div>

                <div className="space-y-4">
                  {newSchedule.tasks.map((task, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Task Title</label>
                          <input
                            type="text"
                            value={task.title}
                            onChange={(e) => updateTask(index, 'title', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            placeholder="Enter task title"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Day</label>
                          <select
                            value={task.day}
                            onChange={(e) => updateTask(index, 'day', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          >
                            {weekDays.map((day) => (
                              <option key={day} value={day}>{day}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Hours</label>
                          <input
                            type="number"
                            min="1"
                            max="8"
                            value={task.hours}
                            onChange={(e) => updateTask(index, 'hours', parseInt(e.target.value))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                          <select
                            value={task.status}
                            onChange={(e) => updateTask(index, 'status', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          >
                            <option value="pending">Pending</option>
                            <option value="in-progress">In Progress</option>
                            <option value="completed">Completed</option>
                          </select>
                        </div>
                        <div className="flex items-end">
                          <button
                            onClick={() => removeTask(index)}
                            className="w-full bg-red-600 text-white px-3 py-2 rounded-lg hover:bg-red-700 transition-colors duration-200 flex items-center justify-center space-x-2"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                        <textarea
                          value={task.description}
                          onChange={(e) => updateTask(index, 'description', e.target.value)}
                          rows="2"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="Enter task description"
                        />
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
                onClick={createSchedule}
                disabled={!newSchedule.internId || newSchedule.tasks.length === 0}
                className="px-6 py-2 bg-gradient-to-r from-blue-600 to-green-600 text-white rounded-lg hover:from-blue-700 hover:to-green-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Create Schedule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InternScheduling;