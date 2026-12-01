
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, FolderKanban, LogOut, ArrowRight } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [boards, setBoards] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchBoards = async () => {
    try {
      const { data } = await api.get("/boards");
      setBoards(data.boards);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load boards");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBoards();
  }, []);

  const createBoard = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const { data } = await api.post("/boards", { title, description });
      setBoards((previous) => [data.board, ...previous]);
      setTitle("");
      setDescription("");
      setShowForm(false);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create board");
    }
  };

  const deleteBoard = async (boardId) => {
    if (!window.confirm("Are you sure you want to delete this board?")) return;

    try {
      await api.delete(`/boards/${boardId}`);
      setBoards((previous) => previous.filter((board) => board._id !== boardId));
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete board");
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="flex items-center justify-between border-b bg-white px-6 py-5 md:px-12">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-indigo-600 p-2 text-lg font-bold text-white">P</div>
          <span className="text-xl font-bold">ProjectFlow</span>
        </div>

        <div className="flex items-center gap-4">
          <span className="hidden text-sm text-slate-600 sm:block">
            Hi, {user?.name}
          </span>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-slate-100"
          >
            <LogOut size={16} /> Logout
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-12">
        <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Your workspace</h1>
            <p className="mt-2 text-slate-500">Manage your projects and keep work moving.</p>
          </div>

          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
          >
            <Plus size={18} /> New board
          </button>
        </div>

        {error && (
          <div className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {showForm && (
          <form onSubmit={createBoard} className="mb-8 max-w-lg space-y-4 rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold">Create a board</h2>

            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Board name"
              className="w-full rounded-lg border px-4 py-3 outline-none focus:border-indigo-500"
            />

            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this board for?"
              rows="3"
              className="w-full rounded-lg border px-4 py-3 outline-none focus:border-indigo-500"
            />

            <div className="flex gap-3">
              <button className="rounded-lg bg-indigo-600 px-5 py-2 text-white hover:bg-indigo-700">
                Create
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border px-5 py-2 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Your boards</h2>
          <span className="text-sm text-slate-500">{boards.length} boards</span>
        </div>

        {loading ? (
          <p className="text-slate-500">Loading your boards...</p>
        ) : boards.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed bg-white py-20 text-center">
            <FolderKanban className="mx-auto mb-4 text-slate-400" size={42} />
            <h3 className="text-lg font-semibold">No boards yet</h3>
            <p className="mt-2 text-slate-500">Create your first board to get started.</p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {boards.map((board) => {
              const role = board.members?.find(
                (member) => member.user === user?.id || member.user?._id === user?.id
              )?.role;

              return (
                <div
                  key={board._id}
                  className="rounded-xl border bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <div className="rounded-lg bg-indigo-50 p-3 text-indigo-600">
                      <FolderKanban size={22} />
                    </div>
                    {role && (
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium capitalize text-slate-600">
                        {role}
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg font-semibold">{board.title}</h3>
                  <p className="mt-2 min-h-10 text-sm text-slate-500">
                    {board.description || "No description"}
                  </p>

                  <div className="mt-5 flex items-center justify-between">
                    <button
                      onClick={() => navigate(`/board/${board._id}`)}
                      className="flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
                    >
                      Open board <ArrowRight size={16} />
                    </button>

                    {role === "owner" && (
                      <button
                        onClick={() => deleteBoard(board._id)}
                        className="text-sm text-red-500 hover:text-red-700"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
