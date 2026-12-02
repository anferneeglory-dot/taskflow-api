import { useCallback, useEffect, useState } from "react";
import { api } from "./api.js";

const STATUSES = [
  { value: "todo", label: "To do" },
  { value: "in_progress", label: "In progress" },
  { value: "done", label: "Done" },
];

function AuthForm({ onLoggedIn }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "register") await api.register(email, password);
      const { access_token } = await api.login(email, password);
      onLoggedIn(access_token, email);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card auth" onSubmit={handleSubmit}>
      <h2>{mode === "login" ? "Log in" : "Create an account"}</h2>
      <label>
        Email
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </label>
      <label>
        Password
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button type="submit" disabled={busy}>
        {busy ? "Please wait…" : mode === "login" ? "Log in" : "Sign up"}
      </button>
      <button type="button" className="link" onClick={() => setMode(mode === "login" ? "register" : "login")}>
        {mode === "login" ? "No account? Sign up" : "Have an account? Log in"}
      </button>
      <p className="hint">The demo server sleeps when idle, so the first request can take about 30 seconds.</p>
    </form>
  );
}

function TaskBoard({ token, email, onLogout }) {
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const handleError = useCallback(
    (err) => {
      if (err.status === 401) onLogout();
      else setError(err.message);
    },
    [onLogout]
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setTasks(await api.listTasks(token, filter));
      setError("");
    } catch (err) {
      handleError(err);
    } finally {
      setLoading(false);
    }
  }, [token, filter, handleError]);

  useEffect(() => {
    load();
  }, [load]);

  async function addTask(e) {
    e.preventDefault();
    try {
      await api.createTask(token, { title, description: description || null });
      setTitle("");
      setDescription("");
      load();
    } catch (err) {
      handleError(err);
    }
  }

  async function changeStatus(id, status) {
    try {
      await api.updateTask(token, id, { status });
      load();
    } catch (err) {
      handleError(err);
    }
  }

  async function removeTask(id) {
    try {
      await api.deleteTask(token, id);
      load();
    } catch (err) {
      handleError(err);
    }
  }

  return (
    <div className="board">
      <header>
        <span>
          Signed in as <strong>{email}</strong>
        </span>
        <button className="link" onClick={onLogout}>
          Log out
        </button>
      </header>

      <form className="card new-task" onSubmit={addTask}>
        <input placeholder="New task title" value={title} onChange={(e) => setTitle(e.target.value)} required aria-label="Task title" />
        <input
          placeholder="Description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          aria-label="Task description"
        />
        <button type="submit">Add task</button>
      </form>

      <div className="filters" role="group" aria-label="Filter tasks">
        {[{ value: "", label: "All" }, ...STATUSES].map((s) => (
          <button key={s.value} className={filter === s.value ? "active" : ""} onClick={() => setFilter(s.value)}>
            {s.label}
          </button>
        ))}
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {loading ? (
        <p className="hint">Loading…</p>
      ) : tasks.length === 0 ? (
        <p className="hint">No tasks yet.</p>
      ) : (
        <ul className="tasks">
          {tasks.map((t) => (
            <li key={t.id} className={`card task ${t.status}`}>
              <div>
                <strong>{t.title}</strong>
                {t.description && <p>{t.description}</p>}
              </div>
              <div className="actions">
                <select value={t.status} onChange={(e) => changeStatus(t.id, e.target.value)} aria-label={`Status of ${t.title}`}>
                  {STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <button className="danger" onClick={() => removeTask(t.id)} aria-label={`Delete ${t.title}`}>
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState(() => {
    const saved = localStorage.getItem("taskflow-session");
    return saved ? JSON.parse(saved) : null;
  });

  const login = (token, email) => {
    const s = { token, email };
    localStorage.setItem("taskflow-session", JSON.stringify(s));
    setSession(s);
  };

  const logout = useCallback(() => {
    localStorage.removeItem("taskflow-session");
    setSession(null);
  }, []);

  return (
    <main>
      <h1>TaskFlow</h1>
      {session ? (
        <TaskBoard token={session.token} email={session.email} onLogout={logout} />
      ) : (
        <AuthForm onLoggedIn={login} />
      )}
      <footer>
        React front end for the <a href="https://github.com/anferneeglory-dot/taskflow-api">TaskFlow API</a> (FastAPI, JWT,
        SQLAlchemy)
      </footer>
    </main>
  );
}
