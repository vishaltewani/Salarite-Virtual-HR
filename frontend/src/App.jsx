
import { useEffect, useState } from "react";
import "./App.css";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const initialStats = {
  total_tasks: 0,
  pending_tasks: 0,
  in_progress_tasks: 0,
  completed_tasks: 0,
  total_interviews: 0,
};

function readLocal(key, fallback = []) {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback;
  } catch {
    return fallback;
  }
}

function App() {
  const [role, setRole] = useState("Employer");
  const [activeTab, setActiveTab] = useState("Overview");
  const [tasks, setTasks] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [stats, setStats] = useState(initialStats);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const [candidates, setCandidates] = useState(() =>
    readLocal("salarite_candidates")
  );
  const [feedback, setFeedback] = useState(() =>
    readLocal("salarite_feedback")
  );
  const [notifications, setNotifications] = useState(() =>
    readLocal("salarite_notifications")
  );

  const [selectedInterview, setSelectedInterview] = useState(null);
  const [candidateForm, setCandidateForm] = useState({
    name: "",
    email: "",
    phone: "",
    skills: "",
    status: "Applied",
  });

  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    candidate_name: "",
    assigned_to: "Virtual HR",
    priority: "Medium",
    due_date: "",
  });

  const [interviewForm, setInterviewForm] = useState({
    candidate_name: "",
    candidate_email: "",
    interview_date: "",
    interview_time: "",
    mode: "Video",
  });

  const [feedbackForm, setFeedbackForm] = useState({
    interview_id: "",
    rating: "5",
    notes: "",
    decision: "Selected",
  });

  const [candidateSearch, setCandidateSearch] = useState("");
  const [pipelineFilter, setPipelineFilter] = useState("All");

  function addNotification(text) {
    const item = {
      id: Date.now(),
      text,
      time: new Date().toLocaleString(),
      read: false,
    };
    setNotifications((old) => {
      const updated = [item, ...old].slice(0, 30);
      localStorage.setItem("salarite_notifications", JSON.stringify(updated));
      return updated;
    });
  }

  async function loadDashboard() {
    try {
      const [taskRes, interviewRes, statsRes] = await Promise.all([
        fetch(`${API}/tasks`),
        fetch(`${API}/interviews`),
        fetch(`${API}/dashboard/stats`),
      ]);

      if (!taskRes.ok || !interviewRes.ok || !statsRes.ok) {
        throw new Error("Could not load dashboard data");
      }

      const taskData = await taskRes.json();
      const interviewData = await interviewRes.json();
      const statsData = await statsRes.json();

      setTasks(taskData);
      setInterviews(interviewData);
      setStats(statsData);
    } catch {
      setMessage("Backend connection failed. Please check FastAPI.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
    const refresh = setInterval(loadDashboard, 5000);
    return () => clearInterval(refresh);
  }, []);

  function saveCandidates(updated) {
    setCandidates(updated);
    localStorage.setItem("salarite_candidates", JSON.stringify(updated));
  }

  function saveFeedback(updated) {
    setFeedback(updated);
    localStorage.setItem("salarite_feedback", JSON.stringify(updated));
  }

  async function createTask(event) {
    event.preventDefault();
    setMessage("");

    try {
      const response = await fetch(`${API}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(taskForm),
      });

      if (!response.ok) throw new Error("Task creation failed");

      setTaskForm({
        title: "",
        description: "",
        candidate_name: "",
        assigned_to: "Virtual HR",
        priority: "Medium",
        due_date: "",
      });

      setMessage("Task assigned successfully!");
      addNotification("A new task was assigned to Virtual HR.");
      loadDashboard();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function updateTask(taskId, status) {
    try {
      const response = await fetch(`${API}/tasks/${taskId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      if (!response.ok) throw new Error("Task update failed");

      setMessage("Task status updated successfully!");
      addNotification(`Task #${taskId} status changed to ${status}.`);
      loadDashboard();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function scheduleInterview(event) {
    event.preventDefault();

    try {
      const response = await fetch(`${API}/interviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(interviewForm),
      });

      if (!response.ok) throw new Error("Interview scheduling failed");

      setInterviewForm({
        candidate_name: "",
        candidate_email: "",
        interview_date: "",
        interview_time: "",
        mode: "Video",
      });

      setMessage("Interview scheduled successfully!");
      addNotification(
        `Interview scheduled for ${interviewForm.candidate_name}.`
      );
      loadDashboard();
    } catch (error) {
      setMessage(error.message);
    }
  }

  function addCandidate(event) {
    event.preventDefault();

    const candidate = {
      ...candidateForm,
      id: Date.now(),
      createdAt: new Date().toLocaleDateString(),
    };

    saveCandidates([candidate, ...candidates]);
    addNotification(`New candidate added: ${candidate.name}.`);

    setCandidateForm({
      name: "",
      email: "",
      phone: "",
      skills: "",
      status: "Applied",
    });

    setMessage("Candidate added successfully!");
  }

  function updateCandidateStatus(id, status) {
    const updated = candidates.map((candidate) =>
      candidate.id === id ? { ...candidate, status } : candidate
    );
    saveCandidates(updated);
    addNotification(`Candidate application status changed to ${status}.`);
  }

  function submitFeedback(event) {
    event.preventDefault();

    const interview = interviews.find(
      (item) => String(item.id) === String(feedbackForm.interview_id)
    );

    if (!interview) {
      setMessage("Please select an interview.");
      return;
    }

    const entry = {
      ...feedbackForm,
      id: Date.now(),
      candidate_name: interview.candidate_name,
      createdAt: new Date().toLocaleDateString(),
    };

    saveFeedback([entry, ...feedback]);
    addNotification(
      `Interview feedback saved for ${interview.candidate_name}.`
    );

    setFeedbackForm({
      interview_id: "",
      rating: "5",
      notes: "",
      decision: "Selected",
    });

    setMessage("Interview feedback saved!");
  }

  function markAllRead() {
    const updated = notifications.map((item) => ({
      ...item,
      read: true,
    }));
    setNotifications(updated);
    localStorage.setItem("salarite_notifications", JSON.stringify(updated));
  }

  const unreadCount = notifications.filter((item) => !item.read).length;
  const selectedCount = candidates.filter(
    (item) => item.status === "Selected"
  ).length;

  const navigation = [
    { name: "Overview", icon: "▦" },
    { name: "Tasks", icon: "✓" },
    { name: "Candidates", icon: "♙" },
    { name: "Interviews", icon: "◷" },
    { name: "Feedback", icon: "★" },
    { name: "Pipeline", icon: "⇢" },
    { name: "Analytics", icon: "▥" },
    { name: "Notifications", icon: "♧" },
  ];

  const filteredCandidates = candidates.filter((candidate) => {
    const search = candidateSearch.toLowerCase();
    return (
      candidate.name.toLowerCase().includes(search) ||
      candidate.email.toLowerCase().includes(search) ||
      candidate.skills.toLowerCase().includes(search)
    );
  });

  const pipelineStatuses = [
    "Applied",
    "Screening",
    "Interview",
    "Selected",
    "Rejected",
  ];

  const feedbackAverage = feedback.length
    ? (
        feedback.reduce((sum, item) => sum + Number(item.rating), 0) /
        feedback.length
      ).toFixed(1)
    : "0";

  return (
    <div className="app-shell">
      <style>{`
        .extra-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px;margin-bottom:22px}
        .extra-card{background:white;border:1px solid #e7ebf0;border-radius:14px;padding:20px;min-width:0}
        .extra-card h3{font-size:16px;margin-bottom:8px;color:#172b40}
        .extra-card p{color:#718096;font-size:13px}
        .extra-number{font-size:28px;font-weight:800;color:#17364d;margin-top:10px}
        .extra-form{display:grid;gap:12px}
        .extra-form label{font-size:13px;font-weight:600;color:#405166}
        .extra-form input,.extra-form select,.extra-form textarea{width:100%;padding:11px;border:1px solid #dce3eb;border-radius:8px;font:inherit;background:white}
        .extra-form textarea{min-height:85px;resize:vertical}
        .extra-btn{border:0;border-radius:8px;background:#138b85;color:white;padding:11px 16px;font-weight:700;cursor:pointer}
        .extra-btn:hover{opacity:.88}
        .extra-btn.secondary{background:#edf3f5;color:#244052}
        .extra-btn.danger{background:#c83e4d;color:white}
        .extra-table{width:100%;border-collapse:collapse;font-size:13px}
        .extra-table th,.extra-table td{padding:12px 10px;border-bottom:1px solid #edf0f4;text-align:left;vertical-align:middle}
        .extra-table th{color:#6b7b8d;font-weight:700}
        .extra-table select{padding:8px;border:1px solid #dce3eb;border-radius:7px;background:white}
        .extra-badge{display:inline-block;padding:5px 9px;border-radius:20px;background:#e9f6f4;color:#117d75;font-size:11px;font-weight:700}
        .room-screen{background:linear-gradient(135deg,#14283b,#254c60);color:white;border-radius:16px;padding:45px 20px;text-align:center;margin:18px 0}
        .room-avatar{width:90px;height:90px;border-radius:50%;background:#d5e8e5;color:#17364d;display:grid;place-items:center;font-size:36px;font-weight:800;margin:0 auto 15px}
        .room-controls{display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin:18px 0}
        .chat-box{background:#f5f8fa;border-radius:12px;padding:14px;min-height:130px;margin:14px 0}
        .chat-bubble{background:#dff3ef;padding:10px 13px;border-radius:12px;margin:8px 0;max-width:85%;color:#193b48}
        .pipeline-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:12px}
        .pipeline-column{background:#f5f7fa;border-radius:12px;padding:12px;min-height:150px}
        .pipeline-column h4{font-size:13px;margin-bottom:12px}
        .pipeline-person{background:white;padding:10px;border-radius:8px;margin-bottom:8px;border:1px solid #e8edf1;font-size:12px}
        .notification-item{padding:14px;border-bottom:1px solid #edf0f4;display:flex;gap:10px;align-items:flex-start}
        .notification-item.unread{background:#f0faf8}
        .bar-track{height:9px;background:#edf1f5;border-radius:20px;overflow:hidden;margin:8px 0 14px}
        .bar-fill{height:100%;background:#15968c;border-radius:20px}
        .section-title{font-size:20px;color:#17364d;margin-bottom:5px}
        .section-subtitle{font-size:13px;color:#78889a;margin-bottom:18px}
        .muted-note{font-size:12px;color:#7a8998;margin-top:12px}
        .room-disclaimer{font-size:12px;color:#78889a;text-align:center;margin:12px}
        @media(max-width:700px){.extra-table{display:block;overflow-x:auto}.room-screen{padding:30px 12px}}
      `}</style>

      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">S</div>
          <div>
            <h2>Salarite</h2>
            <span>VIRTUAL HR PLATFORM</span>
          </div>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav>
          {navigation.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${activeTab === item.name ? "active" : ""}`}
              onClick={() => {
                setActiveTab(item.name);
                setSelectedInterview(null);
              }}
            >
              <span>{item.icon}</span>
              {item.name}
              {item.name === "Notifications" && unreadCount > 0 && (
                <span className="extra-badge">{unreadCount}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="avatar">VH</div>
          <div>
            <strong>{role}</strong>
            <span>Hiring workspace</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="eyebrow">SALARITE / WORKSPACE</span>
            <h1>{selectedInterview ? "Interview Room" : activeTab}</h1>
          </div>

          <div className="top-actions">
            <span className="live-indicator">
              <span className="live-dot"></span> Live updates
            </span>

            <select
              className="role-select"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="Employer">Employer View</option>
              <option value="Virtual HR">Virtual HR View</option>
            </select>
          </div>
        </header>

        <section className="welcome-section">
          <div>
            <p className="eyebrow">YOUR HIRING WORKSPACE</p>
            <h2>
              {role === "Employer"
                ? "Welcome back, Employer!"
                : "Welcome, Virtual HR!"}
            </h2>
            <p className="muted">
              {role === "Employer"
                ? "Manage hiring operations and monitor your team's progress."
                : "Manage your assigned tasks and upcoming interviews."}
            </p>
          </div>
          <div className="welcome-mark">SH</div>
        </section>

        {message && (
          <div className="notice">
            {message}
            <button onClick={() => setMessage("")}>×</button>
          </div>
        )}

        {selectedInterview ? (
          <InterviewRoom
            interview={selectedInterview}
            onLeave={() => setSelectedInterview(null)}
          />
        ) : loading ? (
          <div className="empty-state">Loading dashboard...</div>
        ) : (
          <>
            {activeTab === "Overview" && (
              <>
                <section className="stats-grid">
                  <StatCard label="Total Tasks" value={stats.total_tasks} icon="▦" color="blue" />
                  <StatCard label="Pending Tasks" value={stats.pending_tasks} icon="◷" color="orange" />
                  <StatCard label="In Progress" value={stats.in_progress_tasks} icon="↗" color="purple" />
                  <StatCard label="Completed" value={stats.completed_tasks} icon="✓" color="green" />
                  <StatCard label="Interviews" value={stats.total_interviews} icon="▣" color="teal" />
                </section>

                <section className="extra-grid">
                  <div className="extra-card">
                    <h3>Total Candidates</h3>
                    <div className="extra-number">{candidates.length}</div>
                    <p>Saved candidate profiles</p>
                  </div>
                  <div className="extra-card">
                    <h3>Selected Candidates</h3>
                    <div className="extra-number">{selectedCount}</div>
                    <p>Moved to selected stage</p>
                  </div>
                  <div className="extra-card">
                    <h3>Feedback Average</h3>
                    <div className="extra-number">{feedbackAverage}/5</div>
                    <p>Based on submitted feedback</p>
                  </div>
                  <div className="extra-card">
                    <h3>Unread Notifications</h3>
                    <div className="extra-number">{unreadCount}</div>
                    <p>Recent workspace activity</p>
                  </div>
                </section>

                <section className="content-grid">
                  <div className="panel">
                    <div className="panel-heading">
                      <div><h3>Recent Tasks</h3><p>Track your latest hiring activities</p></div>
                      <button className="text-button" onClick={() => setActiveTab("Tasks")}>View all →</button>
                    </div>
                    <TaskList tasks={tasks.slice(0, 5)} role={role} updateTask={updateTask} />
                  </div>

                  <div className="panel">
                    <div className="panel-heading">
                      <div><h3>Upcoming Interviews</h3><p>Your scheduled candidate interviews</p></div>
                      <button className="text-button" onClick={() => setActiveTab("Interviews")}>View all →</button>
                    </div>
                    <InterviewList interviews={interviews.slice(0, 4)} onJoin={setSelectedInterview} />
                  </div>
                </section>
              </>
            )}

            {activeTab === "Tasks" && (
              <section className="content-grid">
                {role === "Employer" && (
                  <div className="panel">
                    <div className="panel-heading"><div><h3>Assign New Task</h3><p>Delegate work to your Virtual HR</p></div></div>
                    <form className="form" onSubmit={createTask}>
                      <label>Task title</label>
                      <input required placeholder="e.g. Screen Python Developer resumes" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} />
                      <label>Description</label>
                      <textarea placeholder="Describe the task..." value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} />
                      <label>Candidate name</label>
                      <input placeholder="Candidate name" value={taskForm.candidate_name} onChange={(e) => setTaskForm({ ...taskForm, candidate_name: e.target.value })} />
                      <label>Priority</label>
                      <select value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}>
                        <option>Low</option><option>Medium</option><option>High</option>
                      </select>
                      <label>Due date</label>
                      <input type="date" value={taskForm.due_date} onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })} />
                      <button className="primary-button" type="submit">+ Assign Task</button>
                    </form>
                  </div>
                )}
                <div className="panel">
                  <div className="panel-heading">
                    <div><h3>{role === "Employer" ? "All Assigned Tasks" : "My Tasks"}</h3><p>{role === "Employer" ? "Monitor your Virtual HR's progress" : "Update the status of your assigned work"}</p></div>
                    <span className="count-pill">{tasks.length} tasks</span>
                  </div>
                  <TaskList tasks={tasks} role={role} updateTask={updateTask} />
                </div>
              </section>
            )}

            {activeTab === "Candidates" && (
              <section className="content-grid">
                <div className="panel">
                  <h3 className="section-title">Add Candidate</h3>
                  <p className="section-subtitle">Create a candidate profile</p>
                  <form className="extra-form" onSubmit={addCandidate}>
                    <label>Full name</label>
                    <input required value={candidateForm.name} onChange={(e) => setCandidateForm({ ...candidateForm, name: e.target.value })} placeholder="Candidate name" />
                    <label>Email</label>
                    <input required type="email" value={candidateForm.email} onChange={(e) => setCandidateForm({ ...candidateForm, email: e.target.value })} placeholder="candidate@email.com" />
                    <label>Phone</label>
                    <input value={candidateForm.phone} onChange={(e) => setCandidateForm({ ...candidateForm, phone: e.target.value })} placeholder="Phone number" />
                    <label>Skills</label>
                    <textarea value={candidateForm.skills} onChange={(e) => setCandidateForm({ ...candidateForm, skills: e.target.value })} placeholder="Python, SQL, React..." />
                    <label>Application status</label>
                    <select value={candidateForm.status} onChange={(e) => setCandidateForm({ ...candidateForm, status: e.target.value })}>
                      {pipelineStatuses.map((status) => <option key={status}>{status}</option>)}
                    </select>
                    <button className="extra-btn">+ Add Candidate</button>
                  </form>
                  <p className="muted-note">Candidate profiles are currently saved in this browser.</p>
                </div>

                <div className="panel">
                  <h3 className="section-title">Candidate Directory</h3>
                  <p className="section-subtitle">{candidates.length} candidate profiles</p>
                  <input className="candidate-search" placeholder="Search candidates..." value={candidateSearch} onChange={(e) => setCandidateSearch(e.target.value)} />
                  {filteredCandidates.length === 0 ? <div className="empty-state">No candidates found. Add your first candidate.</div> : (
                    <div style={{ overflowX: "auto" }}>
                      <table className="extra-table">
                        <thead><tr><th>Name</th><th>Contact</th><th>Skills</th><th>Status</th></tr></thead>
                        <tbody>
                          {filteredCandidates.map((candidate) => (
                            <tr key={candidate.id}>
                              <td><strong>{candidate.name}</strong></td>
                              <td>{candidate.email}<br />{candidate.phone}</td>
                              <td>{candidate.skills || "—"}</td>
                              <td>
                                <select value={candidate.status} onChange={(e) => updateCandidateStatus(candidate.id, e.target.value)}>
                                  {pipelineStatuses.map((status) => <option key={status}>{status}</option>)}
                                </select>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </section>
            )}

            {activeTab === "Interviews" && (
              <section className="content-grid">
                <div className="panel">
                  <div className="panel-heading"><div><h3>Schedule Interview</h3><p>Set up a candidate interview</p></div></div>
                  <form className="form" onSubmit={scheduleInterview}>
                    <label>Candidate name</label>
                    <input required value={interviewForm.candidate_name} onChange={(e) => setInterviewForm({ ...interviewForm, candidate_name: e.target.value })} placeholder="Candidate full name" />
                    <label>Candidate email</label>
                    <input type="email" value={interviewForm.candidate_email} onChange={(e) => setInterviewForm({ ...interviewForm, candidate_email: e.target.value })} placeholder="candidate@email.com" />
                    <label>Interview date</label>
                    <input required type="date" value={interviewForm.interview_date} onChange={(e) => setInterviewForm({ ...interviewForm, interview_date: e.target.value })} />
                    <label>Interview time</label>
                    <input required type="time" value={interviewForm.interview_time} onChange={(e) => setInterviewForm({ ...interviewForm, interview_time: e.target.value })} />
                    <label>Interview mode</label>
                    <select value={interviewForm.mode} onChange={(e) => setInterviewForm({ ...interviewForm, mode: e.target.value })}>
                      <option>Voice</option><option>Video</option><option>Chat</option>
                    </select>
                    <button className="primary-button" type="submit">Schedule Interview</button>
                  </form>
                </div>
                <div className="panel">
                  <div className="panel-heading"><div><h3>Interview Calendar</h3><p>Join a scheduled demo interview</p></div><span className="count-pill">{interviews.length} interviews</span></div>
                  <InterviewList interviews={interviews} onJoin={setSelectedInterview} />
                </div>
              </section>
            )}

            {activeTab === "Feedback" && (
              <section className="content-grid">
                <div className="panel">
                  <h3 className="section-title">Interview Feedback</h3>
                  <p className="section-subtitle">Record an interview evaluation</p>
                  <form className="extra-form" onSubmit={submitFeedback}>
                    <label>Select interview</label>
                    <select required value={feedbackForm.interview_id} onChange={(e) => setFeedbackForm({ ...feedbackForm, interview_id: e.target.value })}>
                      <option value="">Choose an interview</option>
                      {interviews.map((item) => <option key={item.id} value={item.id}>{item.candidate_name} — {item.interview_date}</option>)}
                    </select>
                    <label>Rating (out of 5)</label>
                    <select value={feedbackForm.rating} onChange={(e) => setFeedbackForm({ ...feedbackForm, rating: e.target.value })}>
                      <option value="5">5 - Excellent</option><option value="4">4 - Very Good</option><option value="3">3 - Good</option><option value="2">2 - Average</option><option value="1">1 - Poor</option>
                    </select>
                    <label>Decision</label>
                    <select value={feedbackForm.decision} onChange={(e) => setFeedbackForm({ ...feedbackForm, decision: e.target.value })}>
                      <option>Selected</option><option>Rejected</option><option>On Hold</option>
                    </select>
                    <label>Feedback notes</label>
                    <textarea required value={feedbackForm.notes} onChange={(e) => setFeedbackForm({ ...feedbackForm, notes: e.target.value })} placeholder="Write interview observations..." />
                    <button className="extra-btn">Save Feedback</button>
                  </form>
                  <p className="muted-note">Feedback is currently stored in this browser.</p>
                </div>
                <div className="panel">
                  <h3 className="section-title">Feedback History</h3>
                  <p className="section-subtitle">{feedback.length} evaluations recorded</p>
                  {feedback.length === 0 ? <div className="empty-state">No feedback submitted yet.</div> : feedback.map((item) => (
                    <div className="notification-item" key={item.id}>
                      <div style={{ flex: 1 }}>
                        <strong>{item.candidate_name}</strong>
                        <p>{item.notes}</p>
                        <small>Rating: {item.rating}/5 · {item.decision} · {item.createdAt}</small>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {activeTab === "Pipeline" && (
              <div className="panel">
                <h3 className="section-title">Recruitment Pipeline</h3>
                <p className="section-subtitle">Track candidates through each hiring stage</p>
                <div className="pipeline-grid">
                  {pipelineStatuses.map((status) => {
                    const people = candidates.filter((item) => item.status === status);
                    return (
                      <div className="pipeline-column" key={status}>
                        <h4>{status} ({people.length})</h4>
                        {people.map((person) => (
                          <div className="pipeline-person" key={person.id}>
                            <strong>{person.name}</strong>
                            <p>{person.skills || "Skills not added"}</p>
                          </div>
                        ))}
                        {people.length === 0 && <small>No candidates</small>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === "Analytics" && (
              <div className="panel">
                <h3 className="section-title">Hiring Analytics</h3>
                <p className="section-subtitle">Current workspace performance overview</p>
                <div className="extra-grid">
                  <div className="extra-card"><h3>Task Completion</h3><div className="extra-number">{stats.total_tasks ? Math.round(stats.completed_tasks / stats.total_tasks * 100) : 0}%</div><div className="bar-track"><div className="bar-fill" style={{ width: `${stats.total_tasks ? stats.completed_tasks / stats.total_tasks * 100 : 0}%` }} /></div></div>
                  <div className="extra-card"><h3>Candidate Selection</h3><div className="extra-number">{candidates.length ? Math.round(selectedCount / candidates.length * 100) : 0}%</div><div className="bar-track"><div className="bar-fill" style={{ width: `${candidates.length ? selectedCount / candidates.length * 100 : 0}%` }} /></div></div>
                  <div className="extra-card"><h3>Total Interviews</h3><div className="extra-number">{stats.total_interviews}</div><p>Interviews scheduled in backend</p></div>
                  <div className="extra-card"><h3>Average Feedback</h3><div className="extra-number">{feedbackAverage}/5</div><p>Based on saved interview feedback</p></div>
                </div>
                <h3>Task Status Breakdown</h3>
                {[
                  ["Pending", stats.pending_tasks],
                  ["In Progress", stats.in_progress_tasks],
                  ["Completed", stats.completed_tasks],
                ].map(([name, value]) => (
                  <div key={name} style={{ marginTop: 16 }}>
                    <div style={{ display: "flex", justifyContent: "space-between" }}><strong>{name}</strong><span>{value}</span></div>
                    <div className="bar-track"><div className="bar-fill" style={{ width: `${stats.total_tasks ? value / stats.total_tasks * 100 : 0}%` }} /></div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === "Notifications" && (
              <div className="panel">
                <div className="panel-heading">
                  <div><h3>Notifications</h3><p>Recent activity in your workspace</p></div>
                  <button className="extra-btn secondary" onClick={markAllRead}>Mark all as read</button>
                </div>
                {notifications.length === 0 ? <div className="empty-state">No notifications yet.</div> : notifications.map((item) => (
                  <div className={`notification-item ${item.read ? "" : "unread"}`} key={item.id}>
                    <span>●</span>
                    <div><strong>{item.text}</strong><p>{item.time}</p></div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        <footer className="footer">
          <strong>Salarite</strong> · Hiring operations made simpler
        </footer>
      </main>
    </div>
  );
}

function StatCard({ label, value, icon, color }) {
  return (
    <div className={`stat-card ${color}`}>
      <div className="stat-top"><span>{label}</span><div className="stat-icon">{icon}</div></div>
      <strong>{value}</strong>
      <small>Live database count</small>
    </div>
  );
}

function TaskList({ tasks, role, updateTask }) {
  if (!tasks.length) return <div className="empty-state">No tasks available yet.</div>;

  return (
    <div className="task-list">
      {tasks.map((task) => (
        <div className="task-row" key={task.id}>
          <div className="task-main">
            <strong>{task.title}</strong>
            <p>{task.candidate_name || "No candidate"} · {task.assigned_to}</p>
            <div className="task-meta">
              <span className={`priority ${task.priority?.toLowerCase()}`}>{task.priority}</span>
              {task.due_date && <span>Due: {task.due_date}</span>}
            </div>
          </div>
          <div className="task-actions">
            <span className={`status ${task.status?.toLowerCase().replace(" ", "-")}`}>{task.status}</span>
            {role === "Virtual HR" && (
              <select value={task.status} onChange={(e) => updateTask(task.id, e.target.value)} aria-label={`Update status for ${task.title}`}>
                <option>Pending</option><option>In Progress</option><option>Completed</option>
              </select>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function InterviewList({ interviews, onJoin }) {
  if (!interviews.length) return <div className="empty-state">No interviews scheduled yet.</div>;

  return (
    <div className="interview-list">
      {interviews.map((interview) => (
        <div className="interview-row" key={interview.id}>
          <div className="calendar-icon">▣</div>
          <div className="interview-info">
            <strong>{interview.candidate_name}</strong>
            <p>{interview.interview_date} · {interview.interview_time}</p>
            <span>{interview.candidate_email || "Email not provided"}</span>
          </div>
          <div className="interview-tags">
            <span className="mode-tag">{interview.mode}</span>
            <small>{interview.status}</small>
            <button className="extra-btn" onClick={() => onJoin(interview)}>Join Interview</button>
          </div>
        </div>
      ))}
    </div>
  );
}

function InterviewRoom({ interview, onLeave }) {
  const [micOn, setMicOn] = useState(true);
  const [cameraOn, setCameraOn] = useState(true);
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState([]);

  function sendMessage(event) {
    event.preventDefault();
    if (!chatInput.trim()) return;
    setChatMessages((old) => [...old, { id: Date.now(), text: chatInput }]);
    setChatInput("");
  }

  return (
    <div className="panel">
      <div className="panel-heading">
        <div><h3>Interview Room</h3><p>Candidate: {interview.candidate_name}</p></div>
        <span className="mode-tag">{interview.mode} Mode</span>
      </div>

      <div className="room-screen">
        <div className="room-avatar">{interview.candidate_name.charAt(0).toUpperCase()}</div>
        <h2>{interview.candidate_name}</h2>
        <p>{interview.candidate_email || "Candidate"}</p>
        <p style={{ marginTop: 15, opacity: 0.8 }}>Demo Interview Interface</p>
      </div>

      {interview.mode === "Chat" && (
        <div className="extra-card">
          <h3>Interview Chat</h3>
          <div className="chat-box">
            {chatMessages.length === 0 ? <p>No messages yet. Start the conversation.</p> : chatMessages.map((item) => <div className="chat-bubble" key={item.id}>{item.text}</div>)}
          </div>
          <form className="extra-form" onSubmit={sendMessage}>
            <input value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Type your message..." />
            <button className="extra-btn">Send Message</button>
          </form>
        </div>
      )}

      <div className="room-controls">
        {interview.mode !== "Chat" && (
          <button className="extra-btn secondary" onClick={() => setMicOn(!micOn)}>{micOn ? "Mute Microphone" : "Unmute Microphone"}</button>
        )}
        {interview.mode === "Video" && (
          <button className="extra-btn secondary" onClick={() => setCameraOn(!cameraOn)}>{cameraOn ? "Turn Camera Off" : "Turn Camera On"}</button>
        )}
        <button className="extra-btn danger" onClick={onLeave}>End Interview</button>
      </div>
      <p className="room-disclaimer">Demo only: microphone, camera and actual audio/video calling are not connected.</p>
    </div>
  );
}

export default App;
