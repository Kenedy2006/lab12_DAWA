// app/books/page.tsx
'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'

type Author = { id: string; name: string }
type Book = {
  id: string
  title: string
  description?: string | null
  isbn?: string | null
  publishYear?: number | null
  genre?: string | null
  pages?: number | null
  authorId: string
  author?: { id: string; name: string }
  createdAt?: string
  updatedAt?: string
}

type SearchResponse = {
  data: Book[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    hasPrev: boolean
  }
}

const SORT_FIELDS = [
  { value: 'createdAt', label: 'Fecha de creación' },
  { value: 'title', label: 'Título' },
  { value: 'publishedYear', label: 'Año de publicación' }, // mapea a publishYear en backend
] as const

export default function BooksPage() {
  // Datos maestros
  const [authors, setAuthors] = useState<Author[]>([])
  const [genres, setGenres] = useState<string[]>([])

  // Filtros y búsqueda
  const [search, setSearch] = useState('')
  const [genre, setGenre] = useState('')
  const [authorId, setAuthorId] = useState('')
  const [sortBy, setSortBy] = useState<'createdAt' | 'title' | 'publishedYear'>('createdAt')
  const [order, setOrder] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)

  // Resultados
  const [data, setData] = useState<Book[]>([])
  const [pagination, setPagination] = useState<SearchResponse['pagination'] | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Crear/editar
  const [form, setForm] = useState({
    title: '',
    description: '',
    isbn: '',
    publishedYear: '',
    genre: '',
    pages: '',
    authorId: '',
  })
  const [editingId, setEditingId] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Debounce para búsqueda
  const debounceRef = useRef<number | null>(null)

  const resetForm = () => {
    setForm({
      title: '',
      description: '',
      isbn: '',
      publishedYear: '',
      genre: '',
      pages: '',
      authorId: '',
    })
    setEditingId(null)
  }

  const buildQuery = () => {
    const params = new URLSearchParams()
    if (search.trim()) params.set('search', search.trim())
    if (genre) params.set('genre', genre)
    if (authorId) params.set('authorId', authorId) // ← ahora lo enviamos al backend
    params.set('page', String(page))
    params.set('limit', String(Math.min(50, Math.max(1, limit))))
    params.set('sortBy', sortBy)
    params.set('order', order)
    return params.toString()
  }

  // Cargar autores
  const loadAuthors = async () => {
    try {
      const res = await fetch('/api/authors', { cache: 'no-store' })
      if (!res.ok) throw new Error('No se pudo cargar autores')
      const json = await res.json()
      setAuthors(json.map((a: any) => ({ id: a.id, name: a.name })) as Author[])
    } catch (e) {
      console.error(e)
      setAuthors([])
    }
  }

  // Cargar géneros desde el endpoint dedicado
  const loadGenres = async () => {
    try {
      const res = await fetch('/api/books/genres', { cache: 'no-store' })
      if (!res.ok) return setGenres([])
      const list: string[] = await res.json()
      setGenres(list)
    } catch {
      setGenres([])
    }
  }

  // Cargar resultados
  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)
      const qs = buildQuery()
      const res = await fetch(`/api/books/search?${qs}`, { cache: 'no-store' })
      if (!res.ok) throw new Error(`Error ${res.status}`)
      const json: SearchResponse = await res.json()
      setData(json.data)
      setPagination(json.pagination)
    } catch (e: any) {
      console.error(e)
      setError('No se pudo cargar la lista de libros')
      setData([])
      setPagination(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAuthors()
    loadGenres()
  }, [])

  useEffect(() => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current)
    debounceRef.current = window.setTimeout(() => {
      loadData()
    }, 400)
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, genre, authorId, sortBy, order, page, limit])

  // Paginación derivada
  const total = pagination?.total ?? 0
  const totalPages = pagination?.totalPages ?? 1

  // CRUD
  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.title.trim() || !(form.authorId || authorId)) {
      return alert('Título y Autor son requeridos')
    }
    setSubmitting(true)
    try {
      const payload: any = {
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        isbn: form.isbn.trim() || undefined,
        publishedYear: form.publishedYear ? Number(form.publishedYear) : undefined, // backend mapea a publishYear
        genre: form.genre.trim() || undefined,
        pages: form.pages ? Number(form.pages) : undefined,
        authorId: form.authorId || authorId,
      }

      let res: Response
      if (editingId) {
        res = await fetch(`/api/books/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      } else {
        res = await fetch('/api/books', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      }

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err?.error || 'Error en la operación')
      }

      resetForm()
      await Promise.all([loadData(), loadGenres()])
    } catch (e: any) {
      alert(e.message || 'No se pudo guardar el libro')
    } finally {
      setSubmitting(false)
    }
  }

  const onEdit = (b: Book) => {
    setEditingId(b.id)
    setForm({
      title: b.title ?? '',
      description: b.description ?? '',
      isbn: b.isbn ?? '',
      publishedYear: b.publishYear?.toString() ?? '',
      genre: b.genre ?? '',
      pages: b.pages?.toString() ?? '',
      authorId: b.authorId ?? '',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const onDelete = async (id: string) => {
    const ok = confirm('¿Eliminar este libro?')
    if (!ok) return
    try {
      const res = await fetch(`/api/books/${id}`, { method: 'DELETE' })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err?.error || 'Error al eliminar')
      }
      await Promise.all([loadData(), loadGenres()])
    } catch (e: any) {
      alert(e.message || 'No se pudo eliminar')
    }
  }

  const clearFilters = () => {
    setSearch('')
    setGenre('')
    setAuthorId('')
    setSortBy('createdAt')
    setOrder('desc')
    setPage(1)
    setLimit(10)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">🔎 Búsqueda de libros</h1>
        <Link href="/" className="rounded-xl border px-3 py-2 text-sm hover:bg-gray-50">
          ← Volver al dashboard
        </Link>
      </div>

      {/* Formulario Crear/Editar */}
      <section className="mb-8 rounded-2xl border p-4 shadow-sm">
        <h2 className="text-lg font-semibold">{editingId ? '✏️ Editar libro' : '➕ Crear libro'}</h2>
        <form onSubmit={onSubmit} className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium">Título</label>
            <input
              className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring"
              value={form.title}
              onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Autor</label>
            <select
              className="mt-1 w-full rounded-xl border px-3 py-2"
              value={form.authorId || authorId}
              onChange={(e) => setForm((s) => ({ ...s, authorId: e.target.value }))}
              required={!authorId}
            >
              <option value="">Selecciona autor</option>
              {authors.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="block text-sm font-medium">Descripción</label>
            <textarea
              rows={3}
              className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring"
              value={form.description}
              onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))}
            />
          </div>

          <div>
            <label className="block text-sm font-medium">ISBN</label>
            <input
              className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring"
              value={form.isbn}
              onChange={(e) => setForm((s) => ({ ...s, isbn: e.target.value }))}
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Año de publicación</label>
            <input
              type="number"
              className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring"
              value={form.publishedYear}
              onChange={(e) => setForm((s) => ({ ...s, publishedYear: e.target.value }))}
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Género</label>
            <input
              className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring"
              value={form.genre}
              onChange={(e) => setForm((s) => ({ ...s, genre: e.target.value }))}
              list="genres"
            />
            <datalist id="genres">
              {genres.map((g) => (
                <option key={g} value={g} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="block text-sm font-medium">Páginas</label>
            <input
              type="number"
              className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring"
              value={form.pages}
              onChange={(e) => setForm((s) => ({ ...s, pages: e.target.value }))}
            />
          </div>

          <div className="flex items-center gap-3 md:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-black px-4 py-2 text-white hover:opacity-90 disabled:opacity-50"
            >
              {submitting ? 'Guardando...' : editingId ? 'Actualizar' : 'Crear'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border px-4 py-2 hover:bg-gray-50"
              >
                Cancelar edición
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Barra de búsqueda y filtros */}
      <section className="mb-6 rounded-2xl border p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-6">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium">Buscar título</label>
            <input
              placeholder="Ej. amor, aventura..."
              className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring"
              value={search}
              onChange={(e) => {
                setPage(1)
                setSearch(e.target.value)
              }}
            />
          </div>

          <div>
            <label className="block text-sm font-medium">Género</label>
            <select
              className="mt-1 w-full rounded-xl border px-3 py-2"
              value={genre}
              onChange={(e) => {
                setPage(1)
                setGenre(e.target.value)
              }}
            >
              <option value="">Todos</option>
              {genres.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium">Autor</label>
            <select
              className="mt-1 w-full rounded-xl border px-3 py-2"
              value={authorId}
              onChange={(e) => {
                setPage(1)
                setAuthorId(e.target.value)
              }}
            >
              <option value="">Todos</option>
              {authors.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium">Ordenar por</label>
            <select
              className="mt-1 w-full rounded-xl border px-3 py-2"
              value={sortBy}
              onChange={(e) => {
                setPage(1)
                setSortBy(e.target.value as any)
              }}
            >
              {SORT_FIELDS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium">Orden</label>
            <select
              className="mt-1 w-full rounded-xl border px-3 py-2"
              value={order}
              onChange={(e) => {
                setPage(1)
                setOrder(e.target.value as any)
              }}
            >
              <option value="desc">Descendente</option>
              <option value="asc">Ascendente</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="text-sm">Límite:</label>
          <select
            className="rounded-xl border px-2 py-1 text-sm"
            value={limit}
            onChange={(e) => {
              setPage(1)
              setLimit(Number(e.target.value))
            }}
          >
            {[5, 10, 20, 30, 50].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>

          <button
            onClick={clearFilters}
            className="ml-auto rounded-xl border px-3 py-2 text-sm hover:bg-gray-50"
          >
            Limpiar filtros
          </button>
        </div>
      </section>

      {/* Resultados */}
      <section className="rounded-2xl border p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm text-gray-600">
            {loading ? 'Buscando…' : `Resultados: ${total}`}
          </p>

          {/* Paginación */}
          <div className="flex items-center gap-2">
            <button
              className="rounded-xl border px-3 py-2 text-sm hover:bg-gray-50 disabled:opacity-50"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={loading || page <= 1}
            >
              ← Anterior
            </button>
            <span className="text-sm">
              Página {page} de {totalPages}
            </span>
            <button
              className="rounded-xl border px-3 py-2 text-sm hover:bg-gray-50 disabled:opacity-50"
              onClick={() => setPage((p) => p + 1)}
              disabled={loading || page >= totalPages}
            >
              Siguiente →
            </button>
          </div>
        </div>

        {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

        {!loading && !data.length && (
          <p className="text-sm text-gray-600">No se encontraron libros con los criterios.</p>
        )}

        <ul className="divide-y">
          {data.map((b) => (
            <li key={b.id} className="flex flex-col gap-2 py-3 md:flex-row md:items-center">
              <div className="grow">
                <p className="font-medium">{b.title}</p>
                <p className="text-sm text-gray-600">
                  {b.author?.name ? `Autor: ${b.author.name}` : '—'} ·{' '}
                  {b.genre ?? 'Sin género'} ·{' '}
                  {b.publishYear ?? '—'} · {b.pages ? `${b.pages} pág.` : '—'}
                </p>
                {b.description && (
                  <p className="text-sm text-gray-500 line-clamp-2">{b.description}</p>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => onEdit(b)}
                  className="rounded-xl border px-3 py-2 text-sm hover:bg-gray-50"
                >
                  Editar
                </button>
                <button
                  onClick={() => onDelete(b.id)}
                  className="rounded-xl border px-3 py-2 text-sm hover:bg-red-50"
                >
                  Eliminar
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
