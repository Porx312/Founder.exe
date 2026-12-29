import { v } from "convex/values";
export const identity = { code: v.string(), studio: v.string() };
export function guard({ code, studio }) {
  if (
    !process.env.PREVIEW_CODE ||
    code !== process.env.PREVIEW_CODE ||
    !/^[a-f0-9-]{36}$/.test(studio)
  )
    throw Error("Private preview");
}
