import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

type Ctx = { params: Promise<{ id: string }> | { id: string } }

// Helper para enteros opcionales
const toInt = (v: unknown) =>
  v === undefined || v === null || v === '' ? undefined : Number(v)

// GET - Obtener un libro específico por ID
export async function GET(_req: Request, ctx: Ctx) {
  try {
    const { id } = await Promise.resolve(ctx.params)

    if (!id) {
      return NextResponse.json({ error: 'ID de libro requerido' }, { status: 400 })
    }

    const book = await prisma.book.findUnique({
      where: { id },
      include: { author: true },
    })

    if (!book) {
      return NextResponse.json({ error: 'Libro no encontrado' }, { status: 404 })
    }

    return NextResponse.json(book)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Error al obtener libro' }, { status: 500 })
  }
}

// PUT - Actualizar un libro
export async function PUT(req: Request, ctx: Ctx) {
  try {
    const { id } = await Promise.resolve(ctx.params)
    const body = await req.json()
    const { title, description, isbn, publishedYear, genre, pages, authorId } = body

    // Validaciones suaves (solo si llegan)
    if (title !== undefined && title.length < 3) {
      return NextResponse.json(
        { error: 'El título debe tener al menos 3 caracteres.' },
        { status: 400 }
      )
    }
    if (pages !== undefined && Number(pages) < 1) {
      return NextResponse.json(
        { error: 'El número de páginas debe ser mayor a 0.' },
        { status: 400 }
      )
    }

    // Si cambia el autor, verificar que exista
    if (authorId) {
      const exists = await prisma.author.findUnique({ where: { id: authorId } })
      if (!exists) {
        return NextResponse.json(
          { error: 'El autor especificado no existe' },
          { status: 404 }
        )
      }
    }

    const book = await prisma.book.update({
      where: { id },
      data: {
        title,
        description,
        isbn,
        publishYear: toInt(publishedYear), // campo correcto en Prisma (sin “ed”)
        genre,
        pages: toInt(pages),
        authorId,
      },
      include: { author: true },
    })

    return NextResponse.json(book)
  } catch (error: any) {
    if (error?.code === 'P2025') {
      return NextResponse.json({ error: 'Libro no encontrado' }, { status: 404 })
    }
    if (error?.code === 'P2002') {
      return NextResponse.json({ error: 'El ISBN ya existe' }, { status: 409 })
    }
    console.error(error)
    return NextResponse.json({ error: 'Error al actualizar libro' }, { status: 500 })
  }
}

// DELETE - Eliminar un libro
export async function DELETE(_req: Request, ctx: Ctx) {
  try {
    const { id } = await Promise.resolve(ctx.params)
    await prisma.book.delete({ where: { id } })
    return NextResponse.json({ message: 'Libro eliminado correctamente' })
  } catch (error: any) {
    if (error?.code === 'P2025') {
      return NextResponse.json({ error: 'Libro no encontrado' }, { status: 404 })
    }
    console.error(error)
    return NextResponse.json({ error: 'Error al eliminar libro' }, { status: 500 })
  }
}
