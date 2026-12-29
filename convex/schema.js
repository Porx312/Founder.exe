import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
export default defineSchema({
  studios: defineTable({ studio: v.string(), snapshot: v.string() }).index(
    "by_studio",
    ["studio"],
  ),
});
