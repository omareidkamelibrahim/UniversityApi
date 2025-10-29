import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import prisma from '@/lib/prisma';
import { signToken } from '@/lib/auth';

type ReqBody = {
  userName?: string;
  email?: string;
  password?: string;
  role?: string;
};

export async function POST(req: Request) {
  try {
    const body: ReqBody = await req.json();
    const userName = (body.userName || '').trim();
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';
    const role = (body.role || 'STUDENT').toUpperCase();

    // Basic validation
    if (!userName || !email || !password) {
      return NextResponse.json({ message: 'Missing fields' }, { status: 400 });
    }

    // Password constraints
    if (password.length < 8) {
      return NextResponse.json(
        { message: 'Password must be at least 8 characters' },
        { status: 400 },
      );
    }

    // Check existing email (normalized)
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ message: 'Email already used' }, { status: 400 });
    }

    // Hash the password securely
    const saltRounds = 12; // recommended >= 10, increase for extra security (tradeoff: CPU)
    const salt = await bcrypt.genSalt(saltRounds);
    const hash = await bcrypt.hash(password, salt);

    // Create user without returning password
    const user = await prisma.user.create({
      data: {
        userName,
        email,
        password: hash,
        role,
      },
      select: {
        id: true,
        userName: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    // Sign token (ensure signToken does not include password)
    const token = signToken({ id: user.id, email: user.email, role: user.role });

    return NextResponse.json({ user, token });
  } catch (e: any) {
    console.error('Register error:', e);
    return NextResponse.json({ message: e?.message || 'Server error' }, { status: 500 });
  }
}
