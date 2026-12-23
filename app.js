const KEY='asetIBS', WARNA={B:'#1f9d55',KB:'#e0a800',RB:'#d64541'};
// zona: [nama, x, y, lebar, tinggi]. Denah Administrasi masih sampel.
const RUANG={
  ibs:{nama:'Depo Farmasi IBS',luar:'',zona:[['Kulkas',520,40,220,140],['B3',320,1050,630,150],['Rak Obat',1150,40,620,190],['Rak BMHP',1810,40,150,870],['Meja Pelayanan',1360,1005,600,195]]},
  adm:{nama:'Administrasi (Farmasi Lt. 2)',zona:[['Meja Kerja 1',80,80,520,220],['Meja Kerja 2',700,80,520,220],['Lemari Arsip',1750,80,180,700],['Meja Printer',80,850,480,200],['Ruang Rapat Kecil',750,600,700,320]]}
};
RUANG.ibs.gedung=RUANG.adm.gedung='Instalasi Farmasi';
try{for(const [k,n,g] of JSON.parse(localStorage.getItem('asetRuang'))||[])RUANG[k]={nama:n,gedung:g,zona:[]}}catch(e){}
let aktif='ibs', ZONA=RUANG.ibs.zona;
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let aset=[], pilih=null, edit=null, posisi=null, pindah=false;
try{aset=JSON.parse(localStorage.getItem(KEY))||[]}catch(e){}

const LAMA={'Baik':'B','Perlu servis':'KB','Rusak':'RB'};
aset.forEach(a=>a.kondisi=LAMA[a.kondisi]||a.kondisi);
aset.forEach(a=>{a.ruang=a.ruang||'ibs';if(a.kategori==='Pendingin'||a.kategori==='Lainnya')a.kategori='Utilitas'});
const PERIODE=(d=>(d.getMonth()<6?'Januari - Juni ':'Juli - Desember ')+d.getFullYear())(new Date());
const cek=a=>a.periksa?.[PERIODE]?.hasil;
function simpan(){try{localStorage.setItem(KEY,JSON.stringify(aset))}catch(e){alert('Data tidak bisa disimpan di browser ini.')}}
function zonaDi(x,y){
  const z=ZONA.find(([,a,b,w,h])=>x>=a&&x<=a+w&&y>=b&&y<=b+h);
  return z?z[0]:aktif!=='ibs'?'Area tengah':(x<1000?'Ruang Kiri':'Ruang Pelayanan');
}
function denah(){
$('#sekat').style.display=aktif==='ibs'?'':'none';
$('#zona').innerHTML=ZONA.map(([n,x,y,w,h])=>{
  const tx=x+w/2, ty=y+h/2+15;
  const putar=h>w?` transform="rotate(-90 ${tx} ${ty-15})"`:'';
  return `<rect class="zona" x="${x}" y="${y}" width="${w}" height="${h}"/><text x="${tx}" y="${ty}"${putar}>${n}</text>`;
}).join('');
}

