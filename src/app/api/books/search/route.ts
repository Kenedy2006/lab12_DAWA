import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function GET(req: Request) {
  try {
    const url = new URL(req.url)

    const search = (url.searchParams.get('search') || '').trim()
    const genre = (url.searchParams.get('genre') || '').trim()
    const authorName = (url.searchParams.get('authorName') || '').trim()
    const authorId = (url.searchParams.get('authorId') || '').trim() // ← NUEVO

    const page = Math.max(1, Number(url.searchParams.get('page') || 1))
    let limit = Number(url.searchParams.get('limit') || 10)
    if (!Number.isFinite(limit) || limit <= 0) limit = 10
    if (limit > 50) limit = 50

    const sortByParam = (url.searchParams.get('sortBy') || 'createdAt').trim()
    const sortByMap: Record<string, 'title' | 'publishYear' | 'createdAt'> = {
      title: 'title',
      publishedYear: 'publishYear', // en DB es publishYear
      createdAt: 'createdAt',
    }
    const sortBy = sortByMap[sortByParam] ?? 'createdAt'

    const orderParam = (url.searchParams.get('order') || 'desc').toLowerCase()
    const order: 'asc' | 'desc' = orderParam === 'asc' ? 'asc' : 'desc'

    const andFilters: any[] = []
    if (search) andFilters.push({ title: { contains: search, mode: 'insensitive' } })
    if (genre) andFilters.push({ genre })

    // Si llega authorId, úsalo (tiene prioridad sobre authorName)
    if (authorId) {
      andFilters.push({ authorId })
    } else if (authorName) {
      andFilters.push({ author: { name: { contains: authorName, mode: 'insensitive' } } })
    }

    const where = andFilters.length ? { AND: andFilters } : {}
    const skip = (page - 1) * limit

    const [data, total] = await Promise.all([
      prisma.book.findMany({
        where,
        include: { author: { select: { id: true, name: true } } },
        orderBy: { [sortBy]: order } as any,
        skip,
        take: limit,
      }),
      prisma.book.count({ where }),
    ])

    const totalPages = Math.max(1, Math.ceil(total / limit) || 1)

    return NextResponse.json({
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Error al buscar libros' }, { status: 500 })
  }
}
