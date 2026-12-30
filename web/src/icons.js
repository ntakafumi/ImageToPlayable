const shapes={
 sliders:'<path d="M3 7h4m5 0h9M3 17h9m5 0h4"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
 box:'<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 1 1 4.4 2.7Q12 12.4 12 14m0 3v.1"/>',
 picture:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.6"/><path d="m3 17 5-5 4 4 4-5 5 6"/>',
 grid:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 12h18M12 3v18"/>',
 expand:'<path d="M14 4h6v6M4 14v6h6M20 4l-6 6m-4 4-6 6"/>',
 fit:'<path d="M15 4h5v5M4 9V4h5M4 15v5h5m6 0h5v-5"/><circle cx="12" cy="12" r="2.5"/>',
 upload:'<path d="M12 16V3m-5 5 5-5 5 5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
 reset:'<path d="M4 5v6h6M4.5 10a8 8 0 1 1 1 7"/>',
 orbit:'<path d="M9 7c-4 .8-7 2.6-7 5 0 3 4.5 5 10 5s10-2 10-5c0-2.2-2.3-3.8-5.5-4.7M7 4l3 3-3 3"/><circle cx="12" cy="12" r="1.2"/>',
 play:'<path d="M7 5v14l12-7z" fill="currentColor"/>',pause:'<path d="M8 5v14M16 5v14" stroke-width="3.5"/>'
}
export const icon=n=>'<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+shapes[n]+'</svg>'
for(const el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon)
