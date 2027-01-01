// Original cut-paper classmates. Draw with the same warm ink, a cream
// cut edge, and a touch of pencil grain. SVGs rasterize once per portrait.
const ink='#4b322c',cream='#ffeac6',honey='#f6bc53',moss='#547764';
const cut=(d,fill,stroke=ink,width=3)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
const wash=(d,fill)=>cut(d,fill,'none',0);
const line=(d,color=ink,width=2.5)=>cut(d,'none',color,width);
const dot=(x,y,r,fill=ink,ry=r)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+ry+'" fill="'+fill+'"/>';
function eyes(x,y,gap,wink=false){
 return dot(x-gap-8,y+9,6,'#ec9a79',3)+dot(x+gap+8,y+9,6,'#ec9a79',3)+
  dot(x-gap,y,3.2,ink,4.7)+dot(x-gap+1,y-2,1.1,cream)+
  (wink?line('M'+(x+gap-5)+' '+(y+2)+'q5 -8 10 -1',ink,3):
   dot(x+gap,y,3.2,ink,4.7)+dot(x+gap+1,y-2,1.1,cream));
}
function flower(x,y){
 return '<g transform="translate('+x+' '+y+') rotate(12)">'+
  cut('M-4 -5C-6 -14 5 -14 4 -6C12 -11 15 0 7 1C14 9 4 14 1 7C-5 15 -13 8 -7 2C-16 -1 -11 -10 -4 -5Z','#fff8d6',ink,1.8)+
  dot(0,0,4,honey)+'</g>';
}

const apricot='#df8856';
const fox=
 cut('M54 135Q29 136 12 91Q7 82 5 102C-1 145 19 166 57 154Z',apricot)+
 wash('M7 95Q11 78 15 101L23 116L14 112L9 122L6 113Z',cream)+
 line('M7 124Q14 149 39 150','#bd6444',3)+
 cut('M54 92Q36 120 44 150Q37 173 64 163L71 154L77 165Q108 171 98 149Q110 135 91 91Z',apricot)+
 wash('M61 106Q46 138 66 147Q87 157 94 124L86 102Z',cream)+
 cut('M49 105Q33 103 17 114L32 117L25 128Q51 126 65 104Z','#709580')+
 cut('M45 96Q72 111 103 90Q111 107 78 117Q47 117 45 96Z','#75a395')+
 cut('M31 64L24 14Q28 2 59 38Q68 35 75 36L73 28L84 35Q91 30 93 37Q119 2 124 12L116 59L133 73L125 75L130 83Q98 116 50 98Q35 93 17 79L25 76L18 69Z',apricot)+
 wash('M30 22L49 40L36 52Z M115 21L101 41L112 49Z','#994f43')+
 wash('M24 79L33 79L31 75Q54 72 73 87Q95 67 122 76L119 80L125 82Q86 125 24 79',cream)+
 eyes(75,68,21,true)+
 cut('M70 82Q76 78 82 82L76 87Z',ink,ink,1.5)+line('M65 88Q69 94 76 87Q82 94 87 87')+
 line('M124 106Q114 118 111 146',moss,3)+
 wash('M116 122Q122 108 133 116Q129 126 116 122',moss)+flower(126,104)+
 cut('M95 113Q116 130 120 119Q134 126 119 136Q105 143 91 128',apricot)+
 cut('M46 110Q29 132 44 138Q58 136 57 121',apricot);

const walnut='#b77f5c';
const otter=
 cut('M47 135Q24 151 12 129C5 118 -1 139 15 151Q27 164 60 155Z',walnut)+
 cut('M42 88Q22 117 40 147Q23 164 58 163L73 155L89 164Q119 168 105 149Q126 130 99 86Z',walnut)+
 wash('M46 121Q37 151 74 151Q104 151 96 120L84 100L54 108Z','#f8cc93')+
 line('M46 155l-3 5M53 156l-2 4M97 157l2 5M91 155l1 5',ink,2)+
 cut('M35 54Q16 50 19 35Q22 20 43 31Q69 15 100 29Q120 12 129 28Q134 42 119 51C147 110 15 127 24 72Q25 64 35 54Z',walnut)+
 dot(32,40,6,'#864f42')+dot(115,33,6,'#864f42')+
 wash('M29 77Q44 59 65 66Q74 55 85 63Q109 54 119 72C117 100 41 115 29 77Z',cream)+
 eyes(72,57,24)+
 cut('M64 70Q73 65 81 69L74 76Z',ink,ink,2)+
 line('M61 77Q66 85 74 76Q83 83 87 75M43 74L18 70M45 81L20 84M104 70L129 61M103 77L131 77',ink,2.1)+
 cut('M60 96L89 91Q119 99 121 133L106 128Q107 112 83 107Z','#518e8c')+
 cut('M39 91Q67 105 102 89L104 104Q66 118 39 103Z','#8cbdba')+
 line('M52 98l-1 7M61 100l-1 7M92 97l2 7',cream,4)+
 cut('M72 146Q39 120 60 117Q64 106 74 115Q87 105 90 116Q105 122 72 146Z','#e8a38d')+
 line('M61 119l11 22M74 116l-1 24M88 118l-13 22','#a76955',1.6)+
 cut('M39 109Q20 133 56 137Q73 136 58 122L50 119M104 109Q121 130 94 134Q74 134 91 119Z',walnut);

