import re,json,base64,io,os,sys
from PIL import Image
D='/home/user/cari-cari/simulasi/';h=open('tampilan.html').read()
def r(a,b):
    global h
    assert h.count(a)==1,(h.count(a),a[:90]);h=h.replace(a,b)
h=re.sub(r'<style>.*?</style>',lambda m:'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Noto+Sans+JP:wght@400;600&display=swap">\n<style>\n'+open('gaya.css').read()+'</style>',h,flags=re.S)
r('Tampilan putih, judul biru, aksen merah, kisi foto rapat seperti situs lelang.','Tampilan kelabu terang dengan kartu putih, arang, dan hijau botol.')
r('<symbol id="bintang" viewBox="0 0 24 24"><path d="m12 2.500 2.900 6.300 6.900.8-5.100 4.700 1.400 6.800L12 17.700l-6.100 3.400 1.400-6.800L2.200 9.600l6.900-.8z"/></symbol>','<symbol id="hati" viewBox="0 0 24 24"><path d="M12 20S4 15 4 9a4.300 4.300 0 0 1 8-2 4.300 4.300 0 0 1 8 2c0 6-8 11-8 11z"/></symbol>\n<symbol id="salin" viewBox="0 0 24 24"><rect x="8.500" y="8.500" width="12" height="12" rx="2.500"/><path d="M15.500 5.500a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2"/></symbol>\n<symbol id="keluar" viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></symbol>')
r('<path d="M3 8h9M18 8h3M3 16h3M12 16h9"/><circle cx="15" cy="8" r="2.500"/><circle cx="9" cy="16" r="2.500"/>','<path d="M4 5h16l-6 7.500V19l-4-2v-4.500z"/>')
r('<button class="polos segar" type="button"><svg><use href="#segar"/></svg>Perbarui</button></div>','<div class="kanan"><div class="saklar" id="bhs" role="group" aria-label="Bahasa judul"></div><button class="kotak segar" type="button" aria-label="Perbarui harga"><svg><use href="#segar"/></svg></button></div></div>')
r('<input id="cari" type="search" placeholder="Cari di judul, misalnya 5606" aria-label="Cari di judul"><button aria-label="Cari"><svg><use href="#lup"/></svg></button>','<label><svg><use href="#lup"/></svg><input id="cari" type="search" enterkeyhint="search" placeholder="Cari di judul, misalnya 5606" aria-label="Cari di judul"></label><button id="saring" class="kotak" type="button" aria-label="Filter sumber"><svg><use href="#atur"/></svg><span id="nf" hidden></span></button>')
s=h.index('      <select id="urut"');e=h.index('</select>',s)+9;ur=h[s:e].strip();h=h[:s]+h[e:]
r('      <button id="saring" type="button"></button><button id="lihat" type="button" style="grid-column:1/-1"></button>\n','')
r('<p id="ket" aria-live="polite"></p>','<div class="jdl"><h2 id="ket" aria-live="polite"></h2>'+ur+'</div><p id="ket2" class="kecil" style="margin-bottom:10px"></p>')
r('class="atas"><h2 style="font-size:18px">Filter</h2><button class="polos"','class="atas"><h2 style="font-size:18px">Filter</h2><button')
r(',lihat:"kisi"}','}');r('{...AWAL,lihat:st.lihat}','{...AWAL,bhs:st.bhs}')
r('${ic("bintang")}</button>`;','${ic("hati")}</button>`;\nconst salin=(o,k="t")=>`<button type="button" class="${k}" data-s="${esc(o.id)}" aria-label="Salin link">${ic("salin")}</button>`;');r('["favorit","bintang","Favorit"]','["favorit","hati","Favorit"]');r('Ketuk bintang di foto','Ketuk hati di foto')
s=h.index('const harga=');e=h.index('const URUT=');h=h[:s]+'''const harga=o=>`<p class="hrg">${yen(o.p)}${o.a?` <small>${Number(o.n||0)} bid</small>`:""}</p>${o.o?`<p><del>${yen(o.o)}</del> ${diskon(o)>0?`<span class="off">−${diskon(o)}%</span>`:""}</p>`:""}`;
const kartu=o=>`<article><a href="#lot-${esc(o.id)}">${foto(o,(o.b?`<span class="lencana">${borong(o)}</span>`:"")+ikon(o.s))}<div class="data"><h2 class="j"${st.bhs==="j"?' lang="ja"':""}>${esc(st.bhs==="j"?o.t:o.i)}</h2><p class="baris">${o.a?ic("jam")+hitung(o):"Harga tetap"}</p>${harga(o)}<p class="kecil">${ongkir(o.k)}</p></div></a>${bin(o)}<div class="aksi">${salin(o)}<a class="t" href="${esc(link(o))}" target="_blank" rel="noopener" aria-label="Buka di ${SRC[o.s]}">${ic("keluar")}</a></div></article>`;
'''+h[e:]
s=h.index(' const bm=tanpa("merek")');e=h.index(' const bj=');h=h[:s]+''' const bm=tanpa("merek");$("merek").innerHTML=`<button type="button" data-v="" aria-pressed="${!st.merek.length}"><i>${ic("kisi")}</i>Semua<small>${rb(bm.length)}</small></button>`+Object.entries(MEREK).map(([k,l])=>`<button type="button" data-v="${k}" aria-pressed="${st.merek.includes(k)}"><i>${wajah[k]?foto(wajah[k]):""}</i>${l}<small>${rb(bm.filter(o=>o.m.includes(k)).length)}</small></button>`).join("");
'''+h[e:]
r('layar="cari", fokus','layar="cari", wajah={}, fokus')
s=h.index(' $("urut").value=st.urut;');e=h.index(' const hasil=');h=h[:s]+''' $("urut").value=st.urut;$("nf").hidden=st.src.length===3;$("nf").textContent=st.src.length;$("saring").setAttribute("aria-label",`Filter sumber, ${st.src.length} dari 3 dipilih`);bahasa();
'''+h[e:]
s=h.index(' $("ket").textContent=');e=h.index(' $("daftar").innerHTML=') if ' $("daftar").innerHTML=' in h else 0
e2=h.index('$("daftar").innerHTML=hasil');h=h[:s]+''' $("ket").textContent=rb(hasil.length)+" listing";$("ket2").textContent=!hasil.length?"Tidak ada yang cocok. Coba hari, merek, atau isi yang lain.":st.hari?"Lelang menurut hari tutup, harga tetap menurut hari dipasang.":"";$("ket2").hidden=!$("ket2").textContent;
 '''+h[e2:]
