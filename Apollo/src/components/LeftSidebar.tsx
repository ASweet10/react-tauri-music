import React, { useState, useMemo } from 'react'
import { LibrarySettingsModal } from './LibrarySettingsModal'
import { usePlayerStore, type MainView } from '../store/usePlayerStore'
import { convertFileSrc } from '@tauri-apps/api/core'
import { IoIosArrowDropdown } from "react-icons/io"

type FilterMode = 'GENRE' | 'ARTIST' | 'ALBUM' | 'PLAYLIST'

interface SidebarItem {
  id: string
  name: string
  subtitle: string
  coverPath?: string
  view: MainView
}

const FILTER_OPTIONS: { mode: FilterMode; label: string }[] = [
  { mode: 'GENRE', label: 'Genres' },
  { mode: 'ARTIST', label: 'Artists' },
  { mode: 'ALBUM', label: 'Albums' },
  { mode: 'PLAYLIST', label: 'Playlists' },
]

export const LeftSidebar: React.FC = () => {
  const [ settingsOpen, setSettingsOpen ] = useState(false)
  const [ filterMode, setFilterMode ] = useState<FilterMode>('GENRE')
  const [ filterOpen, setFilterOpen ] = useState(false)

  const musicLibrary = usePlayerStore((state) => state.musicLibrary)
  const selectedView = usePlayerStore((state) => state.selectedView)
  const setSelectedView = usePlayerStore((state) => state.setSelectedView)

  const activeFilterLabel = FILTER_OPTIONS.find((opt) => opt.mode === filterMode)?.label ?? 'Genres'

  const sidebarItems = useMemo<SidebarItem[]>(() => {
    if (filterMode === 'PLAYLIST') {
      // Hook up to your playlists state once added
      return []
    }

    const map = new Map<string, { name: string; trackCount: number; coverPath?: string }>()

    for (const track of musicLibrary) {
      const rawValue =
        filterMode === 'GENRE'
          ? track.genre
          : filterMode === 'ARTIST'
            ? track.artist
            : track.album

      const fallback =
        filterMode === 'GENRE'
          ? 'Unknown Genre'
          : filterMode === 'ARTIST'
            ? 'Unknown Artist'
            : 'Unknown Album'

      const key = rawValue?.trim() || fallback
      const existing = map.get(key)

      if (existing) {
        existing.trackCount += 1
        if (!existing.coverPath && track.cover_path) {
          existing.coverPath = track.cover_path
        }
      } else {
        map.set(key, {
          name: key,
          trackCount: 1,
          coverPath: track.cover_path,
        })
      }
    }

    return Array.from(map.values())
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((entry) => ({
        id: entry.name,
        name: entry.name,
        subtitle: `${entry.trackCount} tracks`,
        coverPath: entry.coverPath,
        view:
          filterMode === 'GENRE'
            ? { type: 'GENRE', genreName: entry.name }
            : filterMode === 'ARTIST'
              ? { type: 'ARTIST', artistName: entry.name }
              : { type: 'ALBUM', albumName: entry.name },
      }))
  }, [musicLibrary, filterMode])

  const isItemSelected = (view: MainView): boolean => {
    if (selectedView.type !== view.type) return false
    if (view.type === 'GENRE' && selectedView.type === 'GENRE') {
      return view.genreName === selectedView.genreName
    }
    if (view.type === 'ARTIST' && selectedView.type === 'ARTIST') {
      return view.artistName === selectedView.artistName
    }
    if (view.type === 'ALBUM' && selectedView.type === 'ALBUM') {
      return view.albumName === selectedView.albumName
    }
    if (view.type === 'PLAYLIST' && selectedView.type === 'PLAYLIST') {
      return view.playlistId === selectedView.playlistId
    }
    return false
  }

  {/*
  // Genre summaries directly from hydrated queue state
  const genreSummaries = useMemo(() => {
    const map = new Map<string, { name: string; trackCount: number; coverArtUrl?: string }>()

    for (const track of musicLibrary) {
      const genreName = track.genre?.trim() || 'Unknown Genre'
      const existing = map.get(genreName)

      if (existing) {
        existing.trackCount += 1;
        if (!existing.coverArtUrl && track.cover_path) {
          existing.coverArtUrl = track.cover_path
        }
      } else {
        map.set(genreName, {
          name: genreName,
          trackCount: 1,
          coverArtUrl: track.cover_path,
        })
      }
    }

    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [musicLibrary])
  */}

  return (
<aside className="w-64 bg-neutral-900 rounded-lg flex flex-col p-1 overflow-y-auto gap-1">
      {/* Library Header + Custom Filter Dropdown */}
      <div className="relative flex flex-col gap-2 p-1">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setSettingsOpen(true)}
            className="font-bold text-neutral-400 text-lg uppercase tracking-wider hover:text-white transition flex items-center gap-1 cursor-pointer"
          >
            Library
          </button>

          <LibrarySettingsModal
            isOpen={settingsOpen}
            onClose={() => setSettingsOpen(false)}
          />
        </div>

        {/* Trigger showing currently selected filter mode */}
        <button
          type="button"
          onClick={() => setFilterOpen((prev) => !prev)}
          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md bg-neutral-800/80 hover:bg-neutral-800 border border-neutral-700/70 text-xs text-neutral-200 cursor-pointer"
        >
          <span>
            Filter: <strong className="font-bold text-white">{activeFilterLabel}</strong>
          </span>
          <IoIosArrowDropdown
            size={14}
            className={`text-neutral-400 transition-transform ${filterOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {/* Dropdown panel opening directly below the trigger */}
        {filterOpen && (
          <div className="mt-0.5 w-full bg-neutral-950 border border-neutral-700 rounded-md shadow-xl py-1 flex flex-col z-20">
            {FILTER_OPTIONS.map((opt) => {
              const isCurrent = opt.mode === filterMode
              return (
                <button
                  key={opt.mode}
                  type="button"
                  onClick={() => {
                    setFilterMode(opt.mode)
                    setFilterOpen(false)
                  }}
                  className={`w-full text-left px-3 py-1.5 text-xs hover:bg-neutral-800 cursor-pointer ${
                    isCurrent ? 'font-bold text-white bg-neutral-800/50' : 'font-normal text-neutral-300'
                  }`}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* All Songs Shortcut */}
      <button
        onClick={() => setSelectedView({ type: 'ALL_TRACKS' })}
        className={`flex items-center gap-3 p-2 rounded-md cursor-pointer text-white font-bold ${
          selectedView.type === 'ALL_TRACKS'
            ? 'bg-linear-to-b from-indigo-900/40 to-red-950/80'
            : 'hover:bg-neutral-800/40'
        }`}
      >
        <div className="w-12 h-12 bg-neutral-800 rounded shrink-0 flex items-center justify-center overflow-hidden border border-neutral-700">
          <span className="text-xs text-neutral-400 font-bold">ALL</span>
        </div>

        <div className="truncate flex flex-col items-start">
          <div className="text-sm truncate">All Songs</div>
          <div className="text-xs text-neutral-500">{musicLibrary.length} tracks</div>
        </div>
      </button>

      {/* Dynamic List for Genres / Artists / Albums / Playlists */}
      {sidebarItems.map((item) => {
        const selected = isItemSelected(item.view)
        return (
          <button
            key={item.id}
            onClick={() => setSelectedView(item.view)}
            className={`flex items-center gap-3 p-2 rounded-md cursor-pointer text-white font-bold ${
              selected ? 'bg-linear-to-b from-indigo-900/40 to-red-950/80' : 'hover:bg-neutral-800/40'
            }`}
          >
            <div className="w-12 h-12 bg-neutral-800 rounded shrink-0 flex items-center justify-center overflow-hidden border border-neutral-700">
              {item.coverPath ? (
                <img
                  src={convertFileSrc(item.coverPath)}
                  alt={item.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xs text-neutral-500 font-bold">
                  {item.name.substring(0, 2).toUpperCase()}
                </span>
              )}
            </div>

            <div className="truncate flex flex-col items-start">
              <div className="text-sm truncate">{item.name}</div>
              <div className="text-xs text-neutral-500">{item.subtitle}</div>
            </div>
          </button>
        )
      })}
    </aside>

  )
}

export default LeftSidebar