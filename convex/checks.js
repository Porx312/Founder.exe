"use node";
import { Daytona } from "@daytona/sdk";
import { actionGeneric as action } from "convex/server";
import { v } from "convex/values";
import { guard, identity } from "./access.js";

// The uploaded HTML is parsed as data. The command never contains user input.
export const auditScript = `from html.parser import HTMLParser
import json
class Audit(HTMLParser):
 def __init__(self):
  super().__init__()
  self.tags=[]
  self.props=[]
 def handle_starttag(self,tag,attrs):
  self.tags.append(tag)
  self.props.append(dict(attrs))
a=Audit()
a.feed(open("product.html",encoding="utf-8").read())
print(json.dumps({
 "Document title": "title" in a.tags,
 "One primary heading": a.tags.count("h1")==1,
 "Language declared": any(p.get("lang") for p in a.props),
 "Mobile viewport": any(p.get("name")=="viewport" for p in a.props),
 "Contact link":any(p.get("href","").startswith("mailto:") for p in a.props),
 "No embedded scripts":"script" not in a.tags
}))`;
export const audit = action({
  args: { ...identity, html: v.string() },
  handler: async (_, args) => {
    guard(args);
    if (!process.env.DAYTONA_API_KEY || args.html.length > 12000)
      throw Error("Audit unavailable");
    const daytona = new Daytona({ apiKey: process.env.DAYTONA_API_KEY });
    const box = await daytona.create({
      language: "python",
      ephemeral: true,
      autoStopInterval: 2,
      networkBlockAll: true,
    });
    try {
      await box.fs.uploadFile(Buffer.from(args.html), "product.html");
      await box.fs.uploadFile(Buffer.from(auditScript), "audit.py");
      const result = await box.process.executeCommand("python3 audit.py");
      if (result.exitCode !== 0) throw Error("Audit failed");
      return JSON.parse(result.result);
    } finally {
      await daytona.delete(box);
    }
  },
});
