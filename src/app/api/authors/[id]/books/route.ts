import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

// GET - Obtiene todos los libros de un autor específico
export async function GET(
  _request: Request,
  ctx: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const { id } = await Promise.resolve(ctx.params)

    // Verificar que el autor existe
    const author = await prisma.author.findUnique({
      where: { id },
      select: { id: true, name: true },
    })

    if (!author) {
      return NextResponse.json(
        { error: 'Autor no encontrado' },
        { status: 404 }
      )
    }

    // Obtener libros del autor (campo correcto: publishYear)
    const books = await prisma.book.findMany({
      where: { authorId: id },
      orderBy: { publishYear: 'desc' },   
    })

    return NextResponse.json({
      author,
      totalBooks: books.length,
      books,
    })
  } catch (error) {
    console.error(error)
    return NextResponse.json(
      { error: 'Error al obtener libros del autor' },
      { status: 500 }
    )
  }
}