function gambar(){
  const q=$('#cari').value.toLowerCase();
  const ada=aset.filter(a=>a.ruang===aktif);
  $('#rekap').textContent=`Pemeriksaan ${PERIODE}: ${ada.filter(cek).length} dari ${ada.length} unit diperiksa.`;
  const hasil=aset.filter(a=>a.ruang===aktif&&(!$('#belum').checked||!cek(a))&&`${a.nama} ${a.kode} ${a.zona}`.toLowerCase().includes(q));
  $('#titik').innerHTML=hasil.map(a=>`<circle class="t ${a.id===pilih?'sel':''}" data-id="${a.id}" cx="${a.x}" cy="${a.y}" r="30" fill="${WARNA[a.kondisi]}"><title>${esc(a.nama)}</title></circle>`).join('');
  $('#daftar').innerHTML=hasil.map(a=>`<li tabindex="0" data-id="${a.id}" class="${a.id===pilih?'sel':''}"><i style="background:${WARNA[a.kondisi]}"></i>${esc(a.nama)} ${a.register?'#'+a.register:''}<br><small>${esc(a.zona)}, ${cek(a)||'belum diperiksa'}</small></li>`).join('')
    ||`<li>${aset.some(a=>a.ruang===aktif)?'Tidak ada barang yang cocok.':'Belum ada barang. Tap denah untuk menambah.'}</li>`;
  const a=aset.find(a=>a.id===pilih&&a.ruang===aktif);
  $('#detail').innerHTML=a?`<h3>${esc(a.nama)} ${a.register?'#'+a.register:''}</h3>${a.foto?`<img class="foto" src="${a.foto}" alt="Foto aset">`:''}<p>Kode: ${esc(a.kode)||'-'}<br>Kategori: ${esc(a.kategori)}<br>Merk / model: ${esc(a.merek)||'-'}<br>Tahun: ${esc(a.tahun)||'-'}<br>Kondisi: ${a.kondisi}<br>No. seri: ${esc(a.seri)||'-'}<br>Ukuran: ${esc(a.ukuran)||'-'}<br>Bahan: ${esc(a.bahan)||'-'}<br>Harga: ${a.harga?'Rp '+Number(a.harga).toLocaleString('id-ID'):'-'}<br>Keterangan: ${esc(a.ket)||'-'}<br>Lokasi: ${esc(a.zona)}</p>
    ${sisa(a)!==null?`<p>Kalibrasi berikutnya: ${jt(a).toLocaleDateString('id-ID')} <b style="color:${sisa(a)<0?'#f87171':sisa(a)<=30?'#facc15':'inherit'}">(${sisa(a)<0?'lewat '+(-sisa(a))+' hari':sisa(a)+' hari lagi'})</b></p>`:''}<p>Hasil pemeriksaan: <b>${cek(a)||'belum diperiksa'}</b></p>
    <div class="aksi">${['Ada','Tidak ada','Salah tempat'].map(h=>`<button data-h="${h}">${h}</button>`).join('')}
    <select id="kon" aria-label="Kondisi">${['B','KB','RB'].map(k=>`<option ${k===a.kondisi?'selected':''}>${k}</option>`).join('')}</select></div>
    <p class="aksi"></p><div class="aksi"><button data-a="edit">Ubah</button><button data-a="pindah">Pindahkan</button><button data-a="kal">Catat kalibrasi</button><button data-a="servis">Catat servis</button><button data-a="hapus">Hapus</button></div>
    ${a.riwayat.length?'<p>Riwayat pindah:<br>'+a.riwayat.map(r=>`<small>${r.tgl}: ${esc(r.dari)} ke ${esc(r.ke)}</small>`).join('<br>')+'</p>':''}`:'';
  $('#pesan').textContent=pindah?'Tap posisi baru di denah (Esc untuk batal).':'Tap zona atau area kosong di denah untuk menambah barang.';
}
function buka(a){
  edit=a; $('#form').reset();
  $('#judul').textContent=a?'Ubah barang':'Tambah barang di '+zonaDi(posisi.x,posisi.y);
  $('#form').elements.ruang.value=aktif;
  fotoBaru=null;
  $('#lj').hidden=!!a;
  if(a)for(const el of $('#form').elements)if(el.name&&el.name!=='jumlah'){if(el.type==='radio')el.checked=el.value===a[el.name];else el.value=a[el.name]??''}
  $('#dlg').close(); $('#dlg').show(); $('#dlg').scrollTop=0;
}
$('#denah').onclick=e=>{
  const id=e.target.dataset.id;
  if(id&&!pindah){pilih=+id;return gambar()}
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform($('#denah').getScreenCTM().inverse());
  if(p.x<20||p.x>1980||p.y<20||p.y>1220)return;
  posisi={x:Math.round(p.x),y:Math.round(p.y)};
  if(pindah){
    const a=aset.find(a=>a.id===pilih), ke=zonaDi(p.x,p.y);
    a.riwayat.push({tgl:new Date().toLocaleDateString('id-ID'),dari:a.zona,ke});
    Object.assign(a,posisi,{zona:ke}); pindah=false; simpan(); gambar();
  } else buka(null);
};
$('#form').onsubmit=()=>{
  const data=Object.fromEntries(new FormData($('#form')));
  if(fotoBaru)data.foto=fotoBaru;
  const n=Math.min(20,+data.jumlah||1); delete data.jumlah;
  if(edit){
    if(data.ruang!==edit.ruang){
      edit.riwayat.push({tgl:new Date().toLocaleDateString('id-ID'),dari:RUANG[edit.ruang].nama,ke:RUANG[data.ruang].nama});
      Object.assign(edit,{x:1000,y:500,zona:'Belum diatur'});
    }
    Object.assign(edit,data);
    if(data.ruang!==aktif)ganti(data.ruang);
  }
  else for(let i=0;i<n;i++){
    const reg=aset.filter(a=>a.ruang===data.ruang&&a.nama===data.nama&&a.kode===data.kode).reduce((m,a)=>Math.max(m,a.register||0),0)+1;
    const x=Math.min(1950,Math.max(50,posisi.x+(i%5)*(posisi.x>1600?-70:70))), y=Math.min(1190,posisi.y+Math.floor(i/5)*70);
    pilih=Date.now()+i;
    aset.push({id:pilih,...data,register:reg,x,y,zona:zonaDi(x,y),riwayat:[]});
  }
  simpan(); setTimeout(gambar);
};
$('#batal').onclick=()=>$('#dlg').close();
$('#daftar').onclick=e=>{const li=e.target.closest('li[data-id]');if(li){pilih=+li.dataset.id;pindah=false;gambar()}};
$('#daftar').onkeydown=e=>{if(e.key==='Enter')e.target.click()};
$('#detail').onclick=e=>{
  const aksi=e.target.dataset.a, a=aset.find(a=>a.id===pilih);
  const h=e.target.dataset.h;
  if(h){a.periksa={...a.periksa,[PERIODE]:{hasil:h,tgl:new Date().toLocaleDateString('id-ID'),kondisi:a.kondisi}};simpan();gambar()}
  if(aksi==='edit')buka(a);
  if(aksi==='kal'){a.kalibrasi_terakhir=new Date().toLocaleDateString('sv-SE');a.kalibrasi=[...(a.kalibrasi||[]),a.kalibrasi_terakhir];if(!+a.interval){const v=+prompt('Interval kalibrasi berikutnya (bulan):','12');if(v>0)a.interval=v}simpan();gambar()}
  if(aksi==='servis'){const ket=prompt('Pekerjaan servis:');if(ket){const biaya=+String(prompt('Biaya (Rp):','0')).replace(/\D/g,'')||0;a.servis=[...(a.servis||[]),{tgl:new Date().toLocaleDateString('id-ID'),ket,biaya}];simpan();gambar()}}
  if(aksi==='pindah'){pindah=true;gambar()}
  if(aksi==='hapus'&&confirm('Hapus '+a.nama+'?')){aset=aset.filter(x=>x!==a);pilih=null;simpan();gambar()}
};
$('#cari').oninput=$('#belum').onchange=gambar;
$('#detail').onchange=e=>{
  const a=aset.find(a=>a.id===pilih);
  if(e.target.id!=='kon')return;
  a.kondisi=e.target.value; if(cek(a))a.periksa[PERIODE].kondisi=a.kondisi; simpan();gambar();
};
const opsi=Object.entries(RUANG).map(([k,v])=>`<option value="${k}">${v.nama}</option>`).join('');
$('#ruang').innerHTML=$('#form').elements.ruang.innerHTML=opsi;
function ganti(k){aktif=k;ZONA=RUANG[k].zona;$('#ruang').value=k;pindah=false;denah();gambar()}
$('#ruang').onchange=e=>{pilih=null;ganti(e.target.value)};
function buatKIR(){
  const g={};
  for(const a of aset.filter(a=>a.ruang===aktif)){
    const k=JSON.stringify([a.nama,a.merek,a.kode,a.tahun,a.bahan,a.ukuran,a.harga,a.ket]);
    g[k]=g[k]||{...a,n:0,B:0,KB:0,RB:0,no:[]};
    g[k].n++; if(cek(a)&&cek(a)!=='Ada')g[k][cek(a)]=(g[k][cek(a)]||0)+1; g[k][a.kondisi]++; if(a.seri)g[k].no.push(a.seri);
  }
  const d=new Date();
  const kepala=['No','Nama barang / jenis','Merk / model','No. seri pabrik','Ukuran','Bahan','Tahun','Kode barang','Jumlah','Harga perolehan (Rp)','B','KB','RB','Keterangan'];
  const isi=Object.values(g).map((a,i)=>'<tr>'+[i+1,a.nama,a.merek,a.no.join(', '),a.ukuran,a.bahan,a.tahun,a.kode,a.n,a.harga?(a.harga*a.n).toLocaleString('id-ID'):'',a.B,a.KB,a.RB,[a.ket,...['Tidak ada','Salah tempat'].filter(h=>a[h]).map(h=>h+': '+a[h])].filter(Boolean).join('; ')].map(v=>`<td>${esc(v)||'-'}</td>`).join('')+'</tr>').join('');
  $('#kir').innerHTML=`<h2>KARTU INVENTARIS RUANGAN (KIR)</h2><p>Provinsi: Kalimantan Timur<br>Kabupaten: Kutai Kartanegara<br>SKPD: RSUD A.M. Parikesit<br>Unit: Farmasi<br>Ruangan: ${RUANG[aktif].nama}<br>Tahun anggaran: ${d.getMonth()<6?'Januari - Juni':'Juli - Desember'} ${d.getFullYear()}</p>
  <table><tr>${kepala.map(h=>`<th>${h}</th>`).join('')}</tr>${isi}</table>
  <div class="ttd">${['Mengetahui, Direktur','Kabag Aset dan Tata Laksana','Pengurus Barang','Penanggung Jawab'].map(j=>`<div>${j}<p>(............................)<br>NIP.</p></div>`).join('')}</div>`;
}
function dashboard(){
  const hitung=l=>({n:l.length,B:l.filter(a=>a.kondisi==='B').length,KB:l.filter(a=>a.kondisi==='KB').length,RB:l.filter(a=>a.kondisi==='RB').length,cek:l.filter(cek).length,hilang:l.filter(a=>cek(a)==='Tidak ada').length,salah:l.filter(a=>cek(a)==='Salah tempat').length});
  const baris=(nama,h,k)=>`<tr><td>${k?`<button data-r="${k}">${nama}</button>`:`<b>${nama}</b>`}</td><td>${h.n}</td><td>${h.B}</td><td>${h.KB}</td><td>${h.RB}</td><td><div class="bar">${['B','KB','RB'].map(c=>`<span style="width:${h.n?h[c]/h.n*100:0}%;background:${WARNA[c]}"></span>`).join('')}</div></td><td>${h.cek} / ${h.n}</td><td>${h.hilang}</td><td>${h.salah}</td></tr>`;
  const masalah=aset.filter(a=>a.kondisi!=='B'||cek(a)==='Tidak ada'||cek(a)==='Salah tempat');
  $('#dash').innerHTML=`<section class="tabel"><h3>Rekap kondisi per ruangan</h3><p>Pemeriksaan ${PERIODE}. Tap nama ruangan untuk membuka denahnya.</p>
  <table><tr>${['Ruangan','Total unit','B','KB','RB','Komposisi','Diperiksa','Tidak ada','Salah tempat'].map(t=>`<th>${t}</th>`).join('')}</tr>
  ${Object.entries(RUANG).map(([k,v])=>baris(v.nama,hitung(aset.filter(a=>a.ruang===k)),k)).join('')}${baris('Total',hitung(aset))}</table></section>
  <section class="tabel"><h3>Barang yang perlu ditindaklanjuti</h3>${masalah.length?`<table><tr><th>Barang</th><th>Ruangan</th><th>Kondisi</th><th>Pemeriksaan</th></tr>${masalah.map(a=>`<tr><td>${esc(a.nama)} ${a.register?'#'+a.register:''}</td><td>${RUANG[a.ruang].nama}</td><td>${a.kondisi}</td><td>${cek(a)||'belum diperiksa'}</td></tr>`).join('')}</table>`:'<p>Tidak ada barang bermasalah.</p>'}</section>`;
}
const jt=a=>{if(!a.kalibrasi_terakhir||!+a.interval)return null;const d=new Date(a.kalibrasi_terakhir+'T00:00');d.setMonth(d.getMonth()+ +a.interval);return d};
const sisa=a=>{const d=jt(a);return d?Math.ceil((d-new Date())/864e5):null};
const perlu=a=>{const k=sisa(a);return k!==null&&k<=30};
let per=PERIODE, masa=5;
const rp=n=>'Rp '+Math.round(n).toLocaleString('id-ID');
const tabel=(h,b)=>b.length?`<div style="overflow-x:auto"><table width="100%"><tr>${h.map(x=>`<th align="left">${x}</th>`).join('')}</tr>${b.map(l=>`<tr>${l.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</table></div>`:'<p>Belum ada data.</p>';
function laporan(){
  const periode=[...new Set([PERIODE,...aset.flatMap(a=>Object.keys(a.periksa||{}))])];
  const h=a=>a.periksa?.[per]?.hasil, n=v=>aset.filter(a=>h(a)===v).length, sudah=aset.filter(h).length;
  const tahun=new Date().getFullYear(), punya=aset.filter(a=>+a.harga&&+a.tahun);
  const harga=punya.reduce((t,a)=>t+ +a.harga,0), buku=punya.reduce((t,a)=>t+a.harga*(1-Math.min(masa,Math.max(0,tahun-a.tahun))/masa),0);
  const sv=aset.flatMap(a=>a.servis||[]), alkes=aset.filter(a=>a.kategori==='Alat Kesehatan'), mut=aset.reduce((t,a)=>t+a.riwayat.length,0);
  const jd=aset.filter(a=>jt(a)), lw=jd.filter(a=>sisa(a)<0).length, pc=jd.length?Math.round((jd.length-lw)/jd.length*1000)/10:0;
  $('#laporan').innerHTML=`<h2>Laporan dan kepatuhan</h2>
  <p class="aksi"><select id="per" aria-label="Periode">${periode.map(p=>`<option ${p===per?'selected':''}>${p}</option>`).join('')}</select><button id="xls" class="utama">Ekspor Excel (CSV)</button></p>
  <section><h3>1. Kepatuhan kalibrasi</h3><div class="donatrow"><div class="donat" style="background:conic-gradient(#2dd4bf 0 ${pc}%,#2f3d5c ${pc}% 100%)"></div><div><b style="font-size:26px">${jd.length?pc+'%':'-'}</b><br><small>terkalibrasi</small><br><b style="color:#fbbf24;font-size:22px">${lw}</b> <small>menunggu</small></div></div></section>
  <section><h3>2. Servis dan pemeliharaan</h3><p><b style="font-size:26px">${sv.length}</b> pekerjaan tercatat<br>Biaya: ${rp(sv.reduce((t,x)=>t+(+x.biaya||0),0))}</p></section>
  <section><h3>3. Inventarisasi alat kesehatan</h3><p><b style="font-size:26px">${alkes.length}</b> unit<br><small>${esc(alkes.slice(0,5).map(a=>a.nama).join(', '))||'Belum ada'}</small></p></section>
  <section><h3>4. Stok opname ${esc(per)}</h3><p>Selesai ${aset.length?Math.round(sudah/aset.length*100):0}% (${sudah} dari ${aset.length} unit)<br>Ada: ${n('Ada')}, tidak ada: ${n('Tidak ada')}, salah tempat: ${n('Salah tempat')}</p></section>
  <section><h3>5. Mutasi antar ruangan</h3><p><b style="font-size:26px">${mut}</b> mutasi tercatat</p></section>
  <section><h3>Perkiraan nilai buku</h3><label>Masa manfaat (tahun)<input id="masa" type="number" min="1" value="${masa}"></label><p>Harga perolehan: ${rp(harga)}<br>Penyusutan: ${rp(harga-buku)}<br>Nilai buku: ${rp(buku)}<br><small>Garis lurus tanpa nilai sisa, dari ${punya.length} unit yang punya harga dan tahun. Bukan angka resmi.</small></p></section>
  <details><summary>Rincian mutasi dan servis</summary>${tabel(['Tanggal','Barang','Dari','Ke'],aset.flatMap(a=>a.riwayat.map(x=>[x.tgl,a.nama,x.dari,x.ke])))}${tabel(['Tanggal','Barang','Pekerjaan','Biaya'],aset.flatMap(a=>(a.servis||[]).map(x=>[x.tgl,a.nama,x.ket,rp(x.biaya)])))}</details>
  <p class="aksi"><select id="rk" aria-label="Ruangan">${Object.entries(RUANG).map(([k,v])=>`<option value="${k}">${v.nama}</option>`).join('')}</select><button id="pdf" class="utama">Buat laporan KIR (PDF)</button></p>`;
  $('#per').onchange=e=>{per=e.target.value;laporan()};
  $('#masa').onchange=e=>{masa=Math.max(1,+e.target.value||5);laporan()};
  $('#pdf').onclick=()=>{pilih=null;ganti($('#rk').value);buatKIR();print()};
  $('#xls').onclick=()=>{
    const sel=v=>{let t=String(v??'');if(/^[=+\-@]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"'};
    const baris=[['Ruangan','Nama','Unit','Kode','Merk','No seri','Tahun','Harga','Kondisi','Pemeriksaan '+per],...aset.map(a=>[RUANG[a.ruang].nama,a.nama,a.register,a.kode,a.merek,a.seri,a.tahun,a.harga,a.kondisi,h(a)||'belum'])];
    const l=document.createElement('a');
    l.href=URL.createObjectURL(new Blob(['\ufeff'+baris.map(b=>b.map(sel).join(';')).join('\r\n')],{type:'text/csv'}));
    l.download='Laporan_Aset_'+per.replace(/\W+/g,'_')+'.csv'; l.click();
  };
}
function halaman(p){
  $('#dlg').close();
  if(p==='Dash'){dashboard();ringkas()}
  if(p==='Akun')akun();
  if(p==='Lokasi')lokasi();
  if(p==='Laporan')laporan();
  $('#laporan').hidden=p!=='Laporan'; $('#dash').hidden=p!=='Dash'; $('main').hidden=p!=='Denah'; $('#akun').hidden=p!=='Akun'; $('#lokasi').hidden=p!=='Lokasi';
  for(const n of ['Dash','Denah','Laporan','Akun','Lokasi'])$('#m'+n).className=n===p?'on':'';
}
function menu(d){halaman(d?'Dash':'Denah')}
$('#mDash').onclick=()=>menu(true);
$('#mDenah').onclick=()=>menu(false);
$('#dash').onclick=e=>{const k=e.target.dataset.r;if(k){pilih=null;ganti(k);menu(false)}};
$('#cetak').onclick=()=>{buatKIR();print()};
addEventListener('beforeprint',buatKIR);
addEventListener('keydown',e=>{if(e.key==='Escape')$('#dlg').close();if(e.key==='Escape'&&pindah){pindah=false;gambar()}});
let fotoBaru=null, user=[];
try{user=JSON.parse(localStorage.getItem('asetUser'))||[]}catch(e){}
const tulis=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){alert('Data tidak bisa disimpan.')}};
const bersih=t=>String(t).replace(/[<>&"]/g,'').trim();
$('#foto').onchange=async e=>{
  const f=e.target.files[0]; if(!f)return;
  const img=await createImageBitmap(f), k=Math.min(1,400/Math.max(img.width,img.height)), c=document.createElement('canvas');
  c.width=img.width*k; c.height=img.height*k; c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  fotoBaru=c.toDataURL('image/jpeg',.7);
};
function ringkas(){
  const j=f=>aset.filter(f).length, nilai=aset.reduce((t,a)=>t+(+a.harga||0),0);
  const kat=[['Alat Kesehatan','#3b82f6'],['Elektronik','#14b8a6'],['Mebel','#f59e0b'],['Utilitas','#94a3b8']];
  let p=0; const iris=kat.map(([k,c])=>{const d=p;p+=aset.length?j(a=>a.kategori===k)/aset.length*100:0;return `${c} ${d}% ${p}%`});
  const log=aset.flatMap(a=>[...a.riwayat.map(x=>[x.tgl,`${a.nama} pindah ke ${x.ke}`]),...Object.values(a.periksa||{}).map(x=>[x.tgl,`${a.nama} diperiksa: ${x.hasil}`])]);
  const urut=t=>t.split('/').reverse().map(v=>v.padStart(2,'0')).join('');
  log.sort((a,b)=>urut(b[0]).localeCompare(urut(a[0])));
  const jatuh=aset.filter(perlu).sort((a,b)=>sisa(a)-sisa(b)), rusak=aset.filter(a=>a.kondisi==='RB');
  const nm=a=>esc(a.nama)+(a.register?' #'+a.register:'');
  $('#dash').insertAdjacentHTML('afterbegin',`<section class="kpi"><div><small>Total aset</small><b>${aset.length}</b></div><div class="k-ok"><small>Laik pakai</small><b style="color:#2dd4bf">${j(a=>a.kondisi==='B')}</b></div><div class="k-warn"><small>Butuh kalibrasi</small><b style="color:#fbbf24">${j(perlu)}</b></div><div class="k-bad"><small>Alat rusak</small><b style="color:#f87171">${j(a=>a.kondisi==='RB')}</b></div><div style="grid-column:1/-1"><small>Total nilai perolehan</small><b>${rp(nilai)}</b></div></section>
  <section><h3>Kategori aset</h3><div class="donatrow"><div class="donat" style="background:${aset.length?`conic-gradient(${iris})`:'#2f3d5c'}"></div><div class="leg">${kat.map(([k,c])=>`<p><span><i style="background:${c}"></i>${k}</span><b>${aset.length?Math.round(j(a=>a.kategori===k)/aset.length*100):0}%</b></p>`).join('')}</div></div></section>
  <div class="alert"><small>Jatuh tempo kalibrasi (H-30)</small><br><b>${jatuh.length} alat perlu kalibrasi</b>${jatuh.slice(0,5).map(a=>`<p>${nm(a)}<br><small>${sisa(a)<0?'lewat '+(-sisa(a))+' hari':sisa(a)+' hari lagi'}</small></p>`).join('')}</div>
  <section><h3>Tiket kerusakan</h3>${rusak.map(a=>`<p>${nm(a)}<br><small>${esc(RUANG[a.ruang].nama)}, rusak berat</small></p>`).join('')||'<p>Tidak ada alat rusak berat.</p>'}</section>
  <section><h3>Aktivitas terkini</h3>${log.slice(0,5).map(x=>`<p>${esc(x[1])}<br><small>${x[0]}</small></p>`).join('')||'<p>Belum ada aktivitas.</p>'}</section>`);
}
function akun(){
  const WR={Admin:'#60a5fa',Petugas:'#2dd4bf',Teknisi:'#fbbf24',Auditor:'#c4b5fd'};
  $('#akun').innerHTML=`<h2>Manajer akun dan petugas</h2><input id="qa" placeholder="Cari petugas atau peran">
  <section><form id="fu" class="aksi"><input name="n" placeholder="Nama petugas" required><input name="j" placeholder="Jabatan, mis. Teknisi Elektromedis"><select name="p"><option>Admin</option><option>Petugas</option><option>Teknisi</option><option>Auditor</option></select><button class="utama">+ Tambah petugas</button></form></section>
  ${user.map((u,i)=>`<section class="org" data-cari="${esc((u.n+' '+(u.j||'')+' '+u.p).toLowerCase())}"><span class="ava">${esc((u.n.trim()[0]||'?').toUpperCase())}</span><div style="flex:1"><b>${esc(u.n)}</b><br><small>${esc(u.j||u.p)}</small><br><span class="badge" style="color:${WR[u.p]};border-color:${WR[u.p]}">${u.p}${u.aktif?'':', nonaktif'}</span></div><div class="aksi"><button class="ikon" data-e="${i}" title="Ubah" aria-label="Ubah">✎</button><button class="ikon" data-t="${i}" title="${u.aktif?'Nonaktifkan':'Aktifkan'}" aria-label="Ubah status">⛔</button><button class="ikon" data-x="${i}" title="Hapus" aria-label="Hapus">✕</button></div></section>`).join('')||'<p>Belum ada petugas.</p>'}<small>Daftar simulasi. Belum ada login atau pembatasan akses.</small>`;
  $('#fu').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);user.push({n:bersih(f.get('n')),j:bersih(f.get('j')),p:f.get('p'),aktif:true});tulis('asetUser',user);akun()};
  $('#qa').oninput=e=>{const q=e.target.value.toLowerCase();document.querySelectorAll('#akun .org').forEach(s=>s.hidden=!s.dataset.cari.includes(q))};
}
$('#akun').onclick=e=>{const d=e.target.closest('button')?.dataset||{}, {t,x,e:ed}=d;
  if(t)user[t].aktif=!user[t].aktif;
  else if(ed){const u=user[ed],n=prompt('Nama:',u.n);if(!n)return;u.n=bersih(n);u.j=bersih(prompt('Jabatan:',u.j||'')||'')}
  else if(x&&confirm('Hapus petugas ini?'))user.splice(x,1); else return;
  tulis('asetUser',user);akun()};
function lokasi(){
  const gd={}; for(const [k,v] of Object.entries(RUANG))(gd[v.gedung||'Lainnya']??=[]).push([k,v]);
  const mini=`<svg viewBox="0 0 2000 1450" style="width:100%;cursor:default;background:#fff;border-radius:8px">${ZONA.map(([n,x,y,w,h])=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fbe3cc" stroke="#d98a45" stroke-width="6"/>`).join('')}${aset.filter(a=>a.ruang===aktif).map(a=>`<circle cx="${a.x}" cy="${a.y}" r="34" fill="${WARNA[a.kondisi]}"/>`).join('')}</svg>`;
  $('#lokasi').innerHTML=`<h2>Manajer lokasi dan ruangan</h2><input id="ql" placeholder="Filter gedung atau ruangan">
  ${Object.entries(gd).map(([g,l])=>`<section class="gd" data-cari="${esc((g+' '+l.map(x=>x[1].nama).join(' ')).toLowerCase())}"><b>${esc(g)}</b> <small>${l.reduce((t,[k])=>t+aset.filter(a=>a.ruang===k).length,0)} aset</small><div class="pohon">${l.map(([k,v])=>{const m=aset.filter(a=>a.ruang===k),b=m.length?m.filter(a=>a.kondisi==='B').length/m.length*100:0;return `<div class="baris" data-r="${k}" role="button" tabindex="0"><div><b>${esc(v.nama)}</b><br><small>${m.length} aset, ${Math.round(b)}% baik</small><div class="bar"><span style="width:${b}%;background:#10b981"></span></div></div><span>›</span></div>`}).join('')}</div></section>`).join('')}
  <button id="kirb" class="utama">Cetak Kartu Inventaris Ruangan (KIR): ${esc(RUANG[aktif].nama)}</button>
  <section><h3>Peta ruangan</h3>${mini}</section>
  <form id="fr" class="aksi"><input name="n" placeholder="Nama ruangan" required><input name="g" placeholder="Gedung / instalasi" required><button class="utama">+ Tambah gedung / ruangan</button></form>`;
  $('#ql').oninput=e=>{const q=e.target.value.toLowerCase();document.querySelectorAll('#lokasi .gd').forEach(s=>s.hidden=!s.dataset.cari.includes(q))};
  $('#kirb').onclick=()=>{buatKIR();print()};
  $('#fr').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target),n=bersih(f.get('n')),g=bersih(f.get('g'));if(!n||!g)return;
    RUANG['r'+Date.now()]={nama:n,gedung:g,zona:[]};
    tulis('asetRuang',Object.entries(RUANG).filter(([k])=>k[0]==='r').map(([k,v])=>[k,v.nama,v.gedung]));
    isiOpsi();lokasi()};
}
$('#lokasi').onclick=e=>{const k=e.target.closest('[data-r]')?.dataset.r;if(k){pilih=null;ganti(k);halaman('Denah')}};
function isiOpsi(){$('#ruang').innerHTML=$('#form').elements.ruang.innerHTML=Object.entries(RUANG).map(([k,v])=>`<option value="${k}">${v.nama}</option>`).join('');$('#ruang').value=aktif}
isiOpsi();
for(const n of ['Laporan','Akun','Lokasi'])$('#m'+n).onclick=()=>halaman(n);
$('#mInput').onclick=()=>{halaman('Denah');pindah=false;posisi={x:1000,y:620};buka(null)};
denah();gambar();halaman('Dash');


