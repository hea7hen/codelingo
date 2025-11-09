import { useEffect, useState } from "react";
import "@/App.css";
import axios from "axios";
import { Flame, Zap, Trophy, Lock, CheckCircle2, Star, Award, TrendingUp, BookOpen } from "lucide-react";
import { Progress } from "@/components/ui/progress";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [progress, setProgress] = useState(null);
  const [learningPaths, setLearningPaths] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [selectedPath, setSelectedPath] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('home'); // 'home' or 'lessons' or 'achievements'

  const fetchData = async () => {
    try {
      const [progressRes, pathsRes, achievementsRes] = await Promise.all([
        axios.get(`${API}/progress`),
        axios.get(`${API}/learning-paths`),
        axios.get(`${API}/achievements`)
      ]);
      
      setProgress(progressRes.data);
      setLearningPaths(pathsRes.data);
      setAchievements(achievementsRes.data);
      setLoading(false);
    } catch (e) {
      console.error("Error fetching data:", e);
      setLoading(false);
    }
  };

  const fetchLessons = async (pathType) => {
    try {
      const response = await axios.get(`${API}/lessons/${pathType}`);
      setLessons(response.data);
    } catch (e) {
      console.error("Error fetching lessons:", e);
    }
  };

  const handleSelectPath = async (path) => {
    setSelectedPath(path);
    await fetchLessons(path.path_type);
    setView('lessons');
  };

  const handleCompleteLesson = async (lesson) => {
    if (lesson.locked || lesson.completed) return;
    
    try {
      await axios.post(`${API}/complete-lesson`, {
        lesson_id: lesson.id,
        path_type: lesson.path_type,
        xp_earned: lesson.xp_reward
      });
      
      // Refresh all data
      await fetchData();
      await fetchLessons(lesson.path_type);
    } catch (e) {
      console.error("Error completing lesson:", e);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-2xl font-bold text-gray-700 animate-pulse" data-testid="loading-state">Loading CodeLingo...</div>
      </div>
    );
  }

  const dailyGoalProgress = progress ? (progress.daily_progress / progress.daily_goal) * 100 : 0;
  const unlockedCount = achievements.filter(a => a.unlocked).length;

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white border-b-2 border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => setView('home')} data-testid="app-logo">
              <div className="w-12 h-12 bg-duolingo-green rounded-xl flex items-center justify-center shadow-lg">
                <BookOpen className="w-7 h-7 text-white" strokeWidth={2.5} />
              </div>
              <h1 className="text-3xl font-black text-duolingo-green" data-testid="app-title">CodeLingo</h1>
            </div>
            
            {/* Stats */}
            <div className="flex items-center gap-4">
              <button 
                className="flex items-center gap-2 hover:bg-gray-100 px-3 py-2 rounded-xl transition-colors"
                onClick={() => setView('achievements')}
                data-testid="achievements-button"
              >
                <Trophy className="w-5 h-5 text-yellow-500" />
                <span className="font-bold text-gray-700">{unlockedCount}</span>
              </button>
              
              <div className="flex items-center gap-2 bg-orange-100 px-3 py-2 rounded-xl" data-testid="streak-counter">
                <Flame className="w-5 h-5 text-orange-500" />
                <span className="font-bold text-orange-700">{progress?.current_streak || 0}</span>
              </div>
              
              <div className="flex items-center gap-2 bg-yellow-100 px-3 py-2 rounded-xl" data-testid="xp-display">
                <Zap className="w-5 h-5 text-yellow-600" />
                <span className="font-bold text-yellow-700">{progress?.total_xp || 0}</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {view === 'home' && (
          <>
            {/* Daily Goal */}
            <div className="bg-gradient-to-br from-green-50 to-blue-50 rounded-3xl p-6 mb-8 border-2 border-gray-200" data-testid="daily-goal-tracker">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-2xl font-black text-gray-800 mb-1">Daily Goal</h2>
                  <p className="text-gray-600">{progress?.daily_progress || 0} / {progress?.daily_goal || 20} XP</p>
                </div>
                <div className="text-right">
                  <div className="text-4xl font-black text-duolingo-green">{Math.min(100, Math.round(dailyGoalProgress))}%</div>
                  {dailyGoalProgress >= 100 && <div className="text-sm font-bold text-green-600 mt-1" data-testid="goal-complete-badge">Goal Complete! 🎉</div>}
                </div>
              </div>
              <Progress value={dailyGoalProgress} className="h-4 bg-gray-200" data-testid="daily-progress-bar" />
            </div>

            {/* Learning Paths */}
            <div className="mb-8">
              <h2 className="text-3xl font-black text-gray-800 mb-6">Choose your path</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {learningPaths.map((path) => {
                  const pathProgress = (path.lessons_completed / path.total_lessons) * 100;
                  
                  return (
                    <div 
                      key={path.id}
                      data-testid={`learning-path-${path.path_type.toLowerCase().replace('/', '-')}`}
                      className="bg-white border-2 border-gray-200 rounded-3xl p-6 hover:border-duolingo-green hover:shadow-xl cursor-pointer transition-all group"
                      onClick={() => handleSelectPath(path)}
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h3 className="text-2xl font-black text-gray-800 mb-1 group-hover:text-duolingo-green transition-colors">{path.path_type}</h3>
                          <p className="text-gray-600 text-sm">{path.lessons_completed} / {path.total_lessons} lessons</p>
                        </div>
                        {path.is_active && (
                          <span className="bg-duolingo-green text-white text-xs font-bold px-3 py-1 rounded-full" data-testid="active-badge">Active</span>
                        )}
                      </div>
                      
                      <Progress value={pathProgress} className="h-3 mb-4 bg-gray-200" data-testid={`progress-${path.path_type.toLowerCase().replace('/', '-')}`} />
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Star className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                          <span className="font-bold text-gray-700">{path.xp_earned} XP</span>
                        </div>
                        <div className="text-sm font-bold text-duolingo-green">Start →</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Achievements Preview */}
            <div className="bg-gradient-to-br from-yellow-50 to-orange-50 rounded-3xl p-6 border-2 border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-black text-gray-800">Achievements</h2>
                <button 
                  className="text-duolingo-green font-bold hover:underline"
                  onClick={() => setView('achievements')}
                  data-testid="view-all-achievements"
                >
                  View All →
                </button>
              </div>
              <div className="grid grid-cols-4 md:grid-cols-8 gap-4">
                {achievements.slice(0, 8).map((ach) => (
                  <div 
                    key={ach.id}
                    className={`aspect-square rounded-2xl flex items-center justify-center text-4xl border-2 transition-all ${
                      ach.unlocked 
                        ? 'bg-white border-yellow-400 shadow-lg hover:scale-110' 
                        : 'bg-gray-100 border-gray-300 grayscale opacity-50'
                    }`}
                    title={ach.title}
                    data-testid={`achievement-${ach.achievement_type}`}
                  >
                    {ach.unlocked ? ach.icon : '🔒'}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {view === 'lessons' && selectedPath && (
          <>
            <button 
              className="mb-6 text-duolingo-green font-bold hover:underline flex items-center gap-2"
              onClick={() => setView('home')}
              data-testid="back-to-home"
            >
              ← Back to paths
            </button>
            
            <div className="mb-6">
              <h2 className="text-4xl font-black text-gray-800 mb-2">{selectedPath.path_type}</h2>
              <p className="text-gray-600">Complete lessons to earn XP and unlock achievements!</p>
            </div>

            <div className="space-y-4">
              {lessons.map((lesson, idx) => (
                <div 
                  key={lesson.id}
                  data-testid={`lesson-${lesson.level}`}
                  className={`relative bg-white border-2 rounded-3xl p-6 transition-all ${
                    lesson.locked 
                      ? 'border-gray-300 opacity-60' 
                      : lesson.completed
                      ? 'border-green-400 bg-green-50'
                      : 'border-duolingo-green hover:shadow-xl cursor-pointer'
                  }`}
                  onClick={() => handleCompleteLesson(lesson)}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-2xl ${
                      lesson.locked 
                        ? 'bg-gray-200' 
                        : lesson.completed
                        ? 'bg-green-500'
                        : 'bg-duolingo-green'
                    }`}>
                      {lesson.locked ? <Lock className="w-8 h-8 text-gray-500" /> : lesson.completed ? <CheckCircle2 className="w-8 h-8 text-white" /> : <Star className="w-8 h-8 text-white" />}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="text-2xl font-black text-gray-800">Level {lesson.level}: {lesson.title}</h3>
                        {lesson.completed && <span className="text-sm font-bold text-green-600" data-testid="lesson-completed">✓ Completed</span>}
                      </div>
                      <p className="text-gray-600">{lesson.description}</p>
                    </div>
                    
                    <div className="text-right">
                      <div className="flex items-center gap-2 bg-yellow-100 px-4 py-2 rounded-full">
                        <Zap className="w-5 h-5 text-yellow-600" />
                        <span className="font-black text-yellow-700">{lesson.xp_reward} XP</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {view === 'achievements' && (
          <>
            <button 
              className="mb-6 text-duolingo-green font-bold hover:underline flex items-center gap-2"
              onClick={() => setView('home')}
              data-testid="back-to-home-from-achievements"
            >
              ← Back to home
            </button>
            
            <div className="mb-8">
              <h2 className="text-4xl font-black text-gray-800 mb-2">Your Achievements</h2>
              <p className="text-gray-600">You've unlocked {unlockedCount} out of {achievements.length} achievements!</p>
              <Progress value={(unlockedCount / achievements.length) * 100} className="h-4 mt-4 bg-gray-200" data-testid="achievement-progress" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {achievements.map((ach) => (
                <div 
                  key={ach.id}
                  data-testid={`achievement-card-${ach.achievement_type}`}
                  className={`rounded-3xl p-6 border-2 transition-all ${
                    ach.unlocked 
                      ? 'bg-gradient-to-br from-yellow-50 to-orange-50 border-yellow-400 shadow-lg' 
                      : 'bg-gray-50 border-gray-300'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-4xl border-2 ${
                      ach.unlocked 
                        ? 'bg-white border-yellow-400' 
                        : 'bg-gray-200 border-gray-400 grayscale'
                    }`}>
                      {ach.unlocked ? ach.icon : '🔒'}
                    </div>
                    
                    <div className="flex-1">
                      <h3 className="text-xl font-black text-gray-800 mb-1">{ach.title}</h3>
                      <p className="text-gray-600 text-sm mb-3">{ach.description}</p>
                      
                      {ach.unlocked ? (
                        <div className="text-sm font-bold text-green-600">✓ Unlocked!</div>
                      ) : (
                        <div className="text-sm text-gray-500">Progress: {ach.progress} / {ach.required}</div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Encouraging Footer */}
      {view === 'home' && (
        <div className="text-center py-12">
          <p className="text-2xl font-black text-duolingo-green mb-2" data-testid="encouragement-message">Keep going, you're doing amazing! 🚀</p>
          <p className="text-gray-600">Every lesson brings you closer to your coding goals</p>
        </div>
      )}
    </div>
  );
}

export default App;