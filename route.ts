import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import { randomUUID } from 'node:crypto';
import { readPosts, writePosts, SocialPost } from '@/lib/store';
import { authorized, unauthorized } from '@/lib/auth';

export const runtime = 'nodejs';
export async function POST(req: NextRequest) {
  if (!authorized(req)) return unauthorized();
  try {
    const { topic, platform, language } = await req.json();
    if (typeof topic !== 'string' || topic.trim().length < 3 || topic.length > 500) {
      return NextResponse.json({ error: 'Topic must be 3–500 characters.' }, { status: 400 });
    }
    if (!['YouTube', 'Instagram', 'Facebook'].includes(platform)) {
      return NextResponse.json({ error: 'Unsupported platform.' }, { status: 400 });
    }
    if (!['Hindi', 'English', 'Hinglish'].includes(language)) {
      return NextResponse.json({ error: 'Unsupported language.' }, { status: 400 });
    }
    if (!process.env.OPENAI_API_KEY) return NextResponse.json({ error: 'OPENAI_API_KEY is missing. Add it to .env.local.' }, { status: 503 });
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const prompt = `Create original social-media content for ${platform}. Language: ${language}. Topic: ${topic}. Return ONLY valid JSON with keys title (string), caption (string), script (string), hashtags (array of 8-12 strings, each starting with #). Make it platform-appropriate, engaging, truthful, and avoid promising virality. For YouTube include a useful video script; for Instagram create a reel/post script; for Facebook create a post and optional short video script. Do not include copyrighted song lyrics.`;
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
      input: [{ role: 'system', content: 'You are a careful bilingual social media content strategist. Follow the requested output schema exactly.' }, { role: 'user', content: prompt }],
    });
    const raw = response.output_text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    const result = JSON.parse(raw);
    const post: SocialPost = {
      id: randomUUID(), platform, topic: topic.trim(), language,
      title: String(result.title || ''), caption: String(result.caption || ''),
      script: String(result.script || ''),
      hashtags: Array.isArray(result.hashtags) ? result.hashtags.map(String).slice(0, 15) : [],
      status: 'pending', createdAt: new Date().toISOString(),
    };
    const posts = await readPosts();
    posts.unshift(post);
    await writePosts(posts);
    return NextResponse.json({ post });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Content generation failed. Check API key, model access, and server logs.' }, { status: 500 });
  }
}
