
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";


export default defineSchema({
  todos: defineTable({
    title: v.string(),
    done: v.boolean(),
    createdAt: v.number(), // Date.now()
  }).index("by_createdAt", ["createdAt"]),
});
