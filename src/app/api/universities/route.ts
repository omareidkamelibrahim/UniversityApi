import { NextResponse } from 'next/server';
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

    const where = search ? { name: { contains: search, mode: 'insensitive' } } : {};
    const total = await prisma.university.count({ where });
    const data = await prisma.university.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: { [sortBy]: sortOrder } });
    return NextResponse.json({ data, page, pageSize, total });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ message: e.message || 'Server error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const payload: any = requireAuth(new Request(req));
    if (payload.role !== 'ADMIN') return NextResponse.json({ message: 'Forbidden' }, { status: 403 });

    const { name, address } = await req.json();
    if (!name) return NextResponse.json({ message: 'name required' }, { status: 400 });

    const u = await prisma.university.create({ data: { name, address } });
    return NextResponse.json({ data: u });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ message: e.message || 'Server error' }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const payload: any = requireAuth(new Request(req));
    if (payload.role !== 'ADMIN') return NextResponse.json({ message: 'Forbidden' }, { status: 403 });

    const { id, name, address } = await req.json();
    if (!id || !name) return NextResponse.json({ message: 'id and name required' }, { status: 400 });

    const updated = await prisma.university.update({ where: { id }, data: { name, address } });
    return NextResponse.json({ data: updated });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ message: e.message || 'Server error' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const payload: any = requireAuth(new Request(req));
    if (payload.role !== 'ADMIN') return NextResponse.json({ message: 'Forbidden' }, { status: 403 });

    const url = new URL(req.url);
    const id = Number(url.searchParams.get('id'));
    if (!id) return NextResponse.json({ message: 'id required' }, { status: 400 });

    await prisma.university.delete({ where: { id } });
    return NextResponse.json({ message: 'Deleted' });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ message: e.message || 'Server error' }, { status: 500 });
  }
}
