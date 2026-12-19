const lines={
 back:'M15 5l-7 7 7 7',plus:'M5 12h14M12 5v14',up:'M12 19V5M5 12l7-7 7 7',
 smile:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 14q4 6 8 0M8 9h.2M16 9h.2',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
 day:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M3 10h18M8 3v4m8-4v4',
 water:'M12 2C9 7 5 10 5 15a7 7 0 0 0 14 0c0-5-4-8-7-13M8 15q0 3 3 3',
 moon:'M20 16A10 10 0 0 1 8 3a9.5 9.5 0 1 0 12 13ZM17 3v6m-3-3h6',
 step:'M7 12C0 12 3 2 6 2s5 10 1 10M5 15h4q0 5-4 3ZM17 16c-5 0-4-10 0-10s6 10 0 10M15 19h4q0 5-4 3Z',
 weight:'M6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3V6q0-3 3-3M7 8q5-4 10 0l-2 4H9ZM12 12l1-3',
 run:'M17 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0M4 11l3-4 6 1 4 4h4m-8-4-4 7 6 2 1 5M3 20l5-1 2-4',
 out:'M5 19 19 5M6 5h13v13',in:'M19 5 5 19M5 6v13h13',
 heart:'M12 21C-10 7 7-3 12 7c5-10 22 0 0 14Z',
 trash:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7',
 wallet:'M3 7l14-5v5M3 7h18v14H3ZM21 12h-6v4h6',
 write:'M12 4H5q-2 0-2 2v13q0 2 2 2h13q2 0 2-2v-7M9 15l1-4L19 2l3 3-9 9Z',
 send:'M2 10 22 2l-8 20-3-9ZM11 13l11-11',
 mail:'M2 5h20v14H2ZM3 6l9 7 9-7',
 photo:'M3 4h18v16H3ZM3 17l5-5 4 4 4-6 5 6M8 8h.2'
}
function pen(k){
 return `<svg class="pen" aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${lines[k]}"/></svg>`
}
function contrast(color){
  const [r,g,b]=color.slice(1).match(/../g).map(x=>parseInt(x,16))
  return (r*299+g*587+b*114)/1000<140?'#ffffff':'#233c60'
}
