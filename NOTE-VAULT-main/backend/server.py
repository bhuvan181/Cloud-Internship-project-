from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timedelta
from passlib.context import CryptContext
import jwt
from jwt.exceptions import InvalidTokenError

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

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# JWT settings
SECRET_KEY = os.environ.get('SECRET_KEY', 'your-secret-key-change-this-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# Security
security = HTTPBearer()

# Define Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    username: str
    password_hash: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class UserCreate(BaseModel):
    email: str
    username: str
    password: str

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    username: str
    created_at: datetime

class Token(BaseModel):
    access_token: str
    token_type: str

class Folder(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    user_id: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class FolderCreate(BaseModel):
    name: str

class Tag(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    user_id: str
    color: str = "#6366f1"
    created_at: datetime = Field(default_factory=datetime.utcnow)

class TagCreate(BaseModel):
    name: str
    color: str = "#6366f1"

class Note(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    content: str
    user_id: str
    folder_id: Optional[str] = None
    tags: List[str] = []
    is_favorite: bool = False
    is_template: bool = False
    is_deleted: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    accessed_at: datetime = Field(default_factory=datetime.utcnow)

class NoteCreate(BaseModel):
    title: str
    content: str
    folder_id: Optional[str] = None
    tags: List[str] = []
    is_template: bool = False

class NoteUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    folder_id: Optional[str] = None
    tags: Optional[List[str]] = None
    is_favorite: Optional[bool] = None
    is_template: Optional[bool] = None

# Helper functions
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Could not validate credentials",
                headers={"WWW-Authenticate": "Bearer"},
            )
    except InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    user = await db.users.find_one({"id": user_id})
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return User(**user)

# Authentication Routes
@api_router.post("/register", response_model=UserResponse)
async def register(user_data: UserCreate):
    # Check if user already exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Create new user
    hashed_password = get_password_hash(user_data.password)
    user = User(
        email=user_data.email,
        username=user_data.username,
        password_hash=hashed_password
    )
    
    await db.users.insert_one(user.dict())
    return UserResponse(**user.dict())

@api_router.post("/login", response_model=Token)
async def login(user_credentials: UserLogin):
    user = await db.users.find_one({"email": user_credentials.email})
    if not user or not verify_password(user_credentials.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user["id"]}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@api_router.get("/me", response_model=UserResponse)
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    return UserResponse(**current_user.dict())

# Folder Routes
@api_router.post("/folders", response_model=Folder)
async def create_folder(folder_data: FolderCreate, current_user: User = Depends(get_current_user)):
    folder = Folder(name=folder_data.name, user_id=current_user.id)
    await db.folders.insert_one(folder.dict())
    return folder

@api_router.get("/folders", response_model=List[Folder])
async def get_folders(current_user: User = Depends(get_current_user)):
    folders = await db.folders.find({"user_id": current_user.id}).to_list(1000)
    return [Folder(**folder) for folder in folders]

@api_router.delete("/folders/{folder_id}")
async def delete_folder(folder_id: str, current_user: User = Depends(get_current_user)):
    result = await db.folders.delete_one({"id": folder_id, "user_id": current_user.id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Folder not found")
    return {"message": "Folder deleted successfully"}

# Tag Routes
@api_router.post("/tags", response_model=Tag)
async def create_tag(tag_data: TagCreate, current_user: User = Depends(get_current_user)):
    tag = Tag(name=tag_data.name, color=tag_data.color, user_id=current_user.id)
    await db.tags.insert_one(tag.dict())
    return tag

@api_router.get("/tags", response_model=List[Tag])
async def get_tags(current_user: User = Depends(get_current_user)):
    tags = await db.tags.find({"user_id": current_user.id}).to_list(1000)
    return [Tag(**tag) for tag in tags]

# Note Routes
@api_router.post("/notes", response_model=Note)
async def create_note(note_data: NoteCreate, current_user: User = Depends(get_current_user)):
    note = Note(
        title=note_data.title,
        content=note_data.content,
        user_id=current_user.id,
        folder_id=note_data.folder_id,
        tags=note_data.tags,
        is_template=note_data.is_template
    )
    await db.notes.insert_one(note.dict())
    return note

@api_router.get("/notes", response_model=List[Note])
async def get_notes(
    current_user: User = Depends(get_current_user),
    folder_id: Optional[str] = None,
    tag: Optional[str] = None,
    search: Optional[str] = None,
    is_favorite: Optional[bool] = None,
    is_template: Optional[bool] = None,
    recently_accessed: Optional[bool] = None
):
    query = {"user_id": current_user.id, "is_deleted": False}
    
    if folder_id:
        query["folder_id"] = folder_id
    if tag:
        query["tags"] = {"$in": [tag]}
    if is_favorite is not None:
        query["is_favorite"] = is_favorite
    if is_template is not None:
        query["is_template"] = is_template
    
    notes = await db.notes.find(query).to_list(1000)
    
    # Filter by search if provided
    if search:
        notes = [note for note in notes if search.lower() in note["title"].lower() or search.lower() in note["content"].lower()]
    
    # Sort by recently accessed if requested
    if recently_accessed:
        notes.sort(key=lambda x: x["accessed_at"], reverse=True)
    else:
        notes.sort(key=lambda x: x["updated_at"], reverse=True)
    
    return [Note(**note) for note in notes]

@api_router.get("/notes/trash", response_model=List[Note])
async def get_trash_notes(current_user: User = Depends(get_current_user)):
    notes = await db.notes.find({"user_id": current_user.id, "is_deleted": True}).to_list(1000)
    return [Note(**note) for note in notes]

@api_router.get("/notes/{note_id}", response_model=Note)
async def get_note(note_id: str, current_user: User = Depends(get_current_user)):
    note = await db.notes.find_one({"id": note_id, "user_id": current_user.id, "is_deleted": False})
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    
    # Update accessed_at
    await db.notes.update_one(
        {"id": note_id, "user_id": current_user.id},
        {"$set": {"accessed_at": datetime.utcnow()}}
    )
    
    return Note(**note)

@api_router.put("/notes/{note_id}", response_model=Note)
async def update_note(note_id: str, note_update: NoteUpdate, current_user: User = Depends(get_current_user)):
    update_data = {k: v for k, v in note_update.dict().items() if v is not None}
    update_data["updated_at"] = datetime.utcnow()
    
    result = await db.notes.update_one(
        {"id": note_id, "user_id": current_user.id, "is_deleted": False},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Note not found")
    
    updated_note = await db.notes.find_one({"id": note_id, "user_id": current_user.id})
    return Note(**updated_note)

@api_router.delete("/notes/{note_id}")
async def delete_note(note_id: str, current_user: User = Depends(get_current_user)):
    # Soft delete - move to trash
    result = await db.notes.update_one(
        {"id": note_id, "user_id": current_user.id, "is_deleted": False},
        {"$set": {"is_deleted": True, "updated_at": datetime.utcnow()}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Note not found")
    
    return {"message": "Note moved to trash"}

@api_router.post("/notes/{note_id}/restore")
async def restore_note(note_id: str, current_user: User = Depends(get_current_user)):
    result = await db.notes.update_one(
        {"id": note_id, "user_id": current_user.id, "is_deleted": True},
        {"$set": {"is_deleted": False, "updated_at": datetime.utcnow()}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Note not found in trash")
    
    return {"message": "Note restored successfully"}

@api_router.delete("/notes/{note_id}/permanent")
async def permanently_delete_note(note_id: str, current_user: User = Depends(get_current_user)):
    result = await db.notes.delete_one({"id": note_id, "user_id": current_user.id, "is_deleted": True})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Note not found in trash")
    
    return {"message": "Note permanently deleted"}

# Statistics
@api_router.get("/stats")
async def get_stats(current_user: User = Depends(get_current_user)):
    total_notes = await db.notes.count_documents({"user_id": current_user.id, "is_deleted": False})
    favorites = await db.notes.count_documents({"user_id": current_user.id, "is_deleted": False, "is_favorite": True})
    templates = await db.notes.count_documents({"user_id": current_user.id, "is_deleted": False, "is_template": True})
    trash_count = await db.notes.count_documents({"user_id": current_user.id, "is_deleted": True})
    
    return {
        "total_notes": total_notes,
        "favorites": favorites,
        "templates": templates,
        "trash_count": trash_count
    }

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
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