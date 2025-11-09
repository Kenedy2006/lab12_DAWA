'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'

type Author = {
  id: string
  name: string
  email: string
  bio?: string | null
  nationality?: string | null
  birthYear?: number | null
  createdAt?: string
  updatedAt?: string
}

type Stats = {
  authorId: string
  authorName: string
  totalBooks: number
  firstBook: { title: string; year: number } | null
  latestBook: { title: string; year: number } | null
  averagePages: number | null
  genres: string[]
  longestBook: { title: string; pages: number } | null
  shortestBook: { title: string; pages: number } | null
}

type Book = {
  id: string
  title: string
  description?: string | null
  isbn?: string | null
  publishYear?: number | null
  genre?: string | null
  pages?: number | null
  authorId: string
}

export default function AuthorDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = useMemo(() => {
    const raw = params?.id
    return Array.isArray(raw) ? raw[0] : (raw as string)
  }, [params])

  // Estados
  const [author, setAuthor] = useState<Author | null>(null)
  const [stats, setStats] = useState<Stats | null>(null)
  const [books, setBooks] = useState<Book[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Form autor
  const [savingAuthor, setSavingAuthor] = useState(false)
  const [form, setForm] = useState({
    name: '',
    email: '',
    bio: '',
    nationality: '',
    birthYear: '',
  })

  // Form nuevo libro
  const [savingBook, setSavingBook] = useState(false)
  const [bookForm, setBookForm] = useState({
    title: '',
    description: '',
    isbn: '',
    publishedYear: '',
    genre: '',
    pages: '',
  })

  // Cargar datos
  const loadAll = async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const [aRes, sRes, bRes] = await Promise.all([
        fetch(`/api/authors/${id}`, { cache: 'no-store' }),
        fetch(`/api/authors/${id}/stats`, { cache: 'no-store' }),
        fetch(`/api/authors/${id}/books`, { cache: 'no-store' }),
      ])

      if (!aRes.ok) throw new Error('No se pudo cargar el autor')
      const aJson: Author = await aRes.json()
      setAuthor(aJson)
      setForm({
        name: aJson.name ?? '',
        email: aJson.email ?? '',
        bio: aJson.bio ?? '',
        nationality: aJson.nationality ?? '',
        birthYear: aJson.birthYear?.toString() ?? '',
      })

      if (sRes.ok) setStats(await sRes.json())
      else setStats(null)

      if (bRes.ok) {
        const bJson = await bRes.json()
        // el endpoint devuelve { author, totalBooks, books }
        setBooks(bJson?.books ?? [])
      } else setBooks([])
    } catch (e) {
      console.error(e)
      setError('No se pudo cargar la información del autor')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  // Guardar autor
  const saveAuthor = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!author) return
    setSavingAuthor(true)
    try {
      const payload: any = {
        name: form.name.trim(),
        email: form.email.trim(),
        bio: form.bio.trim() || undefined,
        nationality: form.nationality.trim() || undefined,
        birthYear: form.birthYear ? Number(form.birthYear) : undefined,
      }
      const res = await fetch(`/api/authors/${author.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err?.error || 'Error al actualizar autor')
      }
      await loadAll()
    } catch (e: any) {
      alert(e.message || 'No se pudo actualizar el autor')
    } finally {
      setSavingAuthor(false)
    }
  }

  // Eliminar autor
  const deleteAuthor = async () => {
    if (!author) return
    const ok = confirm('¿Eliminar autor y todos sus libros? (si tu modelo lo permite)')
    if (!ok) return
    try {
      const res = await fetch(`/api/authors/${author.id}`, { method: 'DELETE' })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err?.error || 'Error al eliminar autor')
      }
      router.push('/')
    } catch (e: any) {
      alert(e.message || 'No se pudo eliminar el autor')
    }
  }

  // Crear libro para este autor
  const createBook = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!author) return
    if (!bookForm.title.trim()) return alert('El título es requerido')
    setSavingBook(true)
    try {
      const payload: any = {
        title: bookForm.title.trim(),
        description: bookForm.description.trim() || undefined,
        isbn: bookForm.isbn.trim() || undefined,
        publishedYear: bookForm.publishedYear ? Number(bookForm.publishedYear) : undefined, // backend mapea a publishYear
        genre: bookForm.genre.trim() || undefined,
        pages: bookForm.pages ? Number(bookForm.pages) : undefined,
        authorId: author.id,
      }
      const res = await fetch('/api/books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err?.error || 'Error al crear libro')
      }
      // limpiar y recargar
      setBookForm({
        title: '',
        description: '',
        isbn: '',
        publishedYear: '',
        genre: '',
        pages: '',
      })
      await loadAll()
    } catch (e: any) {
      alert(e.message || 'No se pudo crear el libro')
    } finally {
      setSavingBook(false)
    }
  }

  // Eliminar libro
  const deleteBook = async (bookId: string) => {
    const ok = confirm('¿Eliminar este libro?')
    if (!ok) return
    try {
      const res = await fetch(`/api/books/${bookId}`, { method: 'DELETE' })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err?.error || 'Error al eliminar libro')
      }
      await loadAll()
    } catch (e: any) {
      alert(e.message || 'No se pudo eliminar')
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">👤 Detalle de autor</h1>
        <Link href="/" className="rounded-xl border px-3 py-2 text-sm hover:bg-gray-50">
          ← Volver al dashboard
        </Link>
      </div>

      {loading && <p className="text-sm text-gray-600">Cargando…</p>}
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      {author && (
        <>
          {/* Form editar autor */}
          <section className="mb-8 rounded-2xl border p-4 shadow-sm">
            <h2 className="text-lg font-semibold">✏️ Editar autor</h2>
            <form onSubmit={saveAuthor} className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="block text-sm font-medium">Nombre</label>
                <input
                  className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring"
                  value={form.name}
                  onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium">Email</label>
                <input
                  type="email"
                  className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring"
                  value={form.email}
                  onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium">Nacionalidad</label>
                <input
                  className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring"
                  value={form.nationality}
                  onChange={(e) => setForm((s) => ({ ...s, nationality: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium">Año de nacimiento</label>
                <input
                  type="number"
                  className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring"
                  value={form.birthYear}
                  onChange={(e) => setForm((s) => ({ ...s, birthYear: e.target.value }))}
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium">Bio</label>
                <textarea
                  className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring"
                  rows={3}
                  value={form.bio}
                  onChange={(e) => setForm((s) => ({ ...s, bio: e.target.value }))}
                />
              </div>

              <div className="flex items-center gap-3 md:col-span-2">
                <button
                  type="submit"
                  disabled={savingAuthor}
                  className="rounded-xl bg-black px-4 py-2 text-white hover:opacity-90 disabled:opacity-50"
                >
                  {savingAuthor ? 'Guardando…' : 'Guardar'}
                </button>
                <button
                  type="button"
                  onClick={deleteAuthor}
                  className="rounded-xl border px-4 py-2 text-red-600 hover:bg-red-50"
                >
                  Eliminar autor
                </button>
              </div>
            </form>
          </section>

          {/* Stats */}
          <section className="mb-8 rounded-2xl border p-4 shadow-sm">
            <h2 className="text-lg font-semibold">📊 Estadísticas</h2>
            {!stats ? (
              <p className="text-sm text-gray-600">Sin estadísticas disponibles.</p>
            ) : (
              <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-xl border p-3">
                  <p className="text-sm text-gray-500">Libros totales</p>
                  <p className="text-2xl font-semibold">{stats.totalBooks}</p>
                </div>
                <div className="rounded-xl border p-3">
                  <p className="text-sm text-gray-500">Primer libro</p>
                  <p className="text-sm">{stats.firstBook ? `${stats.firstBook.title} (${stats.firstBook.year})` : '—'}</p>
                </div>
                <div className="rounded-xl border p-3">
                  <p className="text-sm text-gray-500">Último libro</p>
                  <p className="text-sm">{stats.latestBook ? `${stats.latestBook.title} (${stats.latestBook.year})` : '—'}</p>
                </div>
                <div className="rounded-xl border p-3">
                  <p className="text-sm text-gray-500">Promedio de páginas</p>
                  <p className="text-2xl font-semibold">{stats.averagePages ?? '—'}</p>
                </div>
                <div className="rounded-xl border p-3 md:col-span-2">
                  <p className="text-sm text-gray-500">Géneros</p>
                  <p className="text-sm">{stats.genres?.length ? stats.genres.join(', ') : '—'}</p>
                </div>
                <div className="rounded-xl border p-3">
                  <p className="text-sm text-gray-500">Más páginas</p>
                  <p className="text-sm">
                    {stats.longestBook ? `${stats.longestBook.title} (${stats.longestBook.pages} pág.)` : '—'}
                  </p>
                </div>
                <div className="rounded-xl border p-3">
                  <p className="text-sm text-gray-500">Menos páginas</p>
                  <p className="text-sm">
                    {stats.shortestBook ? `${stats.shortestBook.title} (${stats.shortestBook.pages} pág.)` : '—'}
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* Crear libro */}
          <section className="mb-8 rounded-2xl border p-4 shadow-sm">
            <h2 className="text-lg font-semibold">➕ Agregar libro a {author.name}</h2>
            <form onSubmit={createBook} className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium">Título</label>
                <input
                  className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring"
                  value={bookForm.title}
                  onChange={(e) => setBookForm((s) => ({ ...s, title: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium">Año de publicación</label>
                <input
                  type="number"
                  className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring"
                  value={bookForm.publishedYear}
                  onChange={(e) => setBookForm((s) => ({ ...s, publishedYear: e.target.value }))}
                />
              </div>
              <div className="md:col-span-3">
                <label className="block text-sm font-medium">Descripción</label>
                <textarea
                  rows={3}
                  className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring"
                  value={bookForm.description}
                  onChange={(e) => setBookForm((s) => ({ ...s, description: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium">ISBN</label>
                <input
                  className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring"
                  value={bookForm.isbn}
                  onChange={(e) => setBookForm((s) => ({ ...s, isbn: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium">Género</label>
                <input
                  className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring"
                  value={bookForm.genre}
                  onChange={(e) => setBookForm((s) => ({ ...s, genre: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium">Páginas</label>
                <input
                  type="number"
                  className="mt-1 w-full rounded-xl border px-3 py-2 outline-none focus:ring"
                  value={bookForm.pages}
                  onChange={(e) => setBookForm((s) => ({ ...s, pages: e.target.value }))}
                />
              </div>
              <div className="md:col-span-3">
                <button
                  type="submit"
                  disabled={savingBook}
                  className="rounded-xl bg-black px-4 py-2 text-white hover:opacity-90 disabled:opacity-50"
                >
                  {savingBook ? 'Guardando…' : 'Crear libro'}
                </button>
              </div>
            </form>
          </section>

          {/* Lista de libros */}
          <section className="rounded-2xl border p-4 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">📚 Libros de {author.name}</h2>
              <Link href="/books" className="rounded-xl border px-3 py-2 text-sm hover:bg-gray-50">
                Ir a búsqueda de libros →
              </Link>
            </div>

            {!books.length ? (
              <p className="text-sm text-gray-600">Este autor aún no tiene libros.</p>
            ) : (
              <ul className="divide-y">
                {books.map((b) => (
                  <li key={b.id} className="flex flex-col gap-2 py-3 md:flex-row md:items-center">
                    <div className="grow">
                      <p className="font-medium">{b.title}</p>
                      <p className="text-sm text-gray-600">
                        {b.genre ?? 'Sin género'} · {b.publishYear ?? '—'} ·{' '}
                        {b.pages ? `${b.pages} pág.` : '—'}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Link
                        href="/books"
                        className="rounded-xl border px-3 py-2 text-sm hover:bg-gray-50"
                      >
                        Editar
                      </Link>
                      <button
                        onClick={() => deleteBook(b.id)}
                        className="rounded-xl border px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                      >
                        Eliminar
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  )
}
