'use client'

import { useEffect, useMemo, useState } from 'react'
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
  _count?: { books: number }
}

type SearchResponse = {
  data: any[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    hasPrev: boolean
  }
}

export default function DashboardPage() {
  // Autores
  const [authors, setAuthors] = useState<Author[]>([])
  const [loadingAuthors, setLoadingAuthors] = useState(false)
  const [errorAuthors, setErrorAuthors] = useState<string | null>(null)

  // Stats
  const [totalBooks, setTotalBooks] = useState<number>(0)
  const [loadingStats, setLoadingStats] = useState(false)

  // Crear/editar autor
  const [form, setForm] = useState({
    name: '',
    email: '',
    bio: '',
    nationality: '',
    birthYear: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null) // si no es null, estás editando

  // Cargar autores
  const loadAuthors = async () => {
    try {
      setLoadingAuthors(true)
      setErrorAuthors(null)
      const res = await fetch('/api/authors', { cache: 'no-store' })
      if (!res.ok) {
        throw new Error(`Error ${res.status}`)
      }
      const data = await res.json()
      setAuthors(data)
    } catch (err: any) {
      setErrorAuthors('No se pudieron cargar los autores.')
      console.error(err)
    } finally {
      setLoadingAuthors(false)
    }
  }

  // Cargar stats generales (usamos /api/books/search para obtener el total)
  const loadStats = async () => {
    try {
      setLoadingStats(true)
      const res = await fetch('/api/books/search?limit=1', { cache: 'no-store' })
      if (res.ok) {
        const json: SearchResponse = await res.json()
        setTotalBooks(json.pagination.total)
      } else {
        setTotalBooks(0)
      }
    } catch (err) {
      console.error(err)
      setTotalBooks(0)
    } finally {
      setLoadingStats(false)
    }
  }

  useEffect(() => {
    loadAuthors()
    loadStats()
  }, [])

  const totalAuthors = authors.length
  const totalBooksByCount = useMemo(
    () => authors.reduce((acc, a) => acc + (a._count?.books ?? 0), 0),
    [authors]
  )

  const resetForm = () => {
    setForm({ name: '', email: '', bio: '', nationality: '', birthYear: '' })
    setEditingId(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const payload: any = {
        name: form.name.trim(),
        email: form.email.trim(),
        bio: form.bio.trim() || undefined,
        nationality: form.nationality.trim() || undefined,
        birthYear: form.birthYear ? Number(form.birthYear) : undefined,
      }

      let res: Response
      if (editingId) {
        // actualizar
        res = await fetch(`/api/authors/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      } else {
        // crear
        res = await fetch('/api/authors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      }

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err?.error || 'Error en la operación')
      }

      await Promise.all([loadAuthors(), loadStats()])
      resetForm()
    } catch (err: any) {
      alert(err.message || 'Error al guardar el autor')
    } finally {
      setSubmitting(false)
    }
  }

  const onEdit = (a: Author) => {
    setEditingId(a.id)
    setForm({
      name: a.name ?? '',
      email: a.email ?? '',
      bio: a.bio ?? '',
      nationality: a.nationality ?? '',
      birthYear: a.birthYear?.toString() ?? '',
    })
  }

  const onDelete = async (id: string) => {
    const ok = confirm('¿Eliminar este autor? Esta acción no se puede deshacer.')
    if (!ok) return
    try {
      const res = await fetch(`/api/authors/${id}`, { method: 'DELETE' })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err?.error || 'Error al eliminar')
      }
      await Promise.all([loadAuthors(), loadStats()])
    } catch (err: any) {
      alert(err.message || 'Error al eliminar')
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-8">
        <h1 className="text-2xl font-bold">📚 Dashboard — Biblioteca</h1>
        <p className="text-sm text-gray-600">
          Crea autores, gestiona la lista y revisa estadísticas generales del sistema.
        </p>
      </header>

      {/* Stats */}
      <section className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border p-4 shadow-sm">
          <p className="text-sm text-gray-500">Autores totales</p>
          <p className="mt-1 text-3xl font-semibold">{loadingAuthors ? '...' : totalAuthors}</p>
        </div>
        <div className="rounded-2xl border p-4 shadow-sm">
          <p className="text-sm text-gray-500">Libros totales (rápido)</p>
          <p className="mt-1 text-3xl font-semibold">{loadingStats ? '...' : totalBooks}</p>
        </div>
        <div className="rounded-2xl border p-4 shadow-sm">
          <p className="text-sm text-gray-500">Libros (suma por autor)</p>
          <p className="mt-1 text-3xl font-semibold">
            {loadingAuthors ? '...' : totalBooksByCount}
          </p>
        </div>
      </section>

      {/* Formulario crear/editar autor */}
      <section className="mb-10 rounded-2xl border p-4 shadow-sm">
        <h2 className="text-lg font-semibold">
          {editingId ? '✏️ Editar autor' : '➕ Crear autor'}
        </h2>
        <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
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
            <Link
              href="/books"
              className="ml-auto rounded-xl border px-4 py-2 hover:bg-gray-50"
            >
              Ir a búsqueda de libros →
            </Link>
          </div>
        </form>
      </section>

      {/* Lista de autores */}
      <section className="rounded-2xl border p-4 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Autores</h2>
          <button
            onClick={loadAuthors}
            className="rounded-xl border px-3 py-2 text-sm hover:bg-gray-50"
          >
            Recargar
          </button>
        </div>

        {loadingAuthors && <p className="text-sm text-gray-600">Cargando autores...</p>}
        {errorAuthors && <p className="text-sm text-red-600">{errorAuthors}</p>}

        {!loadingAuthors && !authors.length && (
          <p className="text-sm text-gray-600">No hay autores registrados.</p>
        )}

        <ul className="divide-y">
          {authors.map((a) => (
            <li key={a.id} className="flex flex-col gap-2 py-3 md:flex-row md:items-center">
              <div className="grow">
                <p className="font-medium">{a.name}</p>
                <p className="text-sm text-gray-600">{a.email}</p>
                <p className="text-xs text-gray-500">
                  Libros: {a._count?.books ?? '—'}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => onEdit(a)}
                  className="rounded-xl border px-3 py-2 text-sm hover:bg-gray-50"
                >
                  Editar
                </button>
                <button
                  onClick={() => onDelete(a.id)}
                  className="rounded-xl border px-3 py-2 text-sm hover:bg-red-50"
                >
                  Eliminar
                </button>
                <Link
                  href={`/authors/${a.id}`}
                  className="rounded-xl bg-black px-3 py-2 text-sm text-white hover:opacity-90"
                >
                  Ver detalle →
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
