
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDroppable,
  useDraggable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Pencil,
  CalendarDays,
  X,
  Users,
  UserPlus,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";

// TASK CARD
function TaskCard({ card, listId, canEdit, onEdit, onDelete }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    isDragging,
  } = useDraggable({
    id: card._id,
    data: { type: "card", listId },
    disabled: !canEdit,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    opacity: isDragging ? 0.35 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className="group cursor-grab rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow-md active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="break-words font-medium text-slate-800">
          {card.title}
        </h3>

        {canEdit && (
          <div className="flex shrink-0 gap-1 opacity-0 group-hover:opacity-100">
            <button
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onEdit(card);
              }}
              className="rounded p-1 text-slate-500 hover:bg-slate-100"
              title="Edit card"
            >
              <Pencil size={14} />
            </button>

            <button
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onDelete(card._id);
              }}
              className="rounded p-1 text-red-500 hover:bg-red-50"
              title="Delete card"
            >
              <Trash2 size={14} />
            </button>
          </div>
        )}
      </div>

      {card.description && (
        <p className="mt-2 break-words text-sm text-slate-500">
          {card.description}
        </p>
      )}

      {card.dueDate && (
        <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
          <CalendarDays size={13} />
          {new Date(card.dueDate).toLocaleDateString()}
        </div>
      )}
    </div>
  );
}

// BOARD COLUMN
function BoardColumn({
  list,
  canEdit,
  onAddCard,
  onRename,
  onDelete,
  onEditCard,
  onDeleteCard,
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: list._id,
    data: { type: "list", listId: list._id },
  });

  return (
    <div
      ref={setNodeRef}
      className={`w-80 shrink-0 rounded-2xl p-3 transition-colors ${
        isOver ? "bg-indigo-100" : "bg-slate-100"
      }`}
    >
      <div className="mb-4 flex items-center justify-between gap-2 px-1">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="truncate font-semibold text-slate-700">
            {list.title}
          </h2>

          <span className="rounded-full bg-white px-2 py-0.5 text-xs text-slate-500">
            {list.cards?.length || 0}
          </span>
        </div>

        {canEdit && (
          <div className="flex shrink-0 gap-1">
            <button
              onClick={() => onRename(list)}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-white"
              title="Rename list"
            >
              <Pencil size={15} />
            </button>

            <button
              onClick={() => onDelete(list._id)}
              className="rounded-lg p-1.5 text-red-500 hover:bg-white"
              title="Delete list"
            >
              <Trash2 size={15} />
            </button>
          </div>
        )}
      </div>

      <div className="flex min-h-24 flex-col gap-3">
        {(list.cards || [])
          .slice()
          .sort((a, b) => a.position - b.position)
          .map((card) => (
            <TaskCard
              key={card._id}
              card={card}
              listId={list._id}
              canEdit={canEdit}
              onEdit={onEditCard}
              onDelete={onDeleteCard}
            />
          ))}
      </div>

      {canEdit && (
        <button
          onClick={() => onAddCard(list._id)}
          className="mt-3 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm text-slate-500 hover:bg-white hover:text-indigo-600"
        >
          <Plus size={16} />
          Add a card
        </button>
      )}
    </div>
  );
}

