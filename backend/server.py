from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Define Models
class UserProgress(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str = Field(default="default_user")
    current_streak: int = Field(default=0)
    total_xp: int = Field(default=0)
    daily_goal: int = Field(default=20)
    daily_progress: int = Field(default=0)
    last_practice_date: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class LearningPath(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str = Field(default="default_user")
    path_type: str
    lessons_completed: int = Field(default=0)
    total_lessons: int = Field(default=50)
    xp_earned: int = Field(default=0)
    is_active: bool = Field(default=False)
    current_level: int = Field(default=1)
    last_accessed: Optional[str] = None

class Achievement(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str = Field(default="default_user")
    achievement_type: str
    title: str
    description: str
    icon: str
    unlocked: bool = Field(default=False)
    unlocked_at: Optional[str] = None
    progress: int = Field(default=0)
    required: int = Field(default=1)

class Lesson(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    path_type: str
    level: int
    title: str
    description: str
    xp_reward: int = Field(default=10)
    completed: bool = Field(default=False)
    locked: bool = Field(default=True)

class UpdateProgressInput(BaseModel):
    xp_to_add: int
    path_type: str

class StartPathInput(BaseModel):
    path_type: str

class CompleteLessonInput(BaseModel):
    lesson_id: str
    path_type: str
    xp_earned: int


# Routes
@api_router.get("/")
async def root():
    return {"message": "CodeLingo API is ready!"}

@api_router.get("/progress", response_model=UserProgress)
async def get_user_progress():
    progress = await db.user_progress.find_one({"user_id": "default_user"}, {"_id": 0})
    
    if not progress:
        default_progress = UserProgress()
        doc = default_progress.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        await db.user_progress.insert_one(doc)
        return default_progress
    
    if isinstance(progress.get('created_at'), str):
        progress['created_at'] = datetime.fromisoformat(progress['created_at'])
    
    return UserProgress(**progress)

@api_router.get("/learning-paths", response_model=List[LearningPath])
async def get_learning_paths():
    paths = await db.learning_paths.find({"user_id": "default_user"}, {"_id": 0}).to_list(100)
    
    if not paths:
        default_paths = [
            LearningPath(path_type="Frontend", total_lessons=45, xp_earned=0, current_level=1),
            LearningPath(path_type="Backend", total_lessons=55, xp_earned=0, current_level=1),
            LearningPath(path_type="Fullstack", total_lessons=60, xp_earned=0, current_level=1),
            LearningPath(path_type="AI/ML", total_lessons=50, xp_earned=0, current_level=1)
        ]
        
        for path in default_paths:
            doc = path.model_dump()
            await db.learning_paths.insert_one(doc)
        
        return default_paths
    
    return [LearningPath(**path) for path in paths]

@api_router.get("/achievements", response_model=List[Achievement])
async def get_achievements():
    achievements = await db.achievements.find({"user_id": "default_user"}, {"_id": 0}).to_list(100)
    
    if not achievements:
        default_achievements = [
            Achievement(
                achievement_type="first_lesson",
                title="First Steps",
                description="Complete your first lesson",
                icon="🎯",
                required=1
            ),
            Achievement(
                achievement_type="streak_3",
                title="On Fire!",
                description="Maintain a 3-day streak",
                icon="🔥",
                required=3
            ),
            Achievement(
                achievement_type="streak_7",
                title="Week Warrior",
                description="Maintain a 7-day streak",
                icon="⚡",
                required=7
            ),
            Achievement(
                achievement_type="xp_100",
                title="Century Club",
                description="Earn 100 total XP",
                icon="💯",
                required=100
            ),
            Achievement(
                achievement_type="xp_500",
                title="XP Master",
                description="Earn 500 total XP",
                icon="⭐",
                required=500
            ),
            Achievement(
                achievement_type="path_complete",
                title="Path Pioneer",
                description="Complete any learning path",
                icon="🏆",
                required=1
            ),
            Achievement(
                achievement_type="daily_goal_7",
                title="Dedicated Learner",
                description="Complete daily goal 7 times",
                icon="💪",
                required=7
            ),
            Achievement(
                achievement_type="lessons_10",
                title="Scholar",
                description="Complete 10 lessons",
                icon="📚",
                required=10
            )
        ]
        
        for achievement in default_achievements:
            doc = achievement.model_dump()
            await db.achievements.insert_one(doc)
        
        return default_achievements
    
    return [Achievement(**ach) for ach in achievements]

@api_router.get("/lessons/{path_type}", response_model=List[Lesson])
async def get_lessons(path_type: str):
    lessons = await db.lessons.find({"path_type": path_type}, {"_id": 0}).to_list(100)
    
    if not lessons:
        # Create default lessons for Frontend
        if path_type == "Frontend":
            default_lessons = [
                Lesson(path_type="Frontend", level=1, title="Meet HTML!", description="Learn the basic building blocks", xp_reward=10, locked=False),
                Lesson(path_type="Frontend", level=2, title="Make It Shine with CSS!", description="Style your webpages", xp_reward=20, locked=True),
                Lesson(path_type="Frontend", level=3, title="Make It Move with JavaScript!", description="Add interactivity", xp_reward=30, locked=True),
                Lesson(path_type="Frontend", level=4, title="Frontend Fusion", description="Combine HTML + CSS + JS", xp_reward=40, locked=True)
            ]
        else:
            default_lessons = [
                Lesson(path_type=path_type, level=1, title=f"{path_type} Basics", description="Start your journey", xp_reward=10, locked=False),
                Lesson(path_type=path_type, level=2, title=f"{path_type} Intermediate", description="Level up your skills", xp_reward=20, locked=True),
                Lesson(path_type=path_type, level=3, title=f"{path_type} Advanced", description="Master the concepts", xp_reward=30, locked=True)
            ]
        
        for lesson in default_lessons:
            doc = lesson.model_dump()
            await db.lessons.insert_one(doc)
        
        return default_lessons
    
    return [Lesson(**lesson) for lesson in lessons]

@api_router.post("/start-path")
async def start_learning_path(input: StartPathInput):
    result = await db.learning_paths.update_one(
        {"user_id": "default_user", "path_type": input.path_type},
        {"$set": {
            "is_active": True,
            "last_accessed": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Learning path not found")
    
    return {"message": f"Started {input.path_type} learning path!", "success": True}

@api_router.post("/complete-lesson")
async def complete_lesson(input: CompleteLessonInput):
    # Update lesson
    await db.lessons.update_one(
        {"id": input.lesson_id},
        {"$set": {"completed": True}}
    )
    
    # Unlock next lesson
    current_lesson = await db.lessons.find_one({"id": input.lesson_id})
    if current_lesson:
        next_level = current_lesson['level'] + 1
        await db.lessons.update_one(
            {"path_type": input.path_type, "level": next_level},
            {"$set": {"locked": False}}
        )
    
    # Update progress
    current_progress = await db.user_progress.find_one({"user_id": "default_user"})
    if current_progress:
        new_xp = current_progress.get('total_xp', 0) + input.xp_earned
        new_daily_progress = current_progress.get('daily_progress', 0) + input.xp_earned
        
        today = datetime.now(timezone.utc).date().isoformat()
        last_date = current_progress.get('last_practice_date')
        
        if last_date != today:
            new_streak = current_progress.get('current_streak', 0) + 1
        else:
            new_streak = current_progress.get('current_streak', 0)
        
        await db.user_progress.update_one(
            {"user_id": "default_user"},
            {"$set": {
                "total_xp": new_xp,
                "daily_progress": new_daily_progress,
                "current_streak": new_streak,
                "last_practice_date": today
            }}
        )
        
        # Check and unlock achievements
        await check_achievements(new_xp, new_streak)
        
        # Update learning path
        await db.learning_paths.update_one(
            {"user_id": "default_user", "path_type": input.path_type},
            {"$inc": {"xp_earned": input.xp_earned, "lessons_completed": 1}}
        )
        
        return {"message": "Lesson completed!", "new_xp": new_xp, "new_streak": new_streak}
    
    return {"error": "Progress not found"}

async def check_achievements(total_xp: int, streak: int):
    # Check XP achievements
    if total_xp >= 100:
        await db.achievements.update_one(
            {"user_id": "default_user", "achievement_type": "xp_100"},
            {"$set": {"unlocked": True, "unlocked_at": datetime.now(timezone.utc).isoformat(), "progress": total_xp}}
        )
    
    if total_xp >= 500:
        await db.achievements.update_one(
            {"user_id": "default_user", "achievement_type": "xp_500"},
            {"$set": {"unlocked": True, "unlocked_at": datetime.now(timezone.utc).isoformat(), "progress": total_xp}}
        )
    
    # Check streak achievements
    if streak >= 3:
        await db.achievements.update_one(
            {"user_id": "default_user", "achievement_type": "streak_3"},
            {"$set": {"unlocked": True, "unlocked_at": datetime.now(timezone.utc).isoformat(), "progress": streak}}
        )
    
    if streak >= 7:
        await db.achievements.update_one(
            {"user_id": "default_user", "achievement_type": "streak_7"},
            {"$set": {"unlocked": True, "unlocked_at": datetime.now(timezone.utc).isoformat(), "progress": streak}}
        )


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()