// Data contoh untuk mencoba semua fitur tanpa database. Semua data diberi tanda contoh:true,
// sehingga tombol "Data contoh" bisa menghapusnya tanpa menyentuh data asli.
function buatDataContoh(){
  const iso=h=>h.toLocaleDateString('sv-SE');
  // tanggal kalibrasi terakhir agar jatuh tempo tepat 'sisaHari' hari dari sekarang
  const kal=(sisaHari,bulan)=>{const d=new Date();d.setDate(d.getDate()+sisaHari);d.setMonth(d.getMonth()-bulan);return iso(d)};
  const hari=n=>{const d=new Date();d.setDate(d.getDate()-n);return d.toLocaleDateString('id-ID')};
  // [ruang, nama, kategori, merek, tahun, harga, kondisi, zona, [posisi x,y,...], opsi]
  const baris=[
    ['ibs','Kulkas Obat','Alat Kesehatan','Haier',2021,15000000,'B','Kulkas',[630,110],{seri:'HK-2021-0187',akl:'AKL 20401234',interval:12,kal:kal(10,12),periksa:'Ada'}],
    ['ibs','Termometer Kulkas','Alat Kesehatan','Thermo',2022,450000,'KB','Kulkas',[560,150],{interval:6,kal:kal(-21,6),periksa:'Ada'}],
    ['ibs','Lemari B3','Mebel','Custom',2018,3500000,'B','B3',[640,1120],{periksa:'Ada'}],
    ['ibs','Rak Obat','Mebel','Custom',2018,3500000,'B','Rak Obat',[1300,140,1600,140],{kondisi2:['B','KB'],periksa:'Ada'}],
    ['ibs','Rak BMHP','Mebel','Custom',2017,3000000,'RB','Rak BMHP',[1885,400],{ket:'Rangka berkarat',servis:[[hari(40),'Pengelasan rangka',250000]]}],
    ['ibs','Komputer Pelayanan','Elektronik','Lenovo AIO',2020,8500000,'B','Meja Pelayanan',[1500,1100,1800,1100],{periksa:['Ada','Salah tempat']}],
    ['ibs','Printer Label','Elektronik','Epson',2023,2680000,'KB','Meja Pelayanan',[1650,1150],{periksa:'Tidak ada'}],
    ['ibs','AC Panasonic 1 PK','Utilitas','Panasonic',2019,6000000,'B','Ruang Kiri',[300,600],{servis:[[hari(30),'Cuci AC dan cek freon',150000]]}],
    ['ibs','AC Panasonic 1 PK','Utilitas','Panasonic',2019,6000000,'B','Ruang Pelayanan',[1400,500],{servis:[[hari(95),'Ganti kapasitor',350000]],periksa:'Ada'}],
    ['adm','Meja Kerja Kayu','Mebel','Custom',2015,4000000,'B','Meja Kerja 1',[250,190,900,190],{ket:['','Hibah'],periksa:'Ada'}],
    ['adm','Kursi Besi/Metal','Mebel','Informa',2022,543888,'B','Ruang Rapat Kecil',[900,700,1100,700,900,820,1100,820],{kondisi2:['B','B','KB','B'],periksa:'Ada'}],
    ['adm','Kursi Putar Eselon','Mebel','Donati',2013,454102,'B','Meja Kerja 1',[300,260,950,260,1100,260],{kondisi2:['B','KB','RB']}],
    ['adm','PC All In One','Elektronik','Asus',2020,10055000,'B','Meja Kerja 1',[350,150,1000,150],{periksa:['Ada','Tidak ada']}],
    ['adm','Printer','Elektronik','Epson',2024,15620000,'B','Meja Printer',[300,950],{seri:'EP-017-230629',periksa:'Ada'}],
    ['adm','Scanner','Elektronik','Epson DS-770 II',2024,15000000,'B','Meja Printer',[450,950],{riwayat:[[hari(20),'Depo Farmasi IBS','Administrasi (Farmasi Lt. 2)']],periksa:'Salah tempat'}],
    ['adm','Jam Dinding','Mebel','Quartz',2015,191400,'B','Area tengah',[1000,500],{}],
    ['adm','AC Panasonic','Utilitas','Panasonic',2019,8469212,'B','Area tengah',[1500,400],{servis:[[hari(60),'Cuci AC',150000],[hari(10),'Isi freon',400000]],periksa:'Ada'}]
  ];
  const baru=[]; let id=Date.now();
  for(const [ruang,nama,kategori,merek,tahun,harga,kond,zona,pos,o] of baris){
    const jml=pos.length/2;
    for(let i=0;i<jml;i++){
      const pick=v=>Array.isArray(v)?v[i]:v;
      const a={id:id++,contoh:true,ruang,nama,kategori,merek,tahun,harga,kondisi:(o.kondisi2||[])[i]||kond,kode:'CTH-'+String(baru.length+1).padStart(3,'0'),
        x:pos[i*2],y:pos[i*2+1],zona,register:baru.filter(b=>b.ruang===ruang&&b.nama===nama).length+1,riwayat:[],kepemilikan:'Milik RS',
        seri:i===0?(o.seri||''):'',akl:i===0?(o.akl||''):'',ket:pick(o.ket)||'',interval:o.interval||'',kalibrasi_terakhir:o.kal||''};
      if(o.kal)a.kalibrasi=[o.kal];
      for(const [tgl,dari,ke] of o.riwayat||[])a.riwayat.push({tgl,dari,ke});
      if(o.servis&&i===0)a.servis=o.servis.map(([tgl,ket,biaya])=>({tgl,ket,biaya}));
      const h=pick(o.periksa); if(h)a.periksa={[PERIODE]:{hasil:h,tgl:hari(2),kondisi:a.kondisi}};
      baru.push(a);
    }
  }
  return baru;
}
function isiDataContoh(){
  aset.push(...buatDataContoh());
  user.push(...[['Admin Contoh','Admin','Kepala Instalasi Farmasi'],['Petugas Depo','Petugas','Staf Depo IBS'],['Teknisi IPSRS','Teknisi','Teknisi Sarana dan AC'],['Auditor Mutu','Auditor','Tim Mutu dan Akreditasi']].map(([n,p,j])=>({n,p,j,aktif:true,contoh:true})));
  simpan(); tulis('asetUser',user); pilih=null; denah(); gambar(); halaman('Dash');
}
function hapusDataContoh(){
  aset=aset.filter(a=>!a.contoh); user=user.filter(u=>!u.contoh);
  simpan(); tulis('asetUser',user); pilih=null; denah(); gambar(); halaman('Dash');
}
$('#contoh').onclick=()=>{
  const ada=aset.some(a=>a.contoh)||user.some(u=>u.contoh);
  if(ada){if(confirm('Hapus semua data contoh? Data asli tidak ikut terhapus.'))hapusDataContoh()}
  else if(confirm('Isi data contoh? Data yang sudah ada tetap aman, dan data contoh bisa dihapus kapan saja.'))isiDataContoh();
};