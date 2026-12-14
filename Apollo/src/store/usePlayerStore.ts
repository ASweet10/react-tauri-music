import { create } from "zustand"

export type MainView =
    | { type: 'ALL_TRACKS' }
    | { type: 'GENRE'; genreName: string }
    | { type: 'ALBUM'; albumName: string }
    | { type: 'ARTIST'; artistName: string }
    | { type: 'PLAYLIST'; playlistId: string }
    | { type: 'CUSTOM_TAG'; tagKey: string; tagValue: string }


/* Sorting Type - Left Sidebar */
export interface GenreSummary {
    name: string
    albumCount: number
    trackCount: number
    cover_path?: string
}
export interface AlbumSummary {
    name: string
    genre: string
    cover_path?: string
}
export interface ArtistSummary {
    name: string
    albumCount: number
    cover_path?: string
}

export interface Track {
    id: string
    title: string
    artist: string
    album: string
    genre: string
    duration: number // seconds
    file_size: number // bytes
    file_path: string
    cover_path?: string
}

export type RepeatMode = 'off' | 'all' | 'one'

interface PlayerState {
    // Data State
    musicLibrary: Track[] // All tracks scanned from SQLite
    activeContextTracks: Track[] // Selected context; Tracks in center pane
    playbackQueue: Track[] // Temporary playlist / queue
    queueIndex: number
    currentTrack: Track | null
    selectedView: MainView
    seekTarget: { time: number; seq: number } | null,

    // Playback State
    isPlaying: boolean
    isShuffle: boolean
    volume: number
    isMuted: boolean
    currentTime: number
    repeatMode: RepeatMode

    // Actions
    setMusicLibrary: (tracks: Track[]) => void
    setActiveContextTracks: (tracks: Track[]) => void
    playTrackFromContext: (track: Track, contextTracks: Track[]) => void
    removeTrackFromState: (trackId: string) => void
    setPlaybackQueue: (tracks: Track[], initialIndex?: number) => void
    addToPlaybackQueue: (track: Track) => void // "Queue Last"
    setSelectedView: (view: MainView) => void
    setCurrentTrack: (track: Track) => void
    requestSeek: (time: number) => void

    togglePlay: () => void
    setVolume: (volume: number) => void
    toggleMute: () => void
    setCurrentTime: (time: number) => void
    nextTrack: () => void
    previousTrack: () => void
    toggleShuffle: () => void
    cycleRepeatMode: () => void
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
    // Initial state
    musicLibrary: [],
    activeContextTracks: [],
    playbackQueue: [],
    queueIndex: -1,
    currentTrack: null,
    selectedView: { type: 'ALL_TRACKS'},
    seekTarget: null,

    isPlaying: false,
    isShuffle: false,
    volume: 0.8,
    isMuted: false,
    currentTime: 0,
    repeatMode: 'off',


    // Actions
    setMusicLibrary: (tracks: Track[]) => set({ musicLibrary: tracks }),
    setActiveContextTracks: (tracks: Track[]) => set({ activeContextTracks: tracks }),
    playTrackFromContext: (track, contextTracks) =>
        set({
            activeContextTracks: contextTracks,
            currentTrack: track,
            currentTime: 0,
            isPlaying: true,
        }),
    removeTrackFromState: (trackId: string) =>
        set((state) => ({
            musicLibrary: state.musicLibrary.filter((t) => t.id !== trackId),
            activeContextTracks: state.activeContextTracks.filter((t) => t.id !== trackId),
            playbackQueue: state.playbackQueue.filter((t) => t.id !== trackId),
            // Current track null & isPlaying false: Avoid resource lock when remove_file runs
            currentTrack: state.currentTrack?.id === trackId ? null : state.currentTrack,
            isPlaying: state.currentTrack?.id === trackId ? false : state.isPlaying,
        })),
    setPlaybackQueue: (tracks: Track[]) => set({ playbackQueue: tracks }),
    addToPlaybackQueue: (track: Track) => set((state) => ({ playbackQueue: [...state.playbackQueue, track], })),
    setCurrentTrack: (track: Track) => set({ currentTrack: track, currentTime: 0 }),
    requestSeek: (time: number) =>
        set((state) => ({
            currentTime: time,
            seekTarget: { time, seq: (state.seekTarget?.seq ?? 0) + 1 },
        })),
    togglePlay: () => set((state) => ({ isPlaying: !state.isPlaying })),
    setVolume: (volume: number) => set({ volume, isMuted: volume === 0 }),
    toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),
    setCurrentTime: (time: number) => set({ currentTime: time }),
    nextTrack: () => {
        const { activeContextTracks, playbackQueue, currentTrack, isShuffle, repeatMode, seekTarget } = get()

        // Repeat One restarts current song
        if (repeatMode == 'one' && currentTrack) {
            set({ 
                currentTime: 0,
                isPlaying: true,
                seekTarget: { time: 0, seq: (seekTarget?.seq ?? 0) + 1 },
            })
            return
        }
        
        // Manual playbackQueue takes priority
        if (playbackQueue.length > 0) {
            const [ nextQueued, ...remainingQueue ] = playbackQueue
            set({
                playbackQueue: remainingQueue,
                currentTrack: nextQueued,
                currentTime: 0,
                isPlaying: true,
            })
            return
        }
        
        // Otherwise, advance through activeContextTracks
        if (activeContextTracks.length === 0) {
            set({ isPlaying: false })
            return
        }

        const currentIndex = currentTrack ? activeContextTracks.findIndex((t) => t.id === currentTrack.id) : -1

        if (isShuffle) {
            // Shuffle 1
            if (activeContextTracks.length === 1) {
                set({ currentTime: 0, isPlaying: true})
                return
            }
            // Shuffle
            let randomIndex = currentIndex
            while (randomIndex === currentIndex) {
                randomIndex = Math.floor(Math.random() * activeContextTracks.length)
            }
            set ({ currentTrack: activeContextTracks[randomIndex], currentTime: 0, isPlaying: true })
            return
        }
        
        const nextIndex = currentIndex + 1
        if(nextIndex < activeContextTracks.length) {
            set({ currentTrack: activeContextTracks[nextIndex], currentTime: 0, isPlaying: true })
        } else if (repeatMode === 'all') {
            set({ currentTrack: activeContextTracks[0], currentTime: 0, isPlaying: true })
        }
    },
    previousTrack: () => {
        const { activeContextTracks, currentTrack, currentTime, repeatMode, seekTarget } = get()
        // Repeat One: restart current track
        if (repeatMode === 'one' && currentTrack) {
            set({ 
                currentTime: 0, 
                isPlaying: true,
                seekTarget: { time: 0, seq: (seekTarget?.seq ?? 0) + 1 },
            })
            return
        }

        // Less than 3 seconds in => Restart
        if (currentTime > 3) {
            set({ 
                currentTime: 0, 
                isPlaying: true,
                seekTarget: { time: 0, seq: (seekTarget?.seq ?? 0) + 1 },
            })
            return
        }

        if (activeContextTracks.length === 0) {
            return
        }
        const rawIndex = currentTrack ? activeContextTracks.findIndex((t) => t.id === currentTrack.id) : -1;
        const currentIndex = rawIndex >= 0 ? rawIndex : 0;
        const prevIndex = currentIndex > 0 ? currentIndex - 1 : repeatMode === 'all' ? activeContextTracks.length - 1 : 0

        set({ currentTrack: activeContextTracks[prevIndex], currentTime: 0, isPlaying: true })
    },
    toggleShuffle: () => set((state) => ({ isShuffle: !state.isShuffle })),
    cycleRepeatMode: () =>
        set((state) => {
            const modes: RepeatMode[] = ['off', 'all', 'one']
            const currentIndex = modes.indexOf(state.repeatMode)
            return { repeatMode: modes[(currentIndex + 1) % modes.length] }
        }),
    setSelectedView: (view: MainView) => set({ selectedView: view }),
}))