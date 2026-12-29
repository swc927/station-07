const shapes={
 play:'<path d="M6 3.7q0-1 1-.5l14 8q1 .8 0 1.6l-14 8q-1 .5-1-.5Z"/>',
 pause:'<rect x="5" y="4" width="5" height="16" rx="1"/><rect x="14" y="4" width="5" height="16" rx="1"/>',
 sound:'<path d="M11 4 5 9H2v6h3l6 5zM15 9q3 3 0 6m3-9q6 6 0 12"/>',
 quiet:'<path d="M11 4 5 9H2v6h3l6 5zM16 9l6 6m-6 0 6-6"/>',
 help:'<circle cx="12" cy="12" r="9.6"/><path d="M9.2 9a2.87 2.87 0 1 1 5.1 1.8C13.3 12 12 12 12 14m0 3v.1"/>',
 full:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
 close:'<path d="M5 5l14 14M19 5 5 19"/>',
 film:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M10 9l5 3-5 3Z"/>',
 operator:'<path d="M4 14v-3a8 8 0 0 1 16 0v3m-16-1v4l4 4h8l4-4v-4M3 11h18M5 16h14M11 11v5M8 11v5M14 11v5M17 11v5"/>',
 studio:'<path d="M3 9V5h4m10 0h4v4M3 15v4h4m10 0h4v-4"/><circle cx="12" cy="12" r="4"/>',
 monitor:'<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M12 17v3m-4 0h8m-10-9h2l2-3 3 5 2-3h3"/>',
 atom:'<ellipse cx="12" cy="12" rx="11" ry="4.7" transform="rotate(45 12 12)"/><ellipse cx="12" cy="12" rx="11" ry="4.7" transform="rotate(-45 12 12)"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
 cube:'<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10"/>',
 earth:'<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.6" ry="10"/><path d="M2 12h20"/>',
 spectrum:'<path d="M2 10v4m4-8v12m4-15v18m4-14v10m4-12v14m4-9v4"/>',
 terrain:'<path d="m2 18 6-12 5 9 3-6 6 9zM6 10l3 2 1-2"/>',
 down:'<path d="m5 9 7 7 7-7"/>',
 scan:'<path d="M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5M2 12h20"/>'
}
export const icon=s=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+shapes[s]+'</svg>'
