// All UI illustrations are local, resolution independent paths.
const line={
 walk:'M15 4a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 1 1 3.2 0M6 12l1-3 5-2 3 4 4 1M12 7l-2 7 5 3 1 5M9 16l-1 3-4 2',
 camera:'M3 6.5h4l2-3h6l2 3h4a1 1 0 0 1 1 1v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-11a1 1 0 0 1 1-1ZM16.1 13a4.1 4.1 0 1 1-8.2 0 4.1 4.1 0 1 1 8.2 0M19 9.3h.1',
 album:'M5 2h16v15H5zM2 6v15h15m-11-6 4-5 3 3 3-4 5 6M12 6.8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
 stamp:'M3 19h18M4 16v-2.5q0-2 3-2h3l-1-5a3.1 3.1 0 1 1 6 0l-1 5h3q3 0 3 2V16zM7 22h10',
 grid:'M3 3h18v18H3zM9 3v18m6-18v18M3 9h18M3 15h18',
 frame:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
 save:'M12 3v12m-5-5 5 5 5-5M3 14v6h18v-6',
 back:'M20 12H4m6-6-6 6 6 6',next:'M4 12h16m-6-6 6 6-6 6',down:'m6 9 6 6 6-6',up:'m6 15 6-6 6 6',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',close:'M5 5l14 14M5 19 19 5',
 sound:'M4 14h3l5 4V6l-5 4H4z M15.5 9q3 3 0 6M18 6q6 6 0 12',
 mute:'M4 14h3l5 4V6l-5 4H4zM16 10l5 5m0-5-5 5',
 help:'M9 9a3 3 0 1 1 4 2.8q-1 .4-1 2M12 17h.01M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
 undo:'M4 10a8.6 8.6 0 1 1 1.9 8M4 4v6h6',
 replay:'M4 10a8.45 8.45 0 1 1 .9 7M4 4v6h5M10 8.8l5 3.2-5 3.2z',
 pause:'M9 6v12M15 6v12',play:'M7 4l12 8-12 8z',stop:'M5 5h14v14H5z',
 aim:'M12 2v5m0 10v5M2 12h5m10 0h5M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M11 12h2',
 map:'m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15',
 drag:'m3 12 3-3m-3 3 3 3M21 12l-3-3m3 3-3 3M3 12h18M12 3l-3 3m3-3 3 3M12 21l-3-3m3 3 3-3M12 3v18',
 reset:'M4 8a9 9 0 0 1 16 0M20 3v5h-5M20 16a9 9 0 0 1-16 0M4 21v-5h5',
 wind:'M2 7h11a2.5 2.5 0 1 0-2.4-3M4 12h15a2.5 2.5 0 1 0-2.5-3M2 17h11a2.5 2.5 0 1 1-2.4 3',
 plane:'M3 11 22 3l-8 18-3-7zM11 14 22 3M7 16l-3 3M11 18l-3 3',
 star:'M12 1c2.2 8 3 9 11 11-8 2-8.8 3-11 11-2.2-8-3-9-11-11C9 10 9.8 9 12 1Z',
 card:'m3 5 5-2M3 5l-1 13 4 .5M9 3l12 2-2.7 16L6 19zM12 12l2-2 1 3-2 1z',
 layers:'m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
 person:'M12 13c-6.3 0-6.3-10 0-10s6.3 10 0 10zM3 21c1.5-9 16.5-9 18 0M18 3l2 1 2-1-1 2 1 2-2-1-2 1 1-2z',
 check:'m4 13 5 5L20 6',swap:'M3 8h18l-4-4m4 12H3l4 4',settings:'M3 8h10m5 0h3M3 16h4m5 0h9M17 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0M11 16a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 spark:'M10 4c2 7 3 8 9 9-6 1-7 2-9 9-1-7-2-8-8-9 6-1 7-2 8-9zM19 1v6m-3-3h6',
 link:'m9 7-4 4a5.65 5.65 0 1 0 8 8l4-4M7 9l4-4a5.65 5.65 0 1 1 8 8l-4 4M8 16l8-8',
 moon:'M20 15A9 9 0 1 1 9 3a9 9 0 0 0 11 12zM16 2c.6 4 1.3 4.7 5 5.5-3.7.7-4.4 1.3-5 5.5-.6-4.2-1.3-4.8-5-5.5C14.7 6.7 15.4 6 16 2z'
}
export function icon(key,n=22){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" width="'+n+'" height="'+n+'" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+line[key]+'"/></svg>'
}
const emblem={
 feather:'<path class="lit" d="M15 53C14 27 25 19 56 9Q52 23 42 29L50 27Q46 35 32 38L42 37Q36 45 25 45L30 47Q25 53 15 53Z"/><path d="M9 59 49 16M20 46l-.4-11m9 1-1-10m4 7 10-3M21 45l14-4M8 47Q7 25 23 19"/>',
 rise:'<path class="lit" d="M12 39 32 8l20 31-20-12zM16 46l16-9 16 9-16-5z"/><path d="M12 54Q1 47 9 38M52 54q11-7 3-16M25 52l7-4 7 4M28 56l4 3 4-3M32 9v18"/>',
 tide:'<path class="lit" d="M5 45Q17 47 25 29C34 5 55 14 53 26Q44 19 42 32C39 46 32 53 19 51Z"/><path d="M8 54Q29 60 38 45T59 32M10 37Q16 35 21 24M36 53q9-7 17-8M33 25Q45 10 50 21M8 42l13-6"/>',
 comet:'<path class="lit" d="M40 5 44 17 57 19 47 28 50 41 39 34 28 40 30 28 20 19 34 17z"/><path d="M9 49 26 33M15 57l11-11M23 57l14-14M8 39l14-14M32 26l8-4 3 9"/>',
 curl:'<path class="lit" d="M41 6a25 25 0 1 0 15 39C29 54 14 22 41 6z"/><path d="M42 14q1 10 10 11-9 1-10 11-1-10-10-11 9-1 10-11M9 45Q24 51 53 34M13 31q-2 14 10 18"/>',
 lotus:'<path class="lit" d="M32 47C15 35 26 20 32 8c6 12 17 27 0 39zm0 4Q7 50 7 23q11 4 14 9Q22 46 32 51zm0 0q25-1 25-28-11 4-14 9-1 14-11 19z"/><path d="M11 49Q32 63 53 49M32 50V23"/>',
 spring:'<path class="lit" d="M32 51Q15 39 32 19q17 20 0 32ZM29 52Q6 52 4 29q18 3 25 23ZM35 52q23 0 25-23-18 3-25 23Z"/><path d="m23 16 9-10 9 10M32 50V27M11 52q21 11 42 0"/>',
 magnet:'<path class="lit" d="M32 9Q36 28 54 32 36 36 32 55 28 36 10 32 28 28 32 9Z"/><path d="M8 26A25 25 0 0 1 25 8M39 8a25 25 0 0 1 17 18M8 38a25 25 0 0 0 17 18M39 56a25 25 0 0 0 17-18M32 25l5 7-5 7-5-7z"/>',
 boost:'<circle cx="31" cy="32" r="24"/><path class="lit" d="m18 18 18 14-18 14 6-14zM33 20l15 12-15 12 7-12z"/><path d="M31 5v5m0 44v5M4 32h5m44 0h6"/>'
}
export function art(id){
 return '<svg class="emblem" aria-hidden="true" viewBox="0 0 64 64" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.6" fill="none">'+emblem[id]+'</svg>'
}
export const foil='<svg class="etch" aria-hidden="true" viewBox="0 0 104 136" fill="none" stroke="currentColor" stroke-width=".68" preserveAspectRatio="none"><path d="M4 13Q13 13 13 4H91Q91 13 100 13V123Q91 123 91 132H13Q13 123 4 123Z"/><path opacity=".55" d="M4 33 22 4M100 33 82 4M4 106l18 26M100 106l-18 26M20 83h23m18 0h23"/><path d="m52 80 5 3-5 3-5-3Z" fill="currentColor"/><circle cx="52" cy="45" r="32" stroke-dasharray="1 4"/><circle cx="52" cy="45" r="28" opacity=".27"/><path d="M75 16v10m-5-5h10M24 64v8m-4-4h8M86 45v4m-2-2h4"/></svg>'
export const crest='<svg class="crest" viewBox="0 0 64 64" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="1.3"><circle cx="32" cy="32" r="26" stroke-dasharray="2 3"/><circle cx="32" cy="32" r="23"/><path d="M26 11A22 22 0 1 0 52 42a23 23 0 0 1-26-31Z" fill="currentColor"/><path d="M39 8Q41 26 56 27 41 29 39 42 37 29 22 27 37 26 39 8Z" fill="currentColor"/><path d="M32 0v8m0 48v8M0 32h9m46 0h9"/></svg>'
