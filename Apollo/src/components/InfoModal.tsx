import React, { useEffect, useState } from 'react'
import { convertFileSrc } from '@tauri-apps/api/core'
import { type Track } from '../store/usePlayerStore'
import { useLibraryStore } from '../store/useLibraryStore'
import cat from '../cat.webp'

interface InfoModalProps {
  track: Track | null
  onClose: () => void
}

type InfoTab = 'TAGS' | 'DETAILS'

export const InfoModal: React.FC<InfoModalProps> = ({ track, onClose }) => {
  const [activeTab, setActiveTab] = useState<InfoTab>('TAGS')
  const [title, setTitle] = useState('')
  const [artist, setArtist] = useState('')
  const [album, setAlbum] = useState('')
  const [genre, setGenre] = useState('')

  const playCount = useLibraryStore((s) => (track ? s.playCounts[track.id] ?? 0 : 0))

  useEffect(() => {
    if (!track) return
    setTitle(track.title || '')
    setArtist(track.artist || '')
    setAlbum(track.album || '')
    setGenre(track.genre || '')
    setActiveTab('TAGS')
  }, [track])

  if (!track) return null

  const handleSaveMock = (e: React.FormEvent) => {
    e.preventDefault()
    console.log('Mock save tags:', { id: track.id, title, artist, album, genre })
    onClose()
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-neutral-900 border border-neutral-700 rounded-lg shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="p-4 border-b border-neutral-800 flex items-center gap-4">
          <img
            src={track.cover_path ? convertFileSrc(track.cover_path) : cat}
            alt={track.title}
            className="w-14 h-14 rounded object-cover border border-neutral-700"
          />
          <div className="min-w-0">
            <h2 className="text-base font-bold text-white truncate">{track.title}</h2>
            <p className="text-xs text-neutral-400 truncate">{track.artist} • {track.album}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-neutral-800 px-4 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('TAGS')}
            className={`py-2.5 px-3 border-b-2 cursor-pointer ${
              activeTab === 'TAGS'
                ? 'border-indigo-500 text-white'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            Tags
          </button>
          <button
            onClick={() => setActiveTab('DETAILS')}
            className={`py-2.5 px-3 border-b-2 cursor-pointer ${
              activeTab === 'DETAILS'
                ? 'border-indigo-500 text-white'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            Details
          </button>
        </div>

        {/* Body */}
        {activeTab === 'TAGS' ? (
          <form onSubmit={handleSaveMock} className="p-4 flex flex-col gap-3 text-sm">
            <label className="flex flex-col gap-1">
              <span className="text-xs text-neutral-400">Title</span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="bg-neutral-800 border border-neutral-700 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-indigo-500"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs text-neutral-400">Artist</span>
              <input
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                className="bg-neutral-800 border border-neutral-700 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-indigo-500"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs text-neutral-400">Album</span>
                <input
                  value={album}
                  onChange={(e) => setAlbum(e.target.value)}
                  className="bg-neutral-800 border border-neutral-700 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-indigo-500"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs text-neutral-400">Genre</span>
                <input
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  className="bg-neutral-800 border border-neutral-700 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-indigo-500"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 text-xs text-neutral-400 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer"
              >
                Save Tags
              </button>
            </div>
          </form>
        ) : (
          <div className="p-4 flex flex-col gap-2 text-xs text-neutral-300">
            <div><span className="text-neutral-500">Play count:</span> {playCount}</div>
            <div><span className="text-neutral-500">File size:</span> {(track.file_size / (1024 * 1024)).toFixed(2)} MB</div>
            <div className="break-all"><span className="text-neutral-500">Path:</span> {track.file_path}</div>
            <div className="flex justify-end pt-3">
              <button
                onClick={onClose}
                className="px-3 py-1.5 text-xs text-neutral-400 hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}