const dusk='#8186ae';
const owl=
 cut('M42 143L37 163Q53 169 63 162L58 146M84 146L86 162Q94 168 112 163L109 143Z',honey)+
 line('M49 156l-1 9M57 157v7M96 157v8M103 156l2 8',ink,2)+
 cut('M27 55Q18 40 20 20Q40 23 53 34Q74 27 95 34L123 17Q129 37 120 53Q141 95 116 111Q139 141 120 151L112 146C77 173 27 142 29 131L16 136Q6 116 26 94Q12 74 27 55Z',dusk)+
 wash('M31 84Q14 59 42 46Q58 39 74 57Q98 30 116 56Q128 73 111 91Q100 102 74 108Q44 102 31 84Z',cream)+
 dot(48,70,15,'#fff9e2',17)+dot(98,68,15,'#fff9e2',17)+eyes(73,68,23)+
 cut('M65 82L74 76L83 82L73 93Z',honey)+
 wash('M50 102Q29 138 61 150Q84 162 105 137Q109 114 96 104Q75 113 50 102Z','#fae0b5')+
 line('M57 116q4 6 8 0M77 116q4 6 8 0M68 125q4 7 8 0M58 135q4 6 8 0M82 135q4 6 8 0','#bf8861',2)+
 cut('M18 104Q7 135 35 144Q57 148 53 121Q34 120 31 106',dusk)+
 cut('M104 108Q120 102 132 83Q150 108 116 129L111 126L104 132L94 119Z',dusk)+
 line('M119 108l6 -7M123 114l10 -10M27 126q4 6 8 0','#cad5f2')+
 cut('M77 33Q64 -1 48 15Q53 31 77 33Z','#8ea675')+
 cut('M78 33Q85 5 101 11Q101 25 78 33Z','#628876');

const ginger='#d79b61';
const bear=
 cut('M45 95Q22 123 36 150Q19 169 56 165L68 154L84 165Q114 169 104 146Q112 121 94 97Z',ginger)+
 cut('M47 100L54 124L83 122L87 98L99 96L97 128L105 144Q70 166 33 145L40 114L38 98Z','#689b8b')+
 dot(49,128,3,honey)+dot(91,126,3,honey)+
 cut('M56 134L82 132L81 143Q67 152 57 144Z','#93b49b',ink,2)+
 cut('M50 29C26 0 1 29 26 51Q9 80 29 99Q50 118 89 110Q137 99 116 48Q135 29 110 17Q100 13 90 29Q70 23 50 29Z',ginger)+
 dot(34,35,8,'#ae624a')+dot(106,33,8,'#ae624a')+
 dot(72,83,22,cream,18)+eyes(71,63,21)+
 cut('M64 77Q71 72 79 77Q79 85 72 86Q64 84 64 77Z',ink,ink,1.4)+
 line('M60 87Q66 95 72 86Q79 94 85 87',ink,2.3)+
 cut('M40 109Q19 116 25 134Q40 149 51 122M98 115Q110 121 116 101Q118 85 130 86Q153 89 136 118Q122 142 104 133',ginger)+
 dot(127,102,6,'#a65c49',7)+dot(126,92,2,'#a65c49')+dot(133,94,2,'#a65c49')+dot(120,96,2,'#a65c49')+
 flower(43,33)+flower(28,48);

function sticker(body){
 // Use the silhouette's own alpha for the pale paper margin. No linked
 // assets, fonts, scripts or personally identifying image metadata.
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="450" height="525" viewBox="-5 -4 160 186">'+
  '<defs><filter id="chalk" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">'+
  '<feMorphology in="SourceAlpha" operator="dilate" radius="3" result="border"/>'+
  '<feFlood flood-color="#fff1d8"/><feComposite in2="border" operator="in"/>'+
  '<feMerge result="sticker"><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>'+
  '<feTurbulence type="fractalNoise" baseFrequency=".76" numOctaves="3" seed="19" result="paper"/>'+
  '<feDisplacementMap in="sticker" in2="paper" scale="1.2" xChannelSelector="R" yChannelSelector="G" result="edge"/>'+
  '<feColorMatrix in="paper" type="saturate" values="0"/>'+
  '<feComponentTransfer><feFuncA type="linear" slope=".23"/></feComponentTransfer>'+
  '<feComposite in2="edge" operator="atop"/></filter></defs>'+
  '<g filter="url(#chalk)" stroke-linejoin="round" stroke-linecap="round">'+body+'</g></svg>';
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
export const friends={fox:sticker(fox),otter:sticker(otter),owl:sticker(owl),bear:sticker(bear)};
