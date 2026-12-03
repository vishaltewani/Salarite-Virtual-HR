
from pydantic import BaseModel, ConfigDict
from typing import Optional


# Task Creation Schema
class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = None
    candidate_name: Optional[str] = None
    assigned_to: str = "Virtual HR"
    priority: str = "Medium"
    due_date: Optional[str] = None


# Task Update Schema
class TaskUpdate(BaseModel):
    status: str


# Task Response Schema
class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: Optional[str] = None
    candidate_name: Optional[str] = None
    assigned_to: str
    priority: str
    status: str
    due_date: Optional[str] = None


# Interview Creation Schema
class InterviewCreate(BaseModel):
    candidate_name: str
    candidate_email: Optional[str] = None
    interview_date: str
    interview_time: str
    mode: str


# Interview Response Schema
class InterviewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    candidate_name: str
    candidate_email: Optional[str] = None
    interview_date: str
    interview_time: str
    mode: str
    status: str
