const glyphs={
 play:'<path fill="currentColor" stroke="none" d="M7 4L21 12 7 20Z"/>',
 pause:'<path stroke-width="3.7" d="M8 6V18M16 6V18"/>',
 view:'<path d="M1 12q11-16 22 0-11 16-22 0Z"/><circle cx="12" cy="12" r="3.4"/>',
 home:'<circle cx="12" cy="12" r="8"/><path d="M8 16l2-6 6-2-2 6zM12 2v4m0 12v4M2 12h4m12 0h4"/>',
 help:'<circle cx="12" cy="12" r="9.4"/><path d="M9.3 9a2.74 2.74 0 1 1 4.8 1.9Q12 12 12 14m0 3v.1"/>',
 full:'<path d="M8 4H4v4M16 4h4v4M4 16v4h4m12-4v4h-4"/>',
 close:'<path d="M5 5l14 14M5 19 19 5"/>',
 scan:'<path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4Z"/><circle cx="12" cy="12" r="6.8"/>',
 jump:'<path d="M4 17l8-8 8 8M6 9l6-6 6 6M5 21h14"/>',
 reach:'<path d="M8 11V5a1.4 1.4 0 1 1 2.8 0v5-7a1.4 1.4 0 0 1 2.8 0v7-5a1.4 1.4 0 1 1 2.8 0v5-2a1.4 1.4 0 1 1 2.8 0v7q0 7-6 7-4 0-6-3l-4-6q-.4-3 2.4-1L8 14Z"/>',
 manta:'<path d="M1 6q5 3 10-1l1 2 1-2q5 4 10 1l-8 8-3 1-3-1ZM12 15v6M5 8l6 4 1-5 1 5 6-4"/>',
 lotus:'<path d="M12 20Q9 13 2 11q0 8 10 9 10-1 10-9-7 2-10 9ZM12 18Q5 11 12 3q7 8 0 15ZM5 12 4 6l5 4m10 2 1-6-5 4"/>',
 planet:'<circle cx="12" cy="12" r="7.2"/><ellipse cx="12" cy="12" rx="11.6" ry="3.3" transform="rotate(-32 12 12)"/><circle cx="5" cy="3.5" r="1"/>',
 run:'<circle cx="16" cy="4" r="2"/><path d="M5 11l3-4 5 1 3 4h4m-7-4-4 7 5 2 2 5M9 15l-3 5H2"/>',
 notes:'<path d="M12 6q-5-4-10-2v15q5-2 10 2 5-4 10-2V4q-5-2-10 2v15"/>'
}
export const icons=Object.fromEntries(Object.entries(glyphs).map(([k,v])=>[k,'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+v+'</svg>']))
