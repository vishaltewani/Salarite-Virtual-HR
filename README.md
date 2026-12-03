
# Salarite - Virtual HR & ATS Dashboard

A mini HR Management and Applicant Tracking System developed as an internship assignment.

## Features

- Employer dashboard to assign and monitor tasks
- Virtual HR task progress updates
- Automatic dashboard refresh
- Candidate management
- Interview scheduling with Voice, Video and Chat modes
- Interview Room interface
- Interview feedback and hiring decisions
- Recruitment pipeline
- Analytics dashboard
- Notifications

## Technology Stack

- Frontend: React, Vite, CSS
- Backend: Python, FastAPI
- Database: SQLite
- API Documentation: Swagger UI

## Project Structure

```text
Salarite-Virtual-HR/
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   ├── schemas.py
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── App.jsx
│       ├── App.css
│       └── index.css
└── README.md
```

## Setup Instructions

### Backend Setup

Open terminal inside the backend folder:

```bash
python -m venv venv
```

Activate virtual environment on Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start backend:

```bash
uvicorn main:app --reload
```

Backend URL: http://127.0.0.1:8000

API Documentation: http://127.0.0.1:8000/docs

### Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend URL: http://localhost:5173

## Demo Instructions

- Switch between Employer and Virtual HR roles.
- Employer can assign and monitor tasks.
- Virtual HR can update task statuses.
- Candidates can be added and tracked.
- Interviews can be scheduled.
- Feedback, recruitment pipeline and analytics are available.

## Implementation Notes

- Task and interview data is stored in SQLite.
- Candidate, feedback and notification data is stored in browser local storage.
- Role switching is frontend-based and is not production authentication.
- Voice, Video and Chat are interview modes with a placeholder interface; real calling is not implemented.
