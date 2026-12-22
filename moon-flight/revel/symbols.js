// Linework for the control strip. The three cue glyphs echo the props.
const lines={
 parade:'<path d="M9 3h6v2H9zM9 19h6v2H9zM9 5C2 6 2 17 9 19h6c7-2 7-13 0-14M10 5q-4 7 0 14M14 5q4 7 0 14M12 21v2M4 12h16"/>',
 search:'<circle cx="10.4" cy="10.4" r="6.7"/><path d="m16 16 5 5"/>',
 play:'<path fill="currentColor" stroke="none" d="M6 4.5Q6 2.6 7.6 3.6L21 11.1Q22.5 12 21 12.9L7.6 20.4Q6 21.4 6 19.6Z"/>',
 pause:'<path stroke-width="4" d="M8 5v14M16 5v14"/>',
 stop:'<rect x="5.5" y="5.5" width="13" height="13" rx="2" fill="currentColor" stroke="none"/>',
 restart:'<path d="M4 9a8.3 8.3 0 1 1 .3 6M4 4v5h5"/>',
 repeat:'<path d="M4 10V8q0-3 3-3h11l-3-3m0 6 3-3M20 14v2q0 3-3 3H6l3-3m0 6-3-3"/>',
 prev:'<path d="m15 5-7 7 7 7"/>',
 next:'<path d="m9 5 7 7-7 7"/>',
 map:'<path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2Zm6-2v15m6-12v15"/><path d="m6 9 1-1m5 5 1-1m5 3 1-1"/>',
 tour:'<path d="M4 6h12M4 12h7M4 18h7"/><path d="m15 11 6 4-6 4Z" fill="currentColor"/>',
 route:'<path d="M9 16H7a4 4 0 0 1 0-8h10M14 4l4 4-4 4"/><circle cx="16" cy="17" r="3"/>',
 list:'<path d="M5 5h14M5 19h14M5 3v18M19 3v18M9 9h6M9 12h6M9 15h3"/>',
 lens:'<path d="M9 4H5q-1 0-1 1v4m0 6v4q0 1 1 1h4m6 0h4q1 0 1-1v-4m0-6V5q0-1-1-1h-4"/><circle cx="12" cy="12" r="4"/>',
 focus:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>',
 photo:'<path d="M3 7h4l2-3h6l2 3h4q1 0 1 1v10q0 2-2 2H4q-2 0-2-2V8q0-1 1-1Z"/><circle cx="12" cy="13" r="4"/>',
 clean:'<path d="M5 3v4H1m18-4v4h4M5 21v-4H1m18 4v-4h4M2 3l5 5m15-5-5 5M2 21l5-5m15 5-5-5"/>',
 expand:'<path d="M9 4H4v5m11-5h5v5M9 20H4v-5m11 5h5v-5"/>',
 settings:'<path d="M4 6h16M4 12h16M4 18h16"/><path stroke-width="4" d="M9 5v2m6 4v2m-7 4v2"/>',
 close:'<path d="M6 6l12 12M6 18 18 6"/>',
 walk:'<circle cx="13.5" cy="4.2" r="1.85"/><path d="m5.1 13 .9-3 5.8-2.6 3.6 4.8 4.4.7M12 8l-1.4 5.8 4.5 3.1 1 4.5m-5.4-7.6-1.6 4.4-3.9 3"/>',
 sound:'<path d="M3 9h4l5-4v14l-5-4H3ZM15.6 8.5a5 5 0 0 1 0 7M18 5.3a9 9 0 0 1 0 13.4"/>',
 mute:'<path d="M3 9h4l5-4v14l-5-4H3ZM16 9l5 6m0-6-5 6"/>',
 bloom:Array.from({length:5},(_,i)=>'<path transform="rotate('+i*72+' 12 12)" d="M12 12C9.1 9.1 7.75 4.8 10.4 2l1.6 1.6L13.6 2c2.65 2.8 1.3 7.1-1.6 10Z"/>').join('')+'<circle cx="12" cy="12" r="1.6" fill="currentColor"/>',
 wave:'<path d="M8 3h8l-1 2H9Zm1 2c-5 1-6 8-.8 10h7.6C21 13 20 6 15 5M10 5q-4 5 0 10m4-10q4 5 0 10m-8-5h12M9 17h6M2 21q3-2 5-1t5 0 5 0 5 0"/>',
 sky:Array.from({length:9},(_,i)=>'<path transform="rotate('+i*40+' 12 11.4)" d="M12 8.9q-1-3-2.4-4.1M9 2.7l.25.12"/>').join('')+'<path d="M12 13q1.2 4-.2 9M19 16l2 1m-17-1-2 1"/>',
 star:'<path d="M12 1.5Q13.6 10.4 22.5 12 13.6 13.6 12 22.5 10.4 13.6 1.5 12 10.4 10.4 12 1.5Z" fill="currentColor" stroke="none"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 2.8q-1 .4-1 2m0 3v.2"/>'
}
export function icon(name,size=21){
 return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="'+(['wave','bloom','sky'].includes(name)?1.18:1.65)+'">'+lines[name]+'</svg>'
}
export function button(action,glyph,label,hint,cls='',key='',size=21){
 return '<button type="button" data-action="'+action+'" aria-label="'+hint+'" title="'+hint+(key?'  ['+key+']':'')+'" class="'+cls+'">'+(glyph?icon(glyph,size):'')+(label?'<span>'+label+'</span>':'')+(key?'<kbd>'+key+'</kbd>':'')+'</button>'
}
