import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App.jsx";

function jsonResponse(body, status = 200) {
  return Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) });
}

describe("TaskFlow web app", () => {
  let tasks;

  beforeEach(() => {
    localStorage.clear();
    tasks = [];
    globalThis.fetch = vi.fn((url, opts = {}) => {
      const method = opts.method || "GET";
      if (url.endsWith("/auth/login")) {
        const params = new URLSearchParams(opts.body);
        return params.get("password") === "secret123"
          ? jsonResponse({ access_token: "tok", token_type: "bearer" })
          : jsonResponse({ detail: "Incorrect email or password" }, 401);
      }
      if (url.endsWith("/auth/register")) return jsonResponse({ id: 1, email: "a@b.com" }, 201);
      if (url.includes("/tasks") && method === "GET") return jsonResponse(tasks);
      if (url.endsWith("/tasks") && method === "POST") {
        const task = { id: tasks.length + 1, status: "todo", ...JSON.parse(opts.body) };
        tasks.push(task);
        return jsonResponse(task, 201);
      }
      if (method === "DELETE") {
        const id = Number(url.split("/").pop());
        tasks = tasks.filter((t) => t.id !== id);
        return Promise.resolve({ ok: true, status: 204, json: () => Promise.resolve(null) });
      }
      return jsonResponse({}, 404);
    });
  });

  afterEach(() => { cleanup(); vi.restoreAllMocks(); });

  async function logIn(password = "secret123") {
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByLabelText("Email"), "a@b.com");
    await user.type(screen.getByLabelText("Password"), password);
    await user.click(screen.getByRole("button", { name: "Log in" }));
    return user;
  }

  it("shows the login form when signed out", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "Log in" })).toBeInTheDocument();
  });

  it("shows an error for a wrong password", async () => {
    await logIn("wrongpass");
    expect(await screen.findByRole("alert")).toHaveTextContent("Incorrect email or password");
  });

  it("logs in, adds a task and deletes it", async () => {
    const user = await logIn();
    expect(await screen.findByText("No tasks yet.")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Task title"), "Write cover letter");
    await user.click(screen.getByRole("button", { name: "Add task" }));
    expect(await screen.findByText("Write cover letter")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Delete Write cover letter" }));
    await waitFor(() => expect(screen.queryByText("Write cover letter")).not.toBeInTheDocument());
  });

  it("logs out and clears the saved session", async () => {
    const user = await logIn();
    await user.click(await screen.findByRole("button", { name: "Log out" }));
    expect(screen.getByRole("heading", { name: "Log in" })).toBeInTheDocument();
    expect(localStorage.getItem("taskflow-session")).toBeNull();
  });
});
