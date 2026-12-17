const icons={
 plus:'<path d="M12 4v16M4 12h16"/>',
 book:'<path d="M12 6c-3-2-6-3-10-2v15q5-1 10 2 5-3 10-2V4q-5-1-10 2v15"/>',
 sound:'<path d="M11 4 6 8H3v8h3l5 4zM15 8a6 6 0 010 8M18 5a10 10 0 010 14"/>',
 mute:'<path d="M11 4 6 8H3v8h3l5 4zM16 9l6 6m-6 0 6-6"/>',
 expand:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
 shrink:'<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5"/>',
 persons:'<circle cx="9" cy="8" r="4"/><path d="M2 20v-1a5 5 0 015-5h4a5 5 0 015 5v1M16 4a4 4 0 010 8m2 2q4 1 4 6"/>',
 link:'<path d="M10 13.5a5 5 0 007.5.5l3-3a5 5 0 00-7-7L12 5.5M14 10.5a5 5 0 00-7.5-.5l-3 3a5 5 0 007 7l1.5-1.5"/>',
 talk:'<path d="M21.5 11.5a9.5 8.5 0 01-13.6 7.7L3 21l1.3-4.6A9.5 8.5 0 1121.5 11.5Z"/><path d="M8 11.5h.1m3.9 0h.1m3.9 0h.1" stroke-width="2.6"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.3"/>',
 smile:'<circle cx="12" cy="12" r="9.5"/><path d="M8 14q4 5 8 0M9 9v.5m6-.5v.5"/>',
 send:'<path d="m21 3-6.5 18-3.6-7.8L3 9.5zM11 13 21 3"/>',
 x:'<path d="M6 6l12 12M6 18 18 6"/>',
 undo:'<path d="M9 4 3 10l6 6M4 10h10a6 6 0 016 6v3"/>',
 flag:'<path d="M5 22V4c5-5 10 4 16 0v11c-6 4-11-5-16 0"/>',
 again:'<path d="M20 10a8 8 0 10-1 7m1-13v6h-6"/>',
 time:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 check:'<path d="M4 12l5 5L20 6"/>',
 trophy:'<path d="M6 3v6a6 6 0 0012 0V3zM6 5H2q0 7 5 7m11-7h4q0 7-5 7M12 15v5m-4 1h8"/>'
}
export const icon=k=>'<svg class="icon" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">'+icons[k]+'</svg>'
