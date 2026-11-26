import { runSubmission } from '@/lib/runner';
import type { LanguageId } from '@/lib/questions';

export async function POST(request: Request) {
  const body = await request.json();
  const language = body.language as LanguageId;
  const result = await runSubmission(String(body.questionId), language, String(body.code || ''));
  return Response.json(result);
}
