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

// Fixed, isolated SQLite exercise. The input file contains only bounded numbers.
export const labScript = `import sqlite3, json, time
rps, hit = json.load(open("config.json"))
db=sqlite3.connect(":memory:")
db.execute("create table scores(id integer primary key, score integer)")
db.executemany("insert into scores values(?,?)",[(i,i*3) for i in range(1000)])
def run(percent):
    reads=0
    start=time.perf_counter()
    for i in range(rps):
        if i%100 < percent: continue
        db.execute("select score from scores where id=?",(i%1000,)).fetchone()
        reads+=1
    return {"reads":reads,"elapsed":round((time.perf_counter()-start)*1000,3)}
print(json.dumps({"direct":run(0),"cached":run(hit)}))`;
export const bench = action({
  args: { ...identity, rps: v.number(), hit: v.number() },
  handler: async (ctx, args) => {
    guard(args);
    const { rps, hit } = args;
    if (
      !Number.isInteger(rps) ||
      !Number.isInteger(hit) ||
      rps < 1 ||
      rps > 10000 ||
      hit < 0 ||
      hit > 100 ||
      !process.env.DAYTONA_API_KEY
    )
      throw Error("Check benchmark settings");
    if (
      (await ctx.runMutation("quota:reserve", { studio: args.studio })) !== "ok"
    )
      throw Error("Demo quota reached");
    const client = new Daytona({ apiKey: process.env.DAYTONA_API_KEY });
    const box = await client.create({
      language: "python",
      ephemeral: true,
      autoStopInterval: 2,
      networkBlockAll: true,
    });
    try {
      await box.fs.uploadFile(
        Buffer.from(JSON.stringify([rps, hit])),
        "config.json",
      );
      await box.fs.uploadFile(Buffer.from(labScript), "bench.py");
      const result = await box.process.executeCommand("python3 bench.py");
      if (result.exitCode !== 0) throw Error("Exercise failed");
      return JSON.parse(result.result);
    } finally {
      await client.delete(box);
    }
  },
});
