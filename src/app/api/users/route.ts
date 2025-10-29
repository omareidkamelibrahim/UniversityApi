import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';

const allowedRoles = ['ADMIN', 'USER', 'INSTRUCTOR'];

function parseListParams(url: URL) {
  const page = Number(url.searchParams.get('page') || '1');
  const pageSize = Number(url.searchParams.get('pageSize') || '10');
  const sortBy = url.searchParams.get('sortBy') || 'createdAt';
  const sortOrder = (url.searchParams.get('sortOrder') || 'desc') as 'asc' | 'desc';
  const search = url.searchParams.get('search') || '';
  return { page, pageSize, sortBy, sortOrder, search };
}

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const payload: any = requireAuth(req);
    if (payload.role !== 'ADMIN')
      return NextResponse.json({ message: 'Forbidden' }, { status: 403 });

    const { page, pageSize, sortBy, sortOrder, search } = parseListParams(url);
    const where = search
      ? {
          OR: [
            { userName: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {};

    const total = await prisma.user.count({ where });
    const users = await prisma.user.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: { [sortBy]: sortOrder },
      select: { id: true, userName: true, email: true, role: true, createdAt: true },
    });

    return NextResponse.json({ data: users, page, pageSize, total });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ message: e.message || 'Server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const payload: any = requireAuth(req);
    if (payload.role !== 'ADMIN')
      return NextResponse.json({ message: 'Forbidden' }, { status: 403 });

    const { userName, email, password, role } = await req.json();

    if (!userName || !email || !password)
      return NextResponse.json({ message: 'Missing fields' }, { status: 400 });

    if (role && !allowedRoles.includes(role))
      return NextResponse.json({ message: 'Invalid role value' }, { status: 400 });

    const bcrypt = (await import('bcrypt')).default;
    const hash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        userName,
        email,
        password: hash,
        role: role || 'USER', // الافتراضي USER
      },
    });

    return NextResponse.json({
      user: {
        id: user.id,
        userName: user.userName,
        email: user.email,
        role: user.role,
      },
    });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ message: e.message || 'Server error' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const payload: any = requireAuth(req);
    const body = await req.json();
    const { id, userName, email, role } = body;
    if (!id) return NextResponse.json({ message: 'id required' }, { status: 400 });

    if (payload.role !== 'ADMIN' && payload.id !== id)
      return NextResponse.json({ message: 'Forbidden' }, { status: 403 });

    if (role && !allowedRoles.includes(role))
      return NextResponse.json({ message: 'Invalid role value' }, { status: 400 });

    const updated = await prisma.user.update({
      where: { id },
      data: { userName, email, role },
    });

    return NextResponse.json({
      user: {
        id: updated.id,
        userName: updated.userName,
        email: updated.email,
        role: updated.role,
      },
    });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ message: e.message || 'Server error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const payload: any = requireAuth(req);
    if (payload.role !== 'ADMIN')
      return NextResponse.json({ message: 'Forbidden' }, { status: 403 });

    const url = new URL(req.url);
    const idStr = url.searchParams.get('id');
    if (!idStr) return NextResponse.json({ message: 'id required' }, { status: 400 });
    const id = Number(idStr);

    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ message: 'Deleted' });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ message: e.message || 'Server error' }, { status: 500 });
  }
}