// MAIN BOARD PAGE
export default function BoardPage() {
  const { boardId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [board, setBoard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({
    title: "",
    description: "",
  });

  const [selectedList, setSelectedList] = useState("");
  const [saving, setSaving] = useState(false);
  const [activeCard, setActiveCard] = useState(null);

  // MEMBER MANAGEMENT STATE
  const [showMembers, setShowMembers] = useState(false);
  const [memberEmail, setMemberEmail] = useState("");
  const [memberRole, setMemberRole] = useState("viewer");

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  // LOAD BOARD
  const loadBoard = async () => {
    try {
      setError("");
      const response = await api.get(`/boards/${boardId}`);
      setBoard(response.data.board);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load this board."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBoard();
  }, [boardId]);

  // ACCESS CONTROL
  const member = board?.members?.find(
    (item) =>
      String(item.user?._id || item.user) ===
      String(user?.id || user?._id)
  );

  const role =
    member?.role ||
    (String(board?.owner?._id || board?.owner) ===
    String(user?.id || user?._id)
      ? "owner"
      : "viewer");

  const canEdit = role === "owner" || role === "member";
  const isOwner = role === "owner";

  // MODAL HELPERS
  const showModal = (type, listId = "", item = null) => {
    setSelectedList(listId);

    setForm({
      title: item?.title || "",
      description: item?.description || "",
    });

    setModal({ type, item });
  };

  const closeModal = () => {
    setModal(null);
    setForm({ title: "", description: "" });
  };

  // CREATE / EDIT LISTS AND CARDS
  const submitForm = async (e) => {
    e.preventDefault();

    if (!form.title.trim()) return;

    setSaving(true);

    try {
      const { type, item } = modal;

      if (type === "addList") {
        await api.post(`/boards/${boardId}/lists`, {
          title: form.title.trim(),
        });
      }

      if (type === "renameList") {
        await api.put(
          `/boards/${boardId}/lists/${item._id}`,
          { title: form.title.trim() }
        );
      }

      if (type === "addCard") {
        await api.post(
          `/boards/${boardId}/lists/${selectedList}/cards`,
          {
            title: form.title.trim(),
            description: form.description.trim(),
          }
        );
      }

      if (type === "editCard") {
        await api.put(
          `/boards/${boardId}/lists/${item.listId}/cards/${item._id}`,
          {
            title: form.title.trim(),
            description: form.description.trim(),
          }
        );
      }

      closeModal();
      await loadBoard();
    } catch (err) {
      setNotice(
        err.response?.data?.message || "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  };

  // DELETE LIST
  const deleteList = async (listId) => {
    if (!window.confirm("Delete this list and all its cards?")) return;

    try {
      await api.delete(`/boards/${boardId}/lists/${listId}`);
      await loadBoard();
    } catch (err) {
      setNotice(
        err.response?.data?.message || "Could not delete list."
      );
    }
  };

  // DELETE CARD
  const deleteCard = async (listId, cardId) => {
    if (!window.confirm("Delete this card?")) return;

    try {
      await api.delete(
        `/boards/${boardId}/lists/${listId}/cards/${cardId}`
      );

      await loadBoard();
    } catch (err) {
      setNotice(
        err.response?.data?.message || "Could not delete card."
      );
    }
  };

  // DRAG AND DROP
  const handleDragEnd = async ({ active, over }) => {
    setActiveCard(null);

    if (!over || !canEdit) return;

    const sourceListId = active.data.current?.listId;

    const targetListId =
      over.data.current?.listId || String(over.id);

    if (!sourceListId || !targetListId) return;

    const sourceList = board.lists.find(
      (list) => String(list._id) === String(sourceListId)
    );

    const targetList = board.lists.find(
      (list) => String(list._id) === String(targetListId)
    );

    if (!sourceList || !targetList) return;

    const cardId = String(active.id);

    if (
      String(over.id) === cardId &&
      sourceListId === targetListId
    ) {
      return;
    }

    const targetCards = [...(targetList.cards || [])].sort(
      (a, b) => a.position - b.position
    );

    const targetIndex = targetCards.findIndex(
      (card) => String(card._id) === String(over.id)
    );

    let newPosition =
      targetIndex >= 0 ? targetIndex : targetCards.length;

    // When moving within the same list, account for removal
    // of the dragged card before inserting it.
    if (
      String(sourceListId) === String(targetListId) &&
      targetIndex >= 0
    ) {
      const sourceIndex = targetCards.findIndex(
        (card) => String(card._id) === cardId
      );

      if (sourceIndex >= 0 && sourceIndex < targetIndex) {
        newPosition = Math.max(0, targetIndex - 1);
      }
    }

    try {
      const response = await api.patch(
        `/boards/${boardId}/cards/move`,
        {
          cardId,
          sourceListId,
          targetListId,
          newPosition,
        }
      );

      setBoard(response.data.board);
    } catch (err) {
      setNotice(
        err.response?.data?.message || "Could not move card."
      );

      await loadBoard();
    }
  };

  const findCard = (id) => {
    for (const list of board?.lists || []) {
      const card = (list.cards || []).find(
        (item) => String(item._id) === String(id)
      );

      if (card) return card;
    }

    return null;
  };

  // INVITE MEMBER
  const addMember = async (e) => {
    e.preventDefault();

    if (!memberEmail.trim()) return;

    setSaving(true);

    try {
      await api.post(`/boards/${boardId}/members`, {
        email: memberEmail.trim(),
        role: memberRole,
      });

      setMemberEmail("");
      setMemberRole("viewer");
      setShowMembers(false);

      setNotice("Member added successfully!");

      await loadBoard();
    } catch (err) {
      setNotice(
        err.response?.data?.message ||
        "Could not add member. Make sure this user is registered."
      );
    } finally {
      setSaving(false);
    }
  };

  // LOADING SCREEN
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoaderCircle
          className="animate-spin text-indigo-600"
          size={32}
        />
      </div>
    );
  }

  // ERROR SCREEN
  if (error || !board) {
    return (
      <div className="p-10 text-center">
        <p className="text-red-600">
          {error || "Board not found."}
        </p>

        <button
          onClick={() => navigate("/dashboard")}
          className="mt-4 text-indigo-600"
        >
          Back to dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* HEADER */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white px-5 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => navigate("/dashboard")}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            >
              <ArrowLeft size={20} />
            </button>

            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold text-slate-800">
                {board.title}
              </h1>

              <p className="text-xs text-slate-500">
                {board.description || "Your project workspace"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {isOwner && (
              <button
                onClick={() => setShowMembers(true)}
                className="flex items-center gap-2 rounded-xl bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                <UserPlus size={16} />
                <span className="hidden sm:inline">
                  Manage members
                </span>
              </button>
            )}

            <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold capitalize text-indigo-700">
              {role}
            </span>

            <div className="hidden items-center gap-1 text-sm text-slate-500 sm:flex">
              <Users size={16} />
              {board.members?.length || 1}
            </div>
          </div>
        </div>
      </header>

      {/* BOARD CONTENT */}
      <main className="mx-auto max-w-7xl px-5 py-8">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">
              Board workspace
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Organize your tasks and keep your project moving.
            </p>
          </div>

          {canEdit && (
            <button
              onClick={() => showModal("addList")}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              <Plus size={17} />
              Add list
            </button>
          )}
        </div>

        {notice && (
          <div className="mb-4 flex items-center justify-between rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {notice}

            <button onClick={() => setNotice("")}>
              <X size={16} />
            </button>
          </div>
        )}

        {!canEdit && (
          <p className="mb-5 rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
            You have viewer access. You can view tasks but cannot make changes.
          </p>
        )}

        <DndContext
          sensors={sensors}
          onDragStart={({ active }) =>
            setActiveCard(findCard(active.id))
          }
          onDragEnd={handleDragEnd}
          onDragCancel={() => setActiveCard(null)}
        >
          <div className="flex items-start gap-5 overflow-x-auto pb-8">
            {(board.lists || [])
              .slice()
              .sort((a, b) => a.position - b.position)
              .map((list) => (
                <BoardColumn
                  key={list._id}
                  list={list}
                  canEdit={canEdit}
                  onAddCard={(id) => showModal("addCard", id)}
                  onRename={(item) =>
                    showModal("renameList", "", item)
                  }
                  onDelete={deleteList}
                  onEditCard={(card) =>
                    showModal("editCard", "", {
                      ...card,
                      listId: list._id,
                    })
                  }
                  onDeleteCard={(id) =>
                    deleteCard(list._id, id)
                  }
                />
              ))}

            {board.lists?.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
                No lists yet. Add your first list to get started.
              </div>
            )}
          </div>

          <DragOverlay>
            {activeCard ? (
              <div className="w-72 rounded-xl border bg-white p-4 shadow-xl">
                <p className="font-medium text-slate-800">
                  {activeCard.title}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Moving task...
                </p>
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </main>

      {/* CREATE / EDIT LIST AND CARD MODAL */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={submitForm}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-800">
                {modal.type === "addList" && "Create a new list"}
                {modal.type === "renameList" && "Rename list"}
                {modal.type === "addCard" && "Create a new card"}
                {modal.type === "editCard" && "Edit card"}
              </h2>

              <button type="button" onClick={closeModal}>
                <X size={20} className="text-slate-400" />
              </button>
            </div>

            <label className="mb-2 block text-sm font-medium text-slate-700">
              Title
            </label>

            <input
              autoFocus
              required
              maxLength={100}
              value={form.title}
              onChange={(e) =>
                setForm({ ...form, title: e.target.value })
              }
              placeholder="Enter a title"
              className="mb-4 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />

            {(modal.type === "addCard" ||
              modal.type === "editCard") && (
              <>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Description
                </label>

                <textarea
                  rows={4}
                  maxLength={1000}
                  value={form.description}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      description: e.target.value,
                    })
                  }
                  placeholder="Describe this task (optional)"
                  className="mb-5 w-full resize-none rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </>
            )}

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={closeModal}
                className="rounded-xl px-4 py-2 text-sm text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MANAGE MEMBERS MODAL */}
      {showMembers && isOwner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  Manage board members
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Invite registered users to collaborate.
                </p>
              </div>

              <button
                onClick={() => setShowMembers(false)}
                className="rounded-lg p-1 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={addMember} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Member email
                </label>

                <input
                  type="email"
                  required
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  placeholder="person@example.com"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Choose role
                </label>

                <select
                  value={memberRole}
                  onChange={(e) => setMemberRole(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3"
                >
                  <option value="member">
                    Member — Can edit
                  </option>

                  <option value="viewer">
                    Viewer — Read only
                  </option>
                </select>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <UserPlus size={17} />
                {saving ? "Adding..." : "Add member"}
              </button>
            </form>

            <div className="mt-6 border-t pt-4">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                <ShieldCheck size={16} />
                Current members
              </h3>

              <div className="space-y-3">
                {board.members?.map((item) => (
                  <div
                    key={item.user?._id || item.user}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-700">
                        {item.user?.name ||
                          item.user?.email ||
                          "Board member"}
                      </p>

                      {item.user?.email && (
                        <p className="truncate text-xs text-slate-400">
                          {item.user.email}
                        </p>
                      )}
                    </div>

                    <span className="rounded-full bg-slate-100 px-3 py-1 capitalize text-slate-600">
                      {item.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
