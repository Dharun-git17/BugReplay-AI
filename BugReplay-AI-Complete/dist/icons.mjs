const paths={
help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 2.83c-1 .42-1 1-1 2M12 17h.01',
upload:'M3 15v4q0 2 2 2h14q2 0 2-2v-4M12 15V3M7 8l5-5 5 5',
video:'M4 5h11q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2ZM17 9l5-3v12l-5-3',
scan:'M3 8V5q0-2 2-2h3m8 0h3q2 0 2 2v3m0 8v3q0 2-2 2h-3m-8 0H5q-2 0-2-2v-3M2 12h20M7 8v8m5-9v10m5-9v8',
play:'M6 4.5Q6 3 7.5 3.8L20 11.2q1.4.8 0 1.6L7.5 20.2Q6 21 6 19.5Z',pause:'M6 4h3v16H6zM15 4h3v16h-3z',
reset:'M3 10a9 9 0 1 1 1 7M3 4v6h6',
expand:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5',mute:'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',sound:'M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6m3-9q6 6 0 12',
frames:'M2 5h20v14H2ZM7 5v14M17 5v14M2 10h5M2 14h5M17 10h5M17 14h5',
save:'M4 15v4q0 2 2 2h12q2 0 2-2v-4M12 3v12m-5-5 5 5 5-5',
notes:'M11 4H5q-2 0-2 2v13q0 2 2 2h13q2 0 2-2v-7M9 15l1-4 9-9 3 3-9 9Z',
file:'M5 3q0-1 1-1h9l5 5v14q0 1-1 1H6q-1 0-1-1ZM14 2v6h6M9 12h7M9 16h6',
code:'M7 6l-5 6 5 6M17 6l5 6-5 6M14 4l-4 16',
check:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3 3 6-6',
flag:'M5 21V4Q9 2 13 4t7 0v10q-3 2-7 0t-8 0',
time:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',lock:'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3M12 15v2',
braces:'M9 3q-4 0-4 4v3l-2 2 2 2v3q0 4 4 4M15 3q4 0 4 4v3l2 2-2 2v3q0 4-4 4',
close:'M5 5l14 14M19 5 5 19',copy:'M9 9h12v12H9ZM5 15H3V3h12v2'}
export const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="'+(['play','pause'].includes(name)?'currentColor':'none')+'" stroke-width="1.8"><path d="'+paths[name]+'"/></svg>'
document.querySelectorAll('[data-i]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.i)))
