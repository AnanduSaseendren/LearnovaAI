import React, { useState, useEffect } from 'react';
import { Users, Star, MapPin, Clock, Target, Zap, CheckCircle, XCircle, Plus } from 'lucide-react';
import api from '../services/api';

const MentorMatching = () => {
  const [mentors, setMentors] = useState([]);
  const [interns, setInterns] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedIntern, setSelectedIntern] = useState(null);
  const [suggestedMentors, setSuggestedMentors] = useState([]);
  const [showMatchModal, setShowMatchModal] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [mentorsRes, internsRes, matchesRes] = await Promise.all([
        api.get('/users?role=mentor'),
        api.get('/users?role=intern'),
        api.get('/mentoring/matches')
      ]);

      setMentors(mentorsRes.data);
      setInterns(internsRes.data);
      setMatches(matchesRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      // Mock data for demonstration
      setMentors([
        {
          _id: '1',
          name: 'Dr. Sarah Johnson',
          email: 'sarah@example.com',
          avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face',
          skills: ['React', 'Node.js', 'MongoDB', 'AWS'],
          experience: 8,
          rating: 4.9,
          specialization: 'Full Stack Development',
          availability: 'Available',
          mentees: 3,
          maxMentees: 5,
          timezone: 'EST',
          bio: 'Experienced full-stack developer with expertise in modern web technologies.'
        },
        {
          _id: '2',
          name: 'Michael Chen',
          email: 'michael@example.com',
          avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face',
          skills: ['Python', 'Machine Learning', 'Data Science', 'TensorFlow'],
          experience: 6,
          rating: 4.8,
          specialization: 'AI/ML Engineering',
          availability: 'Available',
          mentees: 2,
          maxMentees: 4,
          timezone: 'PST',
          bio: 'AI/ML engineer passionate about teaching data science and machine learning.'
        },
        {
          _id: '3',
          name: 'Emily Rodriguez',
          email: 'emily@example.com',
          avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face',
          skills: ['UI/UX', 'Figma', 'React', 'CSS', 'Design Systems'],
          experience: 5,
          rating: 4.7,
          specialization: 'UI/UX Design',
          availability: 'Limited',
          mentees: 4,
          maxMentees: 4,
          timezone: 'MST',
          bio: 'Creative UI/UX designer with focus on user-centered design principles.'
        }
      ]);

      setInterns([
        {
          _id: '1',
          name: 'Alice Johnson',
          email: 'alice@example.com',
          avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&h=150&fit=crop&crop=face',
          skills: ['HTML', 'CSS', 'JavaScript'],
          interests: ['React', 'Frontend Development'],
          level: 'Beginner',
          goals: 'Become proficient in React development',
          timezone: 'EST',
          hasMatch: false
        },
        {
          _id: '2',
          name: 'Bob Smith',
          email: 'bob@example.com',
          avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
          skills: ['Python', 'SQL', 'Data Analysis'],
          interests: ['Machine Learning', 'Data Science'],
          level: 'Intermediate',
          goals: 'Build ML models and work with real datasets',
          timezone: 'PST',
          hasMatch: true
        },
        {
          _id: '3',
          name: 'Carol Davis',
          email: 'carol@example.com',
          avatar: 'https://images.unsplash.com/photo-1489424731084-a5d8b219a5bb?w=150&h=150&fit=crop&crop=face',
          skills: ['Photoshop', 'Illustrator', 'Basic HTML'],
          interests: ['UI Design', 'User Experience'],
          level: 'Beginner',
          goals: 'Learn modern design tools and prototyping',
          timezone: 'EST',
          hasMatch: false
        }
      ]);

      setMatches([
        {
          _id: '1',
          intern: { _id: '2', name: 'Bob Smith' },
          mentor: { _id: '2', name: 'Michael Chen' },
          matchScore: 95,
          status: 'active',
          createdAt: '2024-01-15T10:00:00Z',
          nextMeeting: '2024-01-20T14:00:00Z'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const generateMatches = async (internId) => {
    try {
      const response = await api.post(`/mentoring/suggest-matches/${internId}`);
      setSuggestedMentors(response.data);
    } catch (error) {
      console.error('Error generating matches:', error);
      // AI-powered matching simulation
      const intern = interns.find(i => i._id === internId);
      if (intern) {
        const scores = mentors
          .filter(mentor => mentor.mentees < mentor.maxMentees)
          .map(mentor => {
            let score = 0;
            
            // Skill matching
            const commonSkills = mentor.skills.filter(skill => 
              intern.interests.some(interest => 
                interest.toLowerCase().includes(skill.toLowerCase()) ||
                skill.toLowerCase().includes(interest.toLowerCase())
              )
            );
            score += commonSkills.length * 25;
            
            // Experience matching
            if (intern.level === 'Beginner' && mentor.experience >= 5) score += 20;
            if (intern.level === 'Intermediate' && mentor.experience >= 3) score += 25;
            if (intern.level === 'Advanced' && mentor.experience >= 7) score += 15;
            
            // Availability bonus
            if (mentor.availability === 'Available') score += 15;
            
            // Rating bonus
            score += mentor.rating * 5;
            
            // Timezone matching
            if (mentor.timezone === intern.timezone) score += 10;
            
            return {
              ...mentor,
              matchScore: Math.min(100, score),
              commonSkills
            };
          })
          .sort((a, b) => b.matchScore - a.matchScore);
        
        setSuggestedMentors(scores);
      }
    }
    setShowMatchModal(true);
  };

  const createMatch = async (mentorId, internId) => {
    try {
      const response = await api.post('/mentoring/matches', {
        mentorId,
        internId
      });
      
      setMatches([...matches, response.data]);
      setInterns(interns.map(intern => 
        intern._id === internId ? { ...intern, hasMatch: true } : intern
      ));
      setShowMatchModal(false);
    } catch (error) {
      console.error('Error creating match:', error);
    }
  };

  const getAvailabilityColor = (availability) => {
    switch (availability) {
      case 'Available':
        return 'bg-green-100 text-green-800';
      case 'Limited':
        return 'bg-yellow-100 text-yellow-800';
      case 'Busy':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getLevelColor = (level) => {
    switch (level) {
      case 'Beginner':
        return 'bg-blue-100 text-blue-800';
      case 'Intermediate':
        return 'bg-purple-100 text-purple-800';
      case 'Advanced':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="p-8 animate-pulse">
        <div className="h-8 bg-gray-300 rounded w-1/3 mb-6"></div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white p-6 rounded-xl h-64"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 bg-gradient-to-br from-gray-50 to-purple-50 min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
          AI-Powered Mentor Matching
        </h1>
        <p className="text-gray-600 mt-2">Intelligent mentor-mentee pairing based on skills, goals, and compatibility</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Mentors</p>
              <p className="text-3xl font-bold text-purple-600">{mentors.length}</p>
            </div>
            <Users className="w-12 h-12 text-purple-500" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Available Mentors</p>
              <p className="text-3xl font-bold text-green-600">
                {mentors.filter(m => m.availability === 'Available').length}
              </p>
            </div>
            <CheckCircle className="w-12 h-12 text-green-500" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Active Matches</p>
              <p className="text-3xl font-bold text-blue-600">{matches.length}</p>
            </div>
            <Target className="w-12 h-12 text-blue-500" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Unmatched Interns</p>
              <p className="text-3xl font-bold text-orange-600">
                {interns.filter(i => !i.hasMatch).length}
              </p>
            </div>
            <XCircle className="w-12 h-12 text-orange-500" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Mentors */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-purple-50 to-blue-50 px-6 py-4 border-b">
            <h2 className="text-xl font-bold text-gray-900 flex items-center">
              <Users className="w-6 h-6 mr-2 text-purple-600" />
              Available Mentors
            </h2>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              {mentors.map((mentor) => (
                <div key={mentor._id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow duration-200">
                  <div className="flex items-start space-x-4">
                    <img
                      src={mentor.avatar}
                      alt={mentor.name}
                      className="w-16 h-16 rounded-full object-cover"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold text-gray-900">{mentor.name}</h3>
                        <div className="flex items-center space-x-2">
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${getAvailabilityColor(mentor.availability)}`}>
                            {mentor.availability}
                          </span>
                          <div className="flex items-center">
                            <Star className="w-4 h-4 text-yellow-400 fill-current" />
                            <span className="text-sm text-gray-600 ml-1">{mentor.rating}</span>
                          </div>
                        </div>
                      </div>
                      
                      <p className="text-sm text-gray-600 mb-2">{mentor.specialization}</p>
                      <p className="text-xs text-gray-500 mb-3">{mentor.bio}</p>
                      
                      <div className="flex flex-wrap gap-1 mb-3">
                        {mentor.skills.map((skill) => (
                          <span key={skill} className="px-2 py-1 bg-purple-100 text-purple-700 text-xs rounded-full">
                            {skill}
                          </span>
                        ))}
                      </div>
                      
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <span className="flex items-center">
                          <Clock className="w-3 h-3 mr-1" />
                          {mentor.experience} years exp
                        </span>
                        <span className="flex items-center">
                          <Target className="w-3 h-3 mr-1" />
                          {mentor.mentees}/{mentor.maxMentees} mentees
                        </span>
                        <span className="flex items-center">
                          <MapPin className="w-3 h-3 mr-1" />
                          {mentor.timezone}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Interns */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-blue-50 to-green-50 px-6 py-4 border-b">
            <h2 className="text-xl font-bold text-gray-900 flex items-center">
              <Target className="w-6 h-6 mr-2 text-blue-600" />
              Interns Seeking Mentors
            </h2>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              {interns.map((intern) => (
                <div key={intern._id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow duration-200">
                  <div className="flex items-start space-x-4">
                    <img
                      src={intern.avatar}
                      alt={intern.name}
                      className="w-16 h-16 rounded-full object-cover"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold text-gray-900">{intern.name}</h3>
                        <div className="flex items-center space-x-2">
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${getLevelColor(intern.level)}`}>
                            {intern.level}
                          </span>
                          {intern.hasMatch ? (
                            <CheckCircle className="w-5 h-5 text-green-500" />
                          ) : (
                            <button
                              onClick={() => {
                                setSelectedIntern(intern);
                                generateMatches(intern._id);
                              }}
                              className="bg-gradient-to-r from-purple-600 to-blue-600 text-white px-3 py-1 rounded-lg text-xs hover:from-purple-700 hover:to-blue-700 transition-all duration-200 flex items-center space-x-1"
                            >
                              <Zap className="w-3 h-3" />
                              <span>Find Match</span>
                            </button>
                          )}
                        </div>
                      </div>
                      
                      <p className="text-sm text-gray-600 mb-2">{intern.goals}</p>
                      
                      <div className="mb-3">
                        <p className="text-xs text-gray-500 mb-1">Current Skills:</p>
                        <div className="flex flex-wrap gap-1 mb-2">
                          {intern.skills.map((skill) => (
                            <span key={skill} className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">
                              {skill}
                            </span>
                          ))}
                        </div>
                        
                        <p className="text-xs text-gray-500 mb-1">Interests:</p>
                        <div className="flex flex-wrap gap-1">
                          {intern.interests.map((interest) => (
                            <span key={interest} className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">
                              {interest}
                            </span>
                          ))}
                        </div>
                      </div>
                      
                      <div className="flex items-center text-xs text-gray-500">
                        <MapPin className="w-3 h-3 mr-1" />
                        {intern.timezone}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Active Matches */}
      {matches.length > 0 && (
        <div className="mt-8 bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-green-50 to-blue-50 px-6 py-4 border-b">
            <h2 className="text-xl font-bold text-gray-900 flex items-center">
              <CheckCircle className="w-6 h-6 mr-2 text-green-600" />
              Active Mentor-Mentee Matches
            </h2>
          </div>
          <div className="p-6">
            <div className="grid gap-4">
              {matches.map((match) => (
                <div key={match._id} className="border border-gray-200 rounded-lg p-4 bg-gradient-to-r from-green-50 to-blue-50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="text-center">
                        <p className="font-semibold text-gray-900">{match.mentor.name}</p>
                        <p className="text-xs text-gray-500">Mentor</p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full flex items-center justify-center">
                          <Users className="w-4 h-4 text-white" />
                        </div>
                        <div className="text-center">
                          <p className="text-lg font-bold text-green-600">{match.matchScore}%</p>
                          <p className="text-xs text-gray-500">Match</p>
                        </div>
                      </div>
                      <div className="text-center">
                        <p className="font-semibold text-gray-900">{match.intern.name}</p>
                        <p className="text-xs text-gray-500">Intern</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="px-3 py-1 bg-green-100 text-green-800 text-sm font-medium rounded-full">
                        {match.status}
                      </span>
                      <p className="text-xs text-gray-500 mt-1">
                        Next meeting: {new Date(match.nextMeeting).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Match Suggestions Modal */}
      {showMatchModal && selectedIntern && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b bg-gradient-to-r from-purple-50 to-blue-50">
              <h2 className="text-2xl font-bold text-gray-900 flex items-center">
                <Zap className="w-6 h-6 mr-2 text-purple-600" />
                AI-Powered Match Suggestions for {selectedIntern.name}
              </h2>
              <p className="text-gray-600 mt-1">Based on skills, interests, and compatibility analysis</p>
            </div>

            <div className="p-6">
              <div className="space-y-4">
                {suggestedMentors.map((mentor) => (
                  <div key={mentor._id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow duration-200">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-4 flex-1">
                        <img
                          src={mentor.avatar}
                          alt={mentor.name}
                          className="w-16 h-16 rounded-full object-cover"
                        />
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-2">
                            <h3 className="font-semibold text-gray-900">{mentor.name}</h3>
                            <div className="flex items-center space-x-2">
                              <div className="text-center">
                                <p className="text-2xl font-bold text-purple-600">{mentor.matchScore}%</p>
                                <p className="text-xs text-gray-500">Match Score</p>
                              </div>
                            </div>
                          </div>
                          
                          <p className="text-sm text-gray-600 mb-2">{mentor.specialization}</p>
                          
                          {mentor.commonSkills && mentor.commonSkills.length > 0 && (
                            <div className="mb-3">
                              <p className="text-xs text-gray-500 mb-1">Common Skills/Interests:</p>
                              <div className="flex flex-wrap gap-1">
                                {mentor.commonSkills.map((skill) => (
                                  <span key={skill} className="px-2 py-1 bg-purple-100 text-purple-700 text-xs rounded-full">
                                    {skill}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                          
                          <div className="flex items-center justify-between text-xs text-gray-500">
                            <span className="flex items-center">
                              <Star className="w-3 h-3 mr-1 text-yellow-400 fill-current" />
                              {mentor.rating} rating
                            </span>
                            <span className="flex items-center">
                              <Clock className="w-3 h-3 mr-1" />
                              {mentor.experience} years exp
                            </span>
                            <span className="flex items-center">
                              <Target className="w-3 h-3 mr-1" />
                              {mentor.mentees}/{mentor.maxMentees} mentees
                            </span>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => createMatch(mentor._id, selectedIntern._id)}
                        className="ml-4 bg-gradient-to-r from-purple-600 to-blue-600 text-white px-4 py-2 rounded-lg hover:from-purple-700 hover:to-blue-700 transition-all duration-200 flex items-center space-x-2"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Create Match</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 border-t flex justify-end">
              <button
                onClick={() => setShowMatchModal(false)}
                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MentorMatching;