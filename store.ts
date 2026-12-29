import fs from 'node:fs/promises';
import path from 'node:path';

export type SocialPost = {
  id: string; platform: string; topic: string; language: string;
  title: string; caption: string; script: string; hashtags: string[];
  status: 'pending' | 'approved' | 'published' | 'rejected';
  createdAt: string; approvedAt?: string;
};
const dataDir = path.join(process.cwd(), 'data');
const dataFile = path.join(dataDir, 'posts.json');
async function ensure() {
  await fs.mkdir(dataDir, { recursive: true });
  try { await fs.access(dataFile); } catch { await fs.writeFile(dataFile, '[]', 'utf8'); }
}
export async function readPosts(): Promise<SocialPost[]> {
  await ensure();
  return JSON.parse(await fs.readFile(dataFile, 'utf8')) as SocialPost[];
}
export async function writePosts(posts: SocialPost[]) {
  await ensure();
  const tmp = dataFile + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(posts, null, 2), 'utf8');
  await fs.rename(tmp, dataFile);
}
