import jwt from 'jsonwebtoken';
import { NextRequest } from 'next/server';

const SECRET: string = process.env.JWT_SECRET ?? 'change_this_secret';

export function signToken(payload: object, expiresIn: string | number = '7d'): string {
  return jwt.sign(payload, SECRET, { expiresIn } as any);
}

export function verifyToken(token: string): any {
  return jwt.verify(token, SECRET);
}

export function getTokenFromHeader(req: NextRequest): string | null {
  const auth = req.headers.get('authorization') || '';
  if (!auth) return null;
  const parts = auth.split(' ');
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') return null;
  return parts[1];
}

export function requireAuth(req: NextRequest): any {
  const token = getTokenFromHeader(req);
  if (!token) throw new Error('Unauthorized');
  try {
    const payload = verifyToken(token);
    return payload;
  } catch (e) {
    throw new Error('Invalid token');
  }
}
