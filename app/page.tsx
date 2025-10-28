"use client";

import { useState, FormEvent, useMemo } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { useEffect } from "react";





type TempTodo = { _id: string; title: string; done: boolean; _temp: true };

export default function HomePage() {
  const todos = useQuery(api.todos.list);
  const add = useMutation(api.todos.add);
  const toggle = useMutation(api.todos.toggle);
  const remove = useMutation(api.todos.remove);
  const clearCompleted = useMutation(api.todos.clearCompleted);
  
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);

  // optimistic state
  const [pendingTodos, setPendingTodos] = useState<TempTodo[]>([]);
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const edit = useMutation(api.todos.edit);
const [editingId, setEditingId] = useState<string | null>(null);
const [editTitle, setEditTitle] = useState("");

  const allTodos = useMemo(() => {
    // pending first, then server todos
    return [
      ...pendingTodos,
      ...(todos ?? []),
    ];
  }, [pendingTodos, todos]);

  type Filter = "all" | "active" | "completed";
const [filter, setFilter] = useState<Filter>("all");

const total = allTodos.length;
const activeCount = allTodos.filter((t) => !t.done).length;
const completedCount = total - activeCount;

const visibleTodos = useMemo(() => {
  if (filter === "active") return allTodos.filter((t) => !t.done);
  if (filter === "completed") return allTodos.filter((t) => t.done);
  return allTodos;
}, [allTodos, filter]);



const [snapshot, setSnapshot] = useState<any[] | null>(null);
const [online, setOnline] = useState(true);

// 1) Load cached list on first render
useEffect(() => {
  try {
    const raw = localStorage.getItem("todosSnapshot");
    if (raw) setSnapshot(JSON.parse(raw));
  } catch {}
}, []);

// 2) Save fresh list whenever Convex returns it
useEffect(() => {
  if (todos) {
    try {
      localStorage.setItem("todosSnapshot", JSON.stringify(todos));
    } catch {}
  }
}, [todos]);

// 3) Track online/offline
useEffect(() => {
  setOnline(navigator.onLine);
  const on = () => setOnline(true);
  const off = () => setOnline(false);
  window.addEventListener("online", on);
  window.addEventListener("offline", off);
  return () => {
    window.removeEventListener("online", on);
    window.removeEventListener("offline", off);
  };
}, []);



  async function onAdd(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const t = title.trim();
    if (!t) return;
  
    const temp: TempTodo = {
      _id: `temp-${Date.now()}`,
      title: t,
      done: false,
      _temp: true,
    };
  
    setPendingTodos((p) => [temp, ...p]);
    setTitle("");
    setAdding(true);
  
    try {
      await add({ title: t });
      // ✅ remove the temp row once server insert succeeds
      setPendingTodos((p) => p.filter((x) => x._id !== temp._id));
    } catch (err: any) {
      // rollback on error (kept as-is)
      setPendingTodos((p) => p.filter((x) => x._id !== temp._id));
      setError(err?.message ?? "Failed to add todo");
    } finally {
      setAdding(false);
    }
  }
  

  if (todos === undefined) {
    return <p className="text-sm text-gray-500">Loading…</p>;
  }

  return (
    <section className="space-y-4">
      {!online && (
  <div className="rounded-md border border-yellow-300 bg-yellow-50 p-2 text-sm text-yellow-800">
    Offline — showing cached list. Changes may not save.
  </div>
)}

      <form onSubmit={onAdd} className="flex gap-2">
      <input
  value={title}
  onChange={(e) => setTitle(e.target.value)}
  onKeyDown={(e) => {
    if (e.key === "Escape") setTitle("");
  }}
  autoFocus
  className="flex-1 rounded-lg border px-3 py-2 outline-none focus:ring"
  placeholder="Add a todo…"
/>

        <button
          type="submit"
          disabled={adding || title.trim().length === 0}
          className="rounded-lg border px-4 py-2 hover:bg-gray-100 disabled:opacity-50"
        >
          
          {adding ? "Adding…" : "Add"}
        </button>
      </form>

      {error && (
        <p role="status" className="text-sm text-red-600">
          {error}
        </p>
      )}

<div className="flex items-center justify-between">
  <div className="text-sm text-gray-600">
    {activeCount} active · {completedCount} completed · {total} total
  </div>

  <div className="flex items-center gap-2">
    {(["all","active","completed"] as const).map((f) => (
      <button
        key={f}
        type="button"
        onClick={() => setFilter(f)}
        className={
          "rounded-lg border px-3 py-1 text-sm hover:bg-gray-100 " +
          (filter === f ? "bg-gray-100" : "")
        }
      >
        {f[0].toUpperCase() + f.slice(1)}
      </button>
    ))}

    <button
      type="button"
      disabled={completedCount === 0}
      onClick={async () => {
        setBusyId("clear");
        try {
          await clearCompleted({});
        } finally {
          setBusyId(null);
        }
      }}
      className="rounded-lg border px-3 py-1 text-sm hover:bg-gray-100 disabled:opacity-50"
    >
      Clear completed
    </button>
  </div>
</div>




<ul className="divide-y rounded-lg border bg-white">
  {visibleTodos.map((t) => {
    const isTemp = (t as any)._temp === true;
    const id = (t as any)._id as string;
    const isEditing = editingId === id;

    return (
      <li key={id} className="flex items-center justify-between p-3">
        <div className="flex items-center gap-2 flex-1">
          {!isEditing ? (
            <>
              <input
                type="checkbox"
                checked={t.done}
                disabled={isTemp || busyId === id}
                onChange={async () => {
                  setBusyId(id);
                  try {
                    if (!isTemp) await toggle({ id: id as any });
                  } finally {
                    setBusyId(null);
                  }
                }}
              />
              <span
                onDoubleClick={() => {
                  setEditingId(id);
                  setEditTitle(t.title);
                }}
                className={
                  (t.done ? "line-through text-gray-500 " : "") +
                  "cursor-pointer flex-1"
                }
              >
                {t.title}
                {isTemp && <em className="ml-2 text-xs text-gray-400">(saving…)</em>}
              </span>
            </>
          ) : (
            <input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              onKeyDown={async (e) => {
                if (e.key === "Enter") {
                  await edit({ id: id as any, title: editTitle });
                  setEditingId(null);
                } else if (e.key === "Escape") {
                  setEditingId(null);
                }
              }}
              autoFocus
              className="flex-1 rounded border px-2 py-1 outline-none"
            />
          )}
        </div>

        {!isEditing && (
          <button
            disabled={isTemp || busyId === id}
            className="text-sm text-red-600 hover:underline disabled:opacity-50"
            onClick={async () => {
              setBusyId(id);
              try {
                if (!isTemp) await remove({ id: id as any });
                setPendingTodos((p) => p.filter((x) => x._id !== id));
              } finally {
                setBusyId(null);
              }
            }}
          >
            Delete
          </button>
        )}
      </li>
    );
  })}
  {visibleTodos.length === 0 && (
    <li className="p-3 text-sm text-gray-500">No todos here. Try another filter ↑</li>
  )}
</ul>
    </section>
  );
}