r('const LAYAR=','const bahasa=()=>{$("bhs").innerHTML=[["i","ID","Judul Indonesia"],["j","JP","Judul Jepang"]].map(([k,l,a])=>`<button type="button" data-v="${k}" aria-pressed="${st.bhs===k}" aria-label="${a}">${l}</button>`).join("")};\nconst LAYAR=')
r('<button class="polos" id="balik" type="button" style="color:inherit">${ic("kiri")}Kembali</button><b>${ikon(o.s)}</b>','<button class="kotak" id="balik" type="button" aria-label="Kembali">${ic("kiri")}</button>${ikon(o.s)}')
r('<h2>${esc(o.i)}</h2><p class="kecil" lang="ja" style="margin-top:6px">${esc(o.t)}</p>','${st.bhs==="j"?`<h2 lang="ja">${esc(o.t)}</h2><p class="kecil" style="margin-top:6px">${esc(o.i)}</p>`:`<h2>${esc(o.i)}</h2><p class="kecil" lang="ja" style="margin-top:6px">${esc(o.t)}</p>`}')
r('<button type="button" class="segar">Perbarui</button>','<button type="button" class="t segar" aria-label="Perbarui harga">${ic("segar")}</button>${salin(o)}')
r('Buka di ${SRC[o.s]}</a></div></div></div>`;','${ic("keluar")}Buka di ${SRC[o.s]}</a></div></div></div>`;')
s=h.index('<h3>Bahasa judul</h3>');e=h.index('</div>`}',s);h=h[:s]+h[e+6:]
r("grup(\"grp\",(v,g)=>{if(g===\"src\")st.src=tukar(st.src,v).length?tukar(st.src,v):[v];else st.bhs=v});",'''grup("grp",v=>{st.src=tukar(st.src,v).length?tukar(st.src,v):[v]});
$("bhs").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;st.bhs=b.dataset.v;cari();if(layar==="favorit")favorit();$("bhs").querySelector("[aria-pressed=true]").focus()});
async function salinLink(o){const u=link(o);let ok=false;try{await navigator.clipboard.writeText(u);ok=true}catch{const t=document.createElement("textarea");t.value=u;t.style.cssText="position:fixed;top:0;opacity:0";document.body.append(t);t.select();try{ok=document.execCommand("copy")}catch{}t.remove()}pesan(ok?"Link disalin":"Browser menolak menyalin. Linknya: "+u)}''')
r(' else if(b.dataset.n)pergi',' else if(b.dataset.s)salinLink(peta.get(b.dataset.s));\n else if(b.dataset.n)pergi')
r('$("lihat").addEventListener("click",()=>{st.lihat=st.lihat==="kisi"?"daftar":"kisi";cari()});\n','')
r('peta=new Map(data.map(o=>[o.id,o]));\n','peta=new Map(data.map(o=>[o.id,o]));for(const k in MEREK)wajah[k]=data.filter(o=>!o.b&&!o.nf&&o.m.length===1&&o.m[0]===k).sort((a,b)=>(b.n||0)-(a.n||0))[0];\n')
r('<option value="diskon">Turun harga</option>','<option value="diskon">Turun harga</option><option value="galeri">Contoh foto lengkap</option>')
r('(st.urut!=="diskon"||o.o)','(st.urut!=="diskon"||o.o)&&(st.urut!=="galeri"||o.g)')
r('+ikon(o.s))}<div class="data">','+ikon(o.s)+(o.g?`<span class="nfoto">${Number(o.g[1])} foto</span>`:""))}<div class="data">')
r('<div class="det">${foto(o,o.b?`<span class="lencana">${borong(o)}</span>`:"")}<div>','<div class="det"><div>${galeri(o)}</div><div>')
r('function detail(o){','''const potong=(g,i)=>{const n=Math.ceil(g[1]/4),b=Math.floor(i/4);return `background-image:url(galeri/${Number(g[0])}.jpg);background-size:400% ${n*100}%;background-position:${i%4/3*100}% ${n>1?b/(n-1)*100:0}%`};
function galeri(o){
 if(!o.g)return foto(o)+'<p class="kecil" style="text-align:center;margin-top:8px">Simulasi ini baru menyimpan 1 foto untuk lot ini.</p>';
 const n=o.g[1],urut=n>1?[n-1,...Array(n).keys(),0]:[0];
 return `<div class="gal" role="group" aria-label="Foto lot"><div class="rel" id="rel" tabindex="0">${urut.map((i,x)=>`<span class="foto" role="img" aria-label="Foto ${i+1} dari ${n}"${n>1&&(x===0||x===n+1)?' aria-hidden="true"':""} style="${potong(o.g,i)}"></span>`).join("")}</div>${n>1?`<button type="button" class="pn kr" data-g1="-1" aria-label="Foto sebelumnya">${ic("kiri")}</button><button type="button" class="pn kn" data-g1="1" aria-label="Foto berikutnya">${ic("kiri")}</button><span class="hal" id="hal">1 / ${n}</span>`:""}</div>`}
// foto terakhir disalin di depan dan foto pertama di belakang, lalu posisi dilompatkan tanpa terlihat
function pasangGaleri(n){const r=$("rel");if(!r||n<2)return;const L=()=>r.clientWidth,ke=(i,b)=>r.scrollTo({left:i*L(),behavior:b});let t;ke(1,"instant");
 const rapikan=()=>{const i=Math.round(r.scrollLeft/L());if(i===0)ke(n,"instant");else if(i===n+1)ke(1,"instant")};
 r.addEventListener("scroll",()=>{const i=Math.round(r.scrollLeft/L());$("hal").textContent=`${(i-1+n)%n+1} / ${n}`;clearTimeout(t);t=setTimeout(rapikan,120)},{passive:true});
 const maju=d=>{rapikan();ke(Math.round(r.scrollLeft/L())+d,matchMedia("(prefers-reduced-motion:reduce)").matches?"instant":"smooth")};
 $("det").querySelectorAll("[data-g1]").forEach(b=>b.addEventListener("click",()=>maju(+b.dataset.g1)));
 r.addEventListener("keydown",e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();maju(d)}})}
function detail(o){''')
r('$("lap").hidden=false;$("lap").scrollTop=0;','$("lap").hidden=false;$("lap").scrollTop=0;if(o.g)pasangGaleri(o.g[1]);')
r('<li>Favorit tersimpan','<li>Foto lengkap di halaman detail baru tersedia untuk 54 lot contoh. Pilih urutan "Contoh foto lengkap" untuk melihatnya.</li>\n      <li>Favorit tersimpan')
# ikon situs
def png(p):
    im=Image.open(p)
    if p.endswith('.ico'):im.size=max(im.info['sizes'])
    b=io.BytesIO();im.convert('RGBA').resize((64,64),Image.LANCZOS).save(b,'PNG',optimize=True);return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
I='../ikon/';ik={k:png(I+f) for k,f in dict(y='y.ico',m='mercari.png',p='Icon180x180.png').items()}
r('@@IK@@',json.dumps(ik));r('@@AT@@',json.load(open('raw.json'))['at'])
open(D+'index.html','w').write(h);print('ok',len(h))
