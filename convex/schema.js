import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
export default defineSchema({
  aiUsage: defineTable({
    scope: v.string(),
    period: v.number(),
    count: v.number(),
  }).index("by_scope", ["scope"]),
  studios: defineTable({ studio: v.string(), snapshot: v.string() }).index(
    "by_studio",
    ["studio"],
  ),
});
