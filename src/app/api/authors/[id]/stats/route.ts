import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

type Ctx = { params: Promise<{ id: string }> | { id: string } }

// GET /api/authors/[id]/stats
export async function GET(_req: Request, ctx: Ctx) {
  try {
    const { id } = await Promise.resolve(ctx.params)

    // 1) Verificar autor
    const author = await prisma.author.findUnique({
      where: { id },
      select: { id: true, name: true },
    })
    if (!author) {
      return NextResponse.json({ error: 'Autor no encontrado' }, { status: 404 })
    }

    // 2) Consultas en paralelo
    const [
      totalBooks,
      firstByYear,
      latestByYear,
      avgPagesAgg,
      genresRows,
      longest,
      shortest,
    ] = await Promise.all([
      prisma.book.count({ where: { authorId: id } }),

      // Primer libro por año (publishYear asc, ignorando nulos)
      prisma.book.findFirst({
        where: { authorId: id, publishYear: { not: null } },
        orderBy: { publishYear: 'asc' },
        select: { title: true, publishYear: true },
      }),

      // Último libro por año (publishYear desc, ignorando nulos)
      prisma.book.findFirst({
        where: { authorId: id, publishYear: { not: null } },
        orderBy: { publishYear: 'desc' },
        select: { title: true, publishYear: true },
      }),

      // Promedio de páginas (ignorando nulos)
      prisma.book.aggregate({
        where: { authorId: id, pages: { not: null } },
        _avg: { pages: true },
      }),

      // Géneros únicos
      prisma.book.findMany({
        where: { authorId: id, genre: { not: null } },
        select: { genre: true },
        distinct: ['genre'],
      }),

      // Libro con más páginas
      prisma.book.findFirst({
        where: { authorId: id, pages: { not: null } },
        orderBy: { pages: 'desc' },
        select: { title: true, pages: true },
      }),

      // Libro con menos páginas
      prisma.book.findFirst({
        where: { authorId: id, pages: { not: null } },
        orderBy: { pages: 'asc' },
        select: { title: true, pages: true },
      }),
    ])

    const averagePages =
      avgPagesAgg._avg.pages !== null && avgPagesAgg._avg.pages !== undefined
        ? Math.round(avgPagesAgg._avg.pages)
        : null

    const genres = genresRows.map(g => g.genre!).filter(Boolean)

    return NextResponse.json({
      authorId: author.id,
      authorName: author.name,
      totalBooks,
      firstBook: firstByYear
        ? { title: firstByYear.title, year: firstByYear.publishYear }
        : null,
      latestBook: latestByYear
        ? { title: latestByYear.title, year: latestByYear.publishYear }
        : null,
      averagePages,
      genres,
      longestBook: longest ? { title: longest.title, pages: longest.pages } : null,
      shortestBook: shortest ? { title: shortest.title, pages: shortest.pages } : null,
    })
  } catch (error) {
    console.error(error)
    return NextResponse.json(
      { error: 'Error al obtener estadísticas del autor' },
      { status: 500 }
    )
  }
}
