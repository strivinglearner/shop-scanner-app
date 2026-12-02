const L=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
const G=['0100111','0110011','0011011','0100001','0011101','0111001','0000101','0010001','0001001','0010111'];
const R=['1110010','1100110','1101100','1000010','1011100','1001110','1010000','1000100','1001000','1110100'];
const P=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
export function checkDigit(d12){let s=0;for(let i=0;i<12;i++)s+=+d12[i]*(i%2?3:1);return (10-s%10)%10}
export function validEAN13(c){return /^\d{13}$/.test(c)&&checkDigit(c.slice(0,12))===+c[12]}
export function ean13Svg(code,h=70){
 if(!validEAN13(code))return '';
 const p=P[+code[0]];let bits='101';
 for(let i=0;i<6;i++){const d=+code[i+1];bits+=(p[i]==='L'?L:G)[d]}
 bits+='01010';for(let i=7;i<13;i++)bits+=R[+code[i]];bits+='101';
 const q=10,w=bits.length;let r='';
 for(let i=0;i<w;i++)if(bits[i]==='1')r+=`<rect x="${i+q}" y="0" width="1" height="${h}"/>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w+q*2} ${h+14}" role="img" aria-label="باركود ${code}"><rect width="100%" height="100%" fill="#fff"/><g fill="#000">${r}</g><text x="${(w+q*2)/2}" y="${h+11}" font-family="monospace" font-size="10" text-anchor="middle" direction="ltr">${code}</text></svg>`;
}
