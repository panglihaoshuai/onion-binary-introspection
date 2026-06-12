import { readFile } from "node:fs/promises";
import path from "node:path";
import Link from "next/link";

export default async function SkillPage() {
  const skill = await readFile(path.join(process.cwd(), "docs", "skill.md"), "utf8");
  return (
    <main className="doc-page">
      <Link href="/" className="text-link">返回工具</Link>
      <h1>Skill 原文</h1>
      <pre>{skill}</pre>
    </main>
  );
}
