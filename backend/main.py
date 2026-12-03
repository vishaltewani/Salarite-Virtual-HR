
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

import models
import schemas

from database import engine, get_db


# Create database tables
models.Base.metadata.create_all(bind=engine)


# Initialize FastAPI
app = FastAPI(
    title="Salarite Virtual HR API",
    description="Virtual HR and ATS Management System",
    version="1.0.0"
)


# Allow React frontend to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://salarite-virtual-hr-self.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Home API
@app.get("/")
def home():
    return {
        "message": "Welcome to Salarite Virtual HR API",
        "status": "Running"
    }


# ---------------- TASK APIs ----------------

# Create new task
@app.post("/tasks", response_model=schemas.TaskResponse)
def create_task(
    task: schemas.TaskCreate,
    db: Session = Depends(get_db)
):
    new_task = models.Task(**task.model_dump())

    db.add(new_task)
    db.commit()
    db.refresh(new_task)

    return new_task


# Get all tasks
@app.get("/tasks", response_model=list[schemas.TaskResponse])
def get_tasks(db: Session = Depends(get_db)):
    return db.query(models.Task).order_by(
        models.Task.id.desc()
    ).all()


# Update task status
@app.patch("/tasks/{task_id}/status")
def update_task_status(
    task_id: int,
    update: schemas.TaskUpdate,
    db: Session = Depends(get_db)
):
    task = db.query(models.Task).filter(
        models.Task.id == task_id
    ).first()

    if not task:
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    allowed_statuses = [
        "Pending",
        "In Progress",
        "Completed"
    ]

    if update.status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail="Invalid task status"
        )

    task.status = update.status
    db.commit()
    db.refresh(task)

    return {
        "message": "Task status updated successfully",
        "task": task
    }


# Delete task
@app.delete("/tasks/{task_id}")
def delete_task(
    task_id: int,
    db: Session = Depends(get_db)
):
    task = db.query(models.Task).filter(
        models.Task.id == task_id
    ).first()

    if not task:
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    db.delete(task)
    db.commit()

    return {"message": "Task deleted successfully"}


# ---------------- INTERVIEW APIs ----------------

# Schedule interview
@app.post("/interviews", response_model=schemas.InterviewResponse)
def schedule_interview(
    interview: schemas.InterviewCreate,
    db: Session = Depends(get_db)
):
    allowed_modes = ["Voice", "Video", "Chat"]

    if interview.mode not in allowed_modes:
        raise HTTPException(
            status_code=400,
            detail="Mode must be Voice, Video or Chat"
        )

    new_interview = models.Interview(
        **interview.model_dump()
    )

    db.add(new_interview)
    db.commit()
    db.refresh(new_interview)

    return new_interview


# Get all interviews
@app.get(
    "/interviews",
    response_model=list[schemas.InterviewResponse]
)
def get_interviews(db: Session = Depends(get_db)):
    return db.query(models.Interview).order_by(
        models.Interview.id.desc()
    ).all()


# ---------------- DASHBOARD API ----------------

@app.get("/dashboard/stats")
def dashboard_stats(db: Session = Depends(get_db)):

    total = db.query(models.Task).count()

    pending = db.query(models.Task).filter(
        models.Task.status == "Pending"
    ).count()

    in_progress = db.query(models.Task).filter(
        models.Task.status == "In Progress"
    ).count()

    completed = db.query(models.Task).filter(
        models.Task.status == "Completed"
    ).count()

    total_interviews = db.query(
        models.Interview
    ).count()

    return {
        "total_tasks": total,
        "pending_tasks": pending,
        "in_progress_tasks": in_progress,
        "completed_tasks": completed,
        "total_interviews": total_interviews
    }
