import { useEffect, useState } from "react";
import "@/App.css";
import axios from "axios";
import { Flame, Zap, Target, Brain, Code, Monitor, Server, Sparkles } from "lucide-react";
import { Progress } from "@/components/ui/progress";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const pathIcons = {
  "AI/ML": Brain,
  "Fullstack": Code,
  "Frontend": Monitor,
  "Backend": Server
};

const pathColors = {
  "AI/ML": "from-purple-400 to-pink-400",
  "Fullstack": "from-blue-400 to-cyan-400",
  "Frontend": "from-orange-400 to-yellow-400",
  "Backend": "from-green-400 to-emerald-400"
};

const pathBgColors = {
  "AI/ML": "bg-purple-50",
  "Fullstack": "bg-blue-50",
  "Frontend": "bg-orange-50",
  "Backend": "bg-green-50"
};

const LearningPathCard = ({ path, onStart }) => {
  const Icon = pathIcons[path.path_type];
  const progress = (path.lessons_completed / path.total_lessons) * 100;
  
  return (
    <div 
      data-testid={`learning-path-${path.path_type.toLowerCase().replace('/', '-')}`}
      className={`${pathBgColors[path.path_type]} rounded-3xl p-6 hover:scale-105 hover:shadow-2xl cursor-pointer group relative overflow-hidden`}
      style={{
        transition: 'transform 0.3s ease, box-shadow 0.3s ease'
      }}
      onClick={() => onStart(path.path_type)}
    >
      {/* Decorative background element */}
      <div className={`absolute -right-8 -top-8 w-32 h-32 bg-gradient-to-br ${pathColors[path.path_type]} rounded-full opacity-20 group-hover:scale-150 group-hover:opacity-30`}
        style={{ transition: 'all 0.5s ease' }}
      />
      
      <div className="relative z-10">
        <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${pathColors[path.path_type]} flex items-center justify-center mb-4 group-hover:rotate-12`}
          style={{ transition: 'transform 0.3s ease' }}
        >
          <Icon className="w-8 h-8 text-white" strokeWidth={2.5} />
        </div>
        
        <h3 className="text-2xl font-bold text-gray-800 mb-2">{path.path_type}</h3>
        <p className="text-gray-600 mb-4">
          {path.lessons_completed} / {path.total_lessons} lessons
        </p>
        
        <Progress value={progress} className="h-3 mb-3" data-testid={`progress-${path.path_type.toLowerCase().replace('/', '-')}`} />
        
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-yellow-500" />
            <span className="font-semibold text-gray-700">{path.xp_earned} XP</span>
          </div>
          
          {path.is_active && (
            <span className="text-xs font-bold text-green-600 bg-green-100 px-3 py-1 rounded-full" data-testid="active-badge">
              Active
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

function App() {
  const [progress, setProgress] = useState(null);
  const [learningPaths, setLearningPaths] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [progressRes, pathsRes] = await Promise.all([
        axios.get(`${API}/progress`),
        axios.get(`${API}/learning-paths`)
      ]);
      
      setProgress(progressRes.data);
      setLearningPaths(pathsRes.data);
      setLoading(false);
    } catch (e) {
      console.error("Error fetching data:", e);
      setLoading(false);
    }
  };

  const handleStartPath = async (pathType) => {
    try {
      await axios.post(`${API}/start-path`, { path_type: pathType });
      // Refresh data
      fetchData();
    } catch (e) {
      console.error("Error starting path:", e);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
        <div className="text-2xl font-bold text-gray-700 animate-pulse" data-testid="loading-state">Loading CodeLingo...</div>
      </div>
    );
  }

  const dailyGoalProgress = progress ? (progress.daily_progress / progress.daily_goal) * 100 : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 pb-12">
      {/* Header */}
      <div className="bg-white shadow-sm border-b-4 border-green-400">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-green-500 to-blue-500" data-testid="app-title">
            CodeLingo
          </h1>
          
          {/* Stats Bar */}
          <div className="flex items-center gap-6">
            {/* Streak */}
            <div className="flex items-center gap-2 bg-orange-100 px-4 py-2 rounded-full hover:scale-110" 
              style={{ transition: 'transform 0.2s ease' }}
              data-testid="streak-counter"
            >
              <Flame className="w-6 h-6 text-orange-500 animate-pulse" />
              <div>
                <div className="text-xs text-orange-600 font-semibold">Day Streak</div>
                <div className="text-xl font-black text-orange-700">{progress?.current_streak || 0}</div>
              </div>
            </div>
            
            {/* XP */}
            <div className="flex items-center gap-2 bg-yellow-100 px-4 py-2 rounded-full hover:scale-110" 
              style={{ transition: 'transform 0.2s ease' }}
              data-testid="xp-display"
            >
              <Zap className="w-6 h-6 text-yellow-500" />
              <div>
                <div className="text-xs text-yellow-600 font-semibold">Total XP</div>
                <div className="text-xl font-black text-yellow-700">{progress?.total_xp || 0}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Daily Goal Section */}
        <div className="bg-white rounded-3xl p-8 mb-8 shadow-lg hover:shadow-2xl" 
          style={{ transition: 'box-shadow 0.3s ease' }}
          data-testid="daily-goal-tracker"
        >
          <div className="flex items-center gap-3 mb-4">
            <Target className="w-8 h-8 text-green-500" />
            <h2 className="text-3xl font-bold text-gray-800">Daily Goal</h2>
          </div>
          
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-lg text-gray-600">
                {progress?.daily_progress || 0} / {progress?.daily_goal || 20} XP
              </span>
              <span className="text-2xl font-bold text-green-600">
                {Math.min(100, Math.round(dailyGoalProgress))}%
              </span>
            </div>
            
            <div className="relative">
              <Progress value={dailyGoalProgress} className="h-4" data-testid="daily-progress-bar" />
              {dailyGoalProgress >= 100 && (
                <div className="absolute -top-2 -right-2 animate-bounce" data-testid="goal-complete-badge">
                  <Sparkles className="w-8 h-8 text-yellow-400 fill-yellow-400" />
                </div>
              )}
            </div>
            
            <p className="text-sm text-gray-500 mt-2">
              {dailyGoalProgress >= 100 ? (
                <span className="text-green-600 font-semibold">🎉 Goal completed! You're on fire!</span>
              ) : (
                <span>Keep going! You're doing great! 💪</span>
              )}
            </p>
          </div>
        </div>

        {/* Learning Paths */}
        <div>
          <h2 className="text-3xl font-bold text-gray-800 mb-6">Choose Your Path</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {learningPaths.map((path) => (
              <LearningPathCard 
                key={path.id} 
                path={path} 
                onStart={handleStartPath}
              />
            ))}
          </div>
        </div>

        {/* Encouraging Message */}
        <div className="mt-12 text-center">
          <p className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-500 to-pink-500 animate-pulse" data-testid="encouragement-message">
            Start learning today and build your coding superpowers! 🚀
          </p>
        </div>
      </div>
    </div>
  );
}

export default App;