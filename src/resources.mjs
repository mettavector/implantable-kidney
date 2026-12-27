// Only the portable file embeds media. Online visitors download on demand.
export const resources = [
 ['nephron-cutaway.png','Labeled illustration','PNG · 1600 × 900'],
 ['nephron-lesson.pptx','Slides with speaker notes','PPTX · 4 slides'],
 ['nephron-flow.gif','Silent animation','GIF · 12 seconds'],
 ['nephron-guide.txt','Discussion guide and transcript','TXT · Plain text'],
].map(([name,label,meta])=>({name,label,meta,href:'assets/'+name}))
