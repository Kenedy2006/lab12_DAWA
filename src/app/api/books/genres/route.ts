import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function GET() {
  try {
    const rows = await prisma.book.findMany({
      where: { genre: { not: null } },
      select: { genre: true },
      distinct: ['genre'],
      orderBy: { genre: 'asc' },
    })
    return NextResponse.json(rows.map(r => r.genre))
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Error al obtener géneros' }, { status: 500 })
  }
}
