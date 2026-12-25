import { searchWikimediaImage } from '../../lib/driftCore.ts';

export async function handler(event: {
  httpMethod?: string;
  queryStringParameters?: Record<string, string | undefined> | null;
}) {
  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      headers: { 'Content-Type': 'application/json', Allow: 'GET' },
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  const q = event.queryStringParameters?.q || '';
  const result = await searchWikimediaImage(q);
  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(result),
  };
}
