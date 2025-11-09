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
    path_type: str  # "AI/ML", "Fullstack", "Frontend", "Backend"
    lessons_completed: int = Field(default=0)
    total_lessons: int = Field(default=50)
    xp_earned: int = Field(default=0)
    is_active: bool = Field(default=False)
    last_accessed: Optional[str] = None

class UpdateProgressInput(BaseModel):
    xp_to_add: int
    path_type: str

class StartPathInput(BaseModel):
    path_type: str


# Routes
@api_router.get("/")
async def root():
    return {"message": "CodeLingo API is ready!"}

@api_router.get("/progress", response_model=UserProgress)
async def get_user_progress():
    progress = await db.user_progress.find_one({"user_id": "default_user"}, {"_id": 0})
    
    if not progress:
        # Create default progress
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
        # Create default learning paths
        default_paths = [
            LearningPath(path_type="AI/ML", total_lessons=50, xp_earned=0),
            LearningPath(path_type="Fullstack", total_lessons=60, xp_earned=0),
            LearningPath(path_type="Frontend", total_lessons=45, xp_earned=0),
            LearningPath(path_type="Backend", total_lessons=55, xp_earned=0)
        ]
        
        for path in default_paths:
            doc = path.model_dump()
            await db.learning_paths.insert_one(doc)
        
        return default_paths
    
    return [LearningPath(**path) for path in paths]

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

@api_router.post("/update-progress")
async def update_progress(input: UpdateProgressInput):
    # Update user progress
    current_progress = await db.user_progress.find_one({"user_id": "default_user"})
    
    if not current_progress:
        return {"error": "Progress not found"}
    
    new_xp = current_progress.get('total_xp', 0) + input.xp_to_add
    new_daily_progress = current_progress.get('daily_progress', 0) + input.xp_to_add
    
    # Check if streak should continue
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
    
    # Update learning path
    await db.learning_paths.update_one(
        {"user_id": "default_user", "path_type": input.path_type},
        {"$inc": {"xp_earned": input.xp_to_add, "lessons_completed": 1}}
    )
    
    return {
        "message": "Progress updated!",
        "new_xp": new_xp,
        "new_streak": new_streak
    }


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