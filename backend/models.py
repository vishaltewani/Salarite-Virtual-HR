
from sqlalchemy import Column, Integer, String, Text, DateTime
from datetime import datetime

from database import Base


# Task Model
class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    candidate_name = Column(String(100), nullable=True)
    assigned_to = Column(String(100), default="Virtual HR")
    priority = Column(String(20), default="Medium")
    status = Column(String(30), default="Pending")
    due_date = Column(String(50), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


# Interview Model
class Interview(Base):
    __tablename__ = "interviews"

    id = Column(Integer, primary_key=True, index=True)
    candidate_name = Column(String(100), nullable=False)
    candidate_email = Column(String(150), nullable=True)
    interview_date = Column(String(50), nullable=False)
    interview_time = Column(String(30), nullable=False)
    mode = Column(String(20), nullable=False)
    status = Column(String(30), default="Scheduled")
    created_at = Column(DateTime, default=datetime.utcnow)
