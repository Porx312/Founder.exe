import { internalMutationGeneric as internalMutation } from "convex/server";
import { v } from "convex/values";

export const reserve = internalMutation({
  args: { studio: v.string() },
  handler: async (ctx, { studio }) => {
    const now = Date.now();
    const windows = [
      ["minute", 60000, 4],
      ["daily", 86400000, 20],
      ["studio:" + studio, 86400000, 10],
    ];
    const changes = [];
    for (const [scope, interval, limit] of windows) {
      const period = Math.floor(now / interval);
      const row = await ctx.db
        .query("aiUsage")
        .withIndex("by_scope", (q) => q.eq("scope", scope))
        .unique();
      const count = row?.period === period ? row.count : 0;
      if (count >= limit) return interval === 60000 ? "minute" : "day";
      changes.push({
        id: row?._id,
        values: { scope, period, count: count + 1 },
      });
    }
    for (const { id, values } of changes) {
      if (id) await ctx.db.patch(id, values);
      else await ctx.db.insert("aiUsage", values);
    }
    return "ok";
  },
});
