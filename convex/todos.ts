import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

export const list = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("todos")
      .withIndex("by_createdAt")
      .order("desc")
      .collect();
  },
});

export const add = mutation({
  args: { title: v.string() },
  handler: async (ctx, { title }) => {
    const t = title.trim();
    if (!t) throw new Error("Title required");
    return await ctx.db.insert("todos", {
      title: t,
      done: false,
      createdAt: Date.now(),
    });
  },
});

export const toggle = mutation({
  args: { id: v.id("todos") },
  handler: async (ctx, { id }) => {
    const td = await ctx.db.get(id);
    if (!td) return; // gracefully ignore if missing
    await ctx.db.patch(id, { done: !td.done });
  },
});

export const remove = mutation({
  args: { id: v.id("todos") },
  handler: async (ctx, { id }) => {
    const td = await ctx.db.get(id);
    if (!td) return; // ignore if it was already deleted
    await ctx.db.delete(id);
  },
});

export const clearCompleted = mutation({
  args: {},
  handler: async (ctx) => {
    const all = await ctx.db.query("todos").collect();
    const completed = all.filter((t) => t.done);
    for (const t of completed) {
      await ctx.db.delete(t._id);
    }
    return completed.length;
  },
});

export const edit = mutation({
  args: { id: v.id("todos"), title: v.string() },
  handler: async (ctx, { id, title }) => {
    const t = title.trim();
    if (!t) return;
    const todo = await ctx.db.get(id);
    if (!todo) return;
    await ctx.db.patch(id, { title: t });
  },
});
