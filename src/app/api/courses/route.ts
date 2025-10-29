import { NextResponse, NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';

function parseListParams(url: URL) {
  const page = Number(url.searchParams.get('page') || '1');
  const pageSize = Number(url.searchParams.get('pageSize') || '10');
  const sortBy = url.searchParams.get('sortBy') || 'createdAt';
  const sortOrder = (url.searchParams.get('sortOrder') || 'desc') as 'asc' | 'desc';
  const search = url.searchParams.get('search') || '';
  return { page, pageSize, sortBy, sortOrder, search };
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const { page, pageSize, sortBy, sortOrder, search } = parseListParams(url);

    const where = search
      ? {
          OR: [
            { title: { contains: search, mode: 'insensitive' } },
            { code: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {};

    const total = await prisma.course.count({ where });
    const data = await prisma.course.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: { [sortBy]: sortOrder },
      include: {
        university: true,
        instructor: { select: { id: true, userName: true, email: true } },
      },
    });
    return NextResponse.json({ data, page, pageSize, total });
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

    const { title, code, description, universityId, instructorId } = await req.json();
    if (!title || !code || !universityId)
      return NextResponse.json({ message: 'Missing fields' }, { status: 400 });

    const course = await prisma.course.create({
      data: { title, code, description, universityId, instructorId },
    });
    return NextResponse.json({ data: course });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ message: e.message || 'Server error' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const payload: any = requireAuth(req);
    if (payload.role !== 'ADMIN')
      return NextResponse.json({ message: 'Forbidden' }, { status: 403 });

    const { id, title, code, description, universityId, instructorId } = await req.json();
    if (!id || !title || !code || !universityId)
      return NextResponse.json({ message: 'Missing fields' }, { status: 400 });

    const updated = await prisma.course.update({
      where: { id },
      data: { title, code, description, universityId, instructorId },
    });
    return NextResponse.json({ data: updated });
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
    const id = Number(url.searchParams.get('id'));
    if (!id) return NextResponse.json({ message: 'id required' }, { status: 400 });

    await prisma.course.delete({ where: { id } });
    return NextResponse.json({ message: 'Deleted' });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ message: e.message || 'Server error' }, { status: 500 });
  }
}
