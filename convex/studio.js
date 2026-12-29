import { geminiKey } from "./gemini.js";
import { mutationGeneric as mutation } from "convex/server";
import { v } from "convex/values";
import { guard, identity } from "./access.js";
export const save = mutation({
  args: { ...identity, snapshot: v.string() },
  handler: async (ctx, args) => {
    guard(args);
    const { studio, snapshot } = args;
    if (snapshot.length > 4096) throw Error("Oversized save");
    const old = await ctx.db
      .query("studios")
      .withIndex("by_studio", (q) => q.eq("studio", studio))
      .unique();
    if (old) await ctx.db.patch(old._id, { snapshot });
    else await ctx.db.insert("studios", { studio, snapshot });
  },
});
import { queryGeneric as query } from "convex/server";
export const load = query({
  args: identity,
  handler: async (ctx, args) => {
    guard(args);
    const row = await ctx.db
      .query("studios")
      .withIndex("by_studio", (q) => q.eq("studio", args.studio))
      .unique();
    return row?.snapshot ?? null;
  },
});

// Report availability only. No credentials or account metadata leave Convex.
export const capabilities = query({
  args: {},
  handler: () => ({
    preview: !!process.env.PREVIEW_CODE,
    mastra: !!geminiKey(process.env),
    firecrawl: !!process.env.FIRECRAWL_API_KEY,
    supermemory: !!process.env.SUPERMEMORY_API_KEY,
    assemblyai: !!process.env.ASSEMBLYAI_API_KEY,
    daytona: !!process.env.DAYTONA_API_KEY,
  }),
});
