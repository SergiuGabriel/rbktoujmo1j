let ME=null;
{
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const fd=(s,sep='.')=>{if(!s)return '';const [y,m,d]=s.split('-');return d+sep+m+sep+y};
const num=s=>{const n=parseFloat(String(s??'').replace(/\s/g,'').replace(/\.(?=\d{3}(\D|$))/g,'').replace(',','.'));return isNaN(n)?0:n};
const m2=n=>n.toFixed(2);
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const PK=['MOVIE','SHORTMOVIE','AFTER WEDDING','EXTRA VIDEOGRAF','4K UPGRADE','CIVILA IN ALTA ZI','5 REELS','MATERIAL BRUT','SAME DAY EDIT','NON DISCLOSURE AGREEMENT'];
const DEFSET={den:'',cif:'',reg:'',adresa:'',judet:'',iban:'',banca:'',email:'',repr:'',intocmit:'',serie:'FCT',lastNr:0,sig:'',sigC:true,sigF:false,sp:{},pachete:[],modele:[],ft:{},ov:{},fmod:[],fLast:''};
let SET={...DEFSET};
const blank=()=>({id:uid('c'),tip:'nunta',ctip:'pf',c:{},dataC:today(),dataE:'',pret:'',moneda:'EURO',smDet:'creație a 2 videoclipuri pentru social media',amDet:'',tabel:true,doarBif:false,pk:OWN()?PK.map(n=>({n,on:false,v:'✓'})):[],invs:[],cDl:0,ov:JSON.parse(JSON.stringify(SET.ov||{}))});
let S=blank(), view='work', doc='c', clients=[], bnr=null;

const get=(o,p)=>p.split('.').reduce((a,k)=>a?.[k],o);
const put=(o,p,v)=>{const ks=p.split('.');let a=o;ks.slice(0,-1).forEach(k=>a=a[k]??={});a[ks.at(-1)]=v};
function say(t,bad){const m=$('msg');m.textContent=t;m.style.color=bad?'var(--err)':'var(--ok)';m.style.padding=t?'10px 24px 0':'0 24px';clearTimeout(say.t);if(t)say.t=setTimeout(()=>say(''),7000)}
const cur=()=>S.invs.find(i=>i.id===doc)||null;
const who=()=>(S.ctip==='pf'?S.c.nume:S.c.den)||'';

/* ---------- facturi: valori calculate ---------- */
const TIP={integral:'Factură integrală',avans:'Factură de avans',final:'Factură finală (cu stornare avans)',rest:'Factură rest de plată'};
const PRE={integral:'Prestare servicii Video',avans:'Avans prestare servicii Video',final:'Prestare servicii Video',rest:'Rest de plată prestare servicii Video'};
function clientFromContract(){const c=S.c;return S.ctip==='pf'?{nume:c.nume||'',id:c.cnp||'',reg:'',adresa:c.adresa||''}:{nume:c.den||'',id:c.cif||'',reg:c.reg||'',adresa:c.sediu||'',iban:c.iban||'',banca:c.banca||''}}
function invSuma(f){if(String(f.suma??'').trim()!=='')return num(f.suma);const p=num(S.pret);if(f.tip==='avans')return 0;
  if(f.tip==='rest')return Math.max(0,p-S.invs.filter(x=>x.tip==='avans').reduce((a,x)=>a+invSuma(x),0));return p}
const invNr=f=>f.nr||String((+SET.lastNr||0)+1);
const invSerie=f=>f.emis?(f.serie||SET.serie):SET.serie;
const invData=f=>f.data||today();
function invLines(f){const price=invSuma(f)*(S.moneda==='EURO'?num(f.curs):1)/(1+cota(f)/100);
  let d=PRE[f.tip]+' conform contractului din data de '+fd(S.dataC);
  if(f.pkDesc){const on=S.pk.filter(x=>x.on).map(x=>x.n);if(on.length)d+=' ('+on.join(', ')+')'}
  const L=[{d,um:'BUC',q:'1',p:price?m2(price):''}];
  // factura finală: valoarea întreagă, apoi câte un rând negativ pentru fiecare avans emis (la valoarea în lei de pe factura de avans)
  if(f.tip==='final')for(const a of S.invs.filter(x=>x.tip==='avans'&&x.emis))
    L.push({d:'Stornare avans factura '+(a.serie||SET.serie)+a.nr+' din '+fd(a.data,'.'),um:'BUC',q:'-1',p:m2(invNet(a))});
  return L}
function sync(){if(!S.cDl&&!S.dataCman&&S.dataC!==today())S.dataC=today();for(const f of S.invs){if(f.emis)continue;if(!f.clEd)f.fc=clientFromContract();if(!f.lnEd)f.ln=invLines(f)}}
function newInv(tip){const f={id:uid('f'),model:SET.fLast||fmods()[0].id,tip,nr:'',data:'',serie:'',emis:false,suma:'',curs:bnr?.curs||'',pkDesc:false,ln:[],lnEd:false,fc:{},clEd:false};S.invs.push(f);doc=f.id;render(true);
  if(S.moneda==='EURO')getBnr(true);goTo(tip==='avans'?'f_suma':'f_nr')}

/* ---------- verificări ---------- */
function cnpOk(s){s=String(s).replace(/\s/g,'');if(!/^\d{13}$/.test(s))return false;const w='279146358279';let t=0;for(let i=0;i<12;i++)t+=s[i]*w[i];let c=t%11;if(c===10)c=1;return c===+s[12]}
function issues(){const L=[],c=S.c,add=(m,go)=>L.push({m,go});
  if(!SET.den||!SET.cif)add('Lipsesc datele firmei tale (Setări)','s_den');
  if(doc==='c'){
    if(S.ctip==='pf'){if(!c.nume)add('Lipsește numele clientului','c_nume');
      if(!c.cnp)add('Lipsește CNP-ul','c_cnp');else if(!cnpOk(c.cnp))add('CNP-ul pare greșit','c_cnp');
      if(!c.adresa)add('Lipsește domiciliul','c_adresa');if(!c.tel)add('Lipsește telefonul','c_tel')}
    else{if(!c.den)add('Lipsește denumirea firmei','c_den');if(!c.cif)add('Lipsește CIF-ul','c_cif');else if(!cuiOk(c.cif))add('CIF-ul pare greșit','c_cif');if(c.reg&&!regOk(c.reg))add('Nr. Reg. Com. pare greșit','c_reg');if(ANAFD[cuiN(c.cif)]?.dif?.length)add('Datele firmei diferă de ANAF','anafC');if(!c.sediu)add('Lipsește sediul social','c_sediu')}
    if(baseOf()==='nunta'&&!S.dataE)add('Lipsește data evenimentului','dataE');
    if(baseOf()==='after'&&!S.amDet)add('Lipsește ce se promovează (ex. Goat Rally)','amDet');
    if(!num(S.pret))add('Lipsește prețul','pret');
    if(S.tabel&&!S.pk.some(x=>x.on&&x.n))add('Niciun serviciu bifat în pachet','pkBody');
  }else{const f=cur();if(!f)return L;const fc=f.fc||{};
    if(!fc.nume)add('Lipsește numele clientului pe factură','fc_nume');
    if(!fc.id)add('Lipsește CNP-ul / CIF-ul pe factură','fc_id');
    if(!fc.adresa)add('Lipsește adresa clientului pe factură','fc_adresa');
    if(S.moneda==='EURO'&&!f.lnEd){const k=num(f.curs);if(!k)add('Lipsește cursul EUR → RON','curs');else if(k<3||k>10)add('Cursul EUR → RON pare greșit','curs')}
    if(f.tip==='final'&&!f.emis){const na=S.invs.filter(x=>x.tip==='avans'&&!x.emis).length;if(na)add('Ai '+(na>1?na+' facturi de avans neemise':'o factură de avans neemisă')+': descarc-o întâi, ca să apară la stornare','f_nr')}
    if(f.tip==='avans'&&!f.lnEd&&!invSuma(f))add('Lipsește suma avansului','f_suma');
    else if(!(invTotal(f)>0))add('Totalul facturii este 0','ln0p');
    const key=invSerie(f)+invNr(f);let dup='';
    for(const x of S.invs)if(x!==f&&x.emis&&invSerie(x)+x.nr===key)dup=who()||'acest client';
    for(const cl of clients)if(cl.id!==S.id)for(const x of cl.invs||[])if(x.emis&&(x.serie||SET.serie)+x.nr===key)dup=cl.nume;
    if(dup)add('Numărul '+key+' a mai fost folosit ('+dup+')','f_nr');
  }
  return L}
function showWarn(L){const w=$('warn');w.textContent='';w.classList.remove('hide');
  const t=document.createElement('strong');t.textContent=doc==='c'?'Contractul nu e complet:':'Factura nu e completă:';
  const ul=document.createElement('ul');
  for(const i of L){const li=document.createElement('li'),b=document.createElement('button');b.textContent=i.m;b.onclick=()=>goTo(i.go);li.append(b);ul.append(li)}
  const r=document.createElement('div');r.className='row';
  const a=document.createElement('button');a.className='sm';a.textContent='Descarcă oricum';a.onclick=()=>{hideWarn();download(true)};
  const x=document.createElement('button');x.className='sm';x.textContent='Închide';x.onclick=hideWarn;
  r.append(a,x);w.append(t,ul,r)}
function hideWarn(){$('warn').classList.add('hide')}

/* ---------- contract ---------- */
let TOK=false;const TK={amDet:'eveniment',dataC:'data contract',dataE:'data eveniment',smDet:'detalii',c_nume:'nume',c_den:'nume',pret:'pret'};
const V=(s,go)=>TOK?(TK[go]?'{'+TK[go]+'}':esc(s)):V0(s,go);
const PR=()=>TOK?'{pret}':`${V0(S.pret,'pret')} ${esc(S.moneda)}`;
const V0=(s,go)=>`<span class="v"${go?` data-go="${go}" title="Clic pentru a modifica"`:''}>${esc(s)||'..........'}</span>`;
const B=t=>`<p>- ${t}</p>`;
function party(){const c=S.c;if(TOK)return '{client}';
  if(S.ctip==='pf')return `${V(c.nume,'c_nume')}, CNP ${V(c.cnp,'c_cnp')}${c.ci?', posesor al CI seria și nr. '+V(c.ci,'c_ci'):''}, domiciliat în ${V(c.adresa,'c_adresa')}, nr. Tel. ${V(c.tel,'c_tel')}${c.email?', e-mail '+V(c.email,'c_email'):''}`;
  return `${V(c.den,'c_den')} cu sediul social în ${V(c.sediu,'c_sediu')}, Cod Înregistrare Fiscală ${V(c.cif,'c_cif')}${c.reg?', Nr. Reg. Com. '+V(c.reg,'c_reg'):''}${c.iban?', având contul Nr. IBAN: '+V(c.iban,'c_iban')+(c.banca?', deschis la '+V(c.banca,'c_banca'):''):''}${c.repr?', reprezentată de '+V(c.repr,'c_repr')+', cu funcția de '+V(c.func||'administrator','c_func'):''}${c.tel?', nr. Tel. '+V(c.tel,'c_ftel'):''}${c.email?', e-mail '+V(c.email,'c_femail'):''}`}
const P=(s,go)=>`<span data-go="${go}">${esc(s)}</span>`;
function prest(){if(TOK)return '{prestator}';return `${P(SET.den,'s_den')} cu sediul social în ${P(SET.judet,'s_judet')}, Cod Înregistrare Fiscală ${P(SET.cif,'s_cif')}${SET.reg?', Nr. Reg. Com. '+P(SET.reg,'s_reg'):''}, având contul Nr. IBAN: ${P(SET.iban,'s_iban')}, deschis la ${P(SET.banca,'s_banca')}, reprezentată de ${P(SET.repr,'s_repr')}, cu funcția de administrator, în calitate de PRESTATOR.`}
function pkTable(){if(!S.tabel)return '<h3 hidden></h3><table hidden></table>';const rows=S.pk.filter(x=>x.n&&(!S.doarBif||x.on));
  return `<h3>VI. PACHETUL INCLUDE</h3><table class="pk"><tbody>${rows.map(x=>`<tr data-go="pk:${S.pk.indexOf(x)}" title="Clic pentru a modifica"><td style="width:250px">${esc(x.n)}</td><td style="width:90px;text-align:center">${x.on?V(x.v,'pk:'+S.pk.indexOf(x)):''}</td></tr>`).join('')}</tbody></table>`}
const COMMON_VIII=`<h3>VIII. CLAUZA PENALĂ</h3>${B('În cazul neîndeplinirii în termenul şi în condiţiile convenite a obligaţiilor contractuale, părţile îşi datorează penalităţile de întârziere în cuantum de 0,05%/zi.')}${B('În cazul rezilierii contractului suma plătită în avans pentru prestație se restituie beneficiarului dacă rezilierea este cerută de prestator.')}${B('În cazul rezilierii contractului suma platita in avans pentru prestatie NU se va restitui beneficiarului daca rezilierea este ceruta de beneficiar, indiferent de motivele invocate, exceptand clauza de forta majora.')}${B('Beneficiarul se obligă să asigure securitatea prestatorului pe tot parcursul evenimentelor și se obligă la plata integrală a daunelor cauzate de eventuala acțiune rău-voitoare sau accidentale a unor terțe persoane participante la evenimentele pentru care s-a solicitat filmarea.')}`;
const COMMON_X=`<h3>X. FORŢA MAJORĂ</h3>${B('Forţa majoră apără de răspundere partea care o invocă. Prin caz de forţă majoră se înţeleg împrejurările neprevăzute şi inevitabile pentru una dintre părţi, incluzând dar nelimitându-se la: accident, rănire, boală, incendiu, furt, urgenţă familială (rudele de gradul întâi şi doi) sau orice act sau situaţie dincolo de controlul părţilor, recunoscut de lege ca fiind un caz de forţă majoră.')}${B('Partea care invocă forţa majoră va comunica în scris celeilalte părţi dovada intervenirii cazului de forţă majoră. În cazul în care prestatorul nu realizează din vina sa imaginile care fac obiectul acestui contract, el este responsabil în faţa beneficiarului numai pentru sumele plătite de către acesta, neintrând în discuţie orice cheltuieli făcute între timp de către prestator.')}`;
const COMMON_XII=`<h3>XII. DISPOZIŢII FINALE</h3>${B('Prezentul contract se completează de drept cu prevederile legii Nr. 8/1996 privind drepturile de autor şi drepturile conexe.')}${B('Modificarea prezentului contract se face numai printr-un act adiţional semnat de ambele părţi contractante, de asemenea pe contract nu există cuvinte tăiate/șterse. Prin semnarea acestui contract, atât prestatorul cât şi beneficiarul se obligă să îl respecte întocmai.')}${B('Prezentul contract a fost încheiat în limba română în două exemplare, cate unul pentru fiecare parte.')}`;
const VII3=B('Materialele rezultate se vizualizează la calitate maximă pe un monitor/televizor calibrat ca luminozitate şi culoare. Materialele pot apărea în mod diferit pe monitoare / televizoare diferite în funcție de capabilitatile tehnice ale acestora.')+B('Beneficiarul nu poate cere prestatorului efecte speciale ce depasesc posibilitatile oferite de aparatura si softurile detinute de acesta.')+B('Beneficiarul este responsabil să-şi facă copii de siguranţă ale materialelor primite. Prestatorul arhivează materialele şi poate furniza copii ulterior, dar nu garantează păstrarea materialelor pe o perioadă nedeterminată.');
const sig=()=>`<div class="sig"><div><b>PRESTATOR,</b><br>${esc(SET.den)}<br>${esc(SET.repr.toUpperCase())}</div><div style="text-align:right"><b>BENEFICIAR,</b><br><br></div></div>`;

function contractNunta(){const pr=PR();return `
<h1>CONTRACT PRESTARE SERVICII</h1><p class="c">încheiat astăzi ${V(fd(S.dataC),'dataC')}</p>
<h3>I. PĂRŢILE CONTRACTANTE</h3>
<p>1. ${party()} în calitate de BENEFICIAR, şi</p><p>2. ${prest()}</p>
<h3>II. OBIECTUL CONTRACTULUI</h3>${B('Servicii video, adica realizarea materialelor video pentru evenimentul din data de '+V(fd(S.dataE),'dataE'))}
<h3>III. VALOAREA CONTRACTUALĂ</h3>${B('Beneficiarul va plăti prestatorului suma de '+pr+'.')}${B('Prestatorul nu este obligat să își prelungească prezența la locul evenimentului după ora 03:00 a.m., decât în măsura în care nu are activități contractuale programate în ziua următoare și își exprimă acordul expres în acest sens. În cazul în care Beneficiarul solicită prelungirea prezenței operatorului după ora menționată sau deplasarea acestuia într-o altă locație, iar Prestatorul consimte, se va percepe un tarif suplimentar de 500 RON pentru fiecare oră sau fracțiune de oră începută după ora 03:00 a.m., indiferent dacă operatorul desfășoară activitate efectivă sau nu.')}
<h3>IV. OBLIGAŢIILE PĂRŢILOR</h3><h4>A. PRESTATORUL</h4>
${B('se obligă să fie prezent pe tot parcursul evenimentului, până la momentul servirii tortului, in limita a 15 ore. Prestatorul va realiza înregistrările video în mod selectiv, având libertatea de a decide, în baza experienței profesionale, care momente sunt relevante pentru realizarea unui montaj coerent și estetic.')}
${B('poate refuza filmarea anumitor evenimente atunci cand condițiile atmosferice (temperatură, umiditate, precipitații) pun in pericol aparatura utilizată ori dacă operatorul este pus in pericol de acțiunea rău voitoare a unor terțe persoane sau alți factori.')}
${B('se obligă să remedieze gratuit 3 inadvertențe tehnice reclamate, neincluzand schimbarea melodiei de fundal, în termen de 15 zile de la livrare, cu condiția de a fi precizat tot ceea ce nu este în regulă, de prima dată.')}
${B('prestatorul nu poate fi obligat să opereze gratuit modificari ori refacerea materialului daca beneficiarul invocă preferințe de ordin artistic (asamblare imagine-sunet), beneficiarul având obligația de a-și exprima pretențiile înainte de finalizarea montajului, ori dacă materialul, ori suportul a fost deteriorat din vina beneficiarului sau a invitaților.')}
${B('prestatorul îşi rezervă dreptul de a semna (grafic si electronic), la început și/sau la sfarsit, materialul realizat cu text și elemente grafice. Eliminarea acestei clauze presupune un tarif suplimentar echivalent cu 35% din preţul contractului şi se poate face prin act adiţional.')}
${B('prestatorul îşi rezervă dreptul de a utiliza imaginile realizate în cadrul acestui contract pentru promovarea activităţii sale, inclusiv în portofoliu şi pe internet. Eliminarea acestei clauze presupune alegerea extraoptiunii “NDE”.')}
${B('prestatorul îşi rezervă dreptul de a refuza trimiterea materialelor needitate.')}
${B('prestatorul nu își asumă răspunderea pentru calitatea înregistrărilor audio în situațiile în care persoanele implicate în eveniment refuză utilizarea echipamentelor specifice de captare a sunetului (precum lavaliere sau reportofoane), ori în cazul în care accesul la sursa principală de sunet (ex. mixerul formației sau al DJ-ului) este restricționat de către operatorii acestora. Beneficiarul ia la cunoștință că astfel de limitări pot afecta calitatea sunetului în produsul final.')}
${B('prestatorul nu va realiza înregistrări video în zona ringului de dans sau în alte zone afectate de prezența sistemelor de iluminat de tip laser, indiferent de puterea sau intensitatea acestora. În cazul în care, contrar indicațiilor, operatorul de lumini pornește laserele în timpul desfășurării evenimentului, iar echipamentul de filmare al prestatorului suferă daune ca urmare a acestui fapt, beneficiarul se obligă să achite integral costurile de reparație sau, după caz, de înlocuire a echipamentului afectat. Prestatorul nu își asumă nicio responsabilitate pentru imposibilitatea de a realiza filmări în aceste condiții și nici pentru eventualele omisiuni din materialul final cauzate de activarea acestor dispozitive.')}
<h4>B. BENEFICIARUL</h4>
${B('se obligă să plătească contravaloarea prestației.')}
${B('se obligă să asigure și să respecte securitatea prestatorului pe tot parcursul evenimentelor')}
${B('se obligă să asigure costurile de transport si cazare')}
${B('se obligă să asigure condițiile necesare desfășurării activității: parametri optimi ai atmosferei (temperatura, ambianță, iluminat).')}
${B('se obligă să reclame in termen de 15 zile eventuale inadvertențe tehnice constatate în materialul audio-video și să ceară remedierea gratuită a acestor probleme, cu condiția de a fi precizat tot ceea ce nu este în regulă, de prima dată. Se remediaza gratuit 3 modificari care nu includ schimbarea melodiei de fundal.')}
${B('beneficiarul va obţine toate aprobările necesare pentru filmatul în locaţiile stabilite cât şi acordul tuturor persoanelor care vor apărea în imagini.')}
${B('beneficiarul este responsabil de siguranța materialelor primite. Prestatorul arhivează materialele dar nu garantează păstrarea lor dupa predare.')}
${B('beneficiarul este familiarizat cu portofoliul prestatorului și acceptă serviciile acestuia cunoscând modul de lucru și stilul de realizare a materialelor. Realizarea materialelor este un act creativ, astfel materialele sunt unice și de natură artistică. Materialele pot fi diferite față de cele de la alte evenimente, prestatorul folosind propriile criterii artistice pentru realizarea materialelor conform viziunii acestuia asupra evenimentului, viziune care poate fi diferita de cea a clientului. În acest sens beneficiarul întelege că materialele nu pot fi subiectul refuzării pe baza gustului sau a criteriilor estetice personale.')}
<h3>V. CONDITII DE EXECUTARE</h3>
${B('Termenul de execuție este de maximum 180 zile de la data realizarii sesiunii after wedding (dupa caz), dar se poate prelungi în funcție de dificultatea lucrării și termenele de distribuție ale colaboratorilor prestatorului.')}
${B('În cazul pachetelor care includ sesiunea “After Wedding” / “Trash the Dress”, beneficiarul are obligația de a o programa și desfășura în termen de maximum 30 de zile calendaristice de la data evenimentului principal. După expirarea acestui termen, sesiunea se consideră neutilizată, fără posibilitatea reprogramării sau compensării valorice.')}
${B('În situația în care condițiile meteorologice nefavorabile împiedică desfășurarea sesiunii în termenul menționat, aceasta se poate reprograma o singură dată, în intervalul imediat următor de 15 zile, cu acordul ambelor părți.')}
${B('Orice solicitare ulterioară se consideră o extraopțiune, supusă unei tarificări distincte conform grilei actuale de servicii a prestatorului.')}
${pkTable()}
<h3>VII. LIMITARI TEHNICE</h3>${VII3}${B('În cazul apariției unor erori tehnice imprevizibile, defecțiuni de stocare sau pierderi de date din cauze independente de voința prestatorului (ex. coruperea fișierelor, defect hardware, evenimente de forță majoră), prestatorul răspunde doar în limita sumelor încasate până la acel moment.')}
${COMMON_VIII}
<h3>IX. REZILIEREA CONTRACTULUI</h3>${B('Contractul poate fi reziliat în cazul în care evenimentul pentru care s-a solicitat pachetul de servicii nu mai are loc sau dacă prestatorul se află în imposibilitatea de a onora contractul ca urmare a imprejurărilor independente de voința sa (boală gravă ce conduce către invaliditate în condițiile prevăzute de lege, deces în familie/prieteni apropiați, probleme în familie grave).')}${B('Dacă prestatorul este în imposibilitatea de a presta, din cauze tehnice (defectarea camerei video în timpul evenimentelor), acesta va continua cu o singură cameră, iar dacă se defectează ambele obiecte cu care se filmează, va restitui necondiționat avansul primit fară a avea vreo alta obligație.')}
${COMMON_X}${COMMON_XII}${sig()}
${gdpr()}`}

const gdpr=()=>`<div class="html2pdf__page-break"></div>
<h1 style="color:#111;margin-top:10px">ACORD PRIVIND PRELUCRAREA DATELOR CU CARACTER PERSONAL</h1>
<p style="margin-top:12px">Prin semnarea prezentei fișe, confirm că am citit și înțeles termenii acestui acord și că sunt de acord cu prelucrarea datelor mele personale în modul descris în continuare:</p>
<p><b>Colectarea Datelor:</b> Accept să îmi fie colectate datele mele personale, care includ nume, prenume, număr de identificare personală (CNP), serie și număr act de identitate, detalii de contact, precum și orice alte date necesare pentru încheierea contractului.</p>
<p><b>Scopul Prelucrării:</b> Datele personale sunt colectate exclusiv în scopul executării prezentului contract, îndeplinirii obligațiilor fiscale și legale aferente, precum și pentru comunicarea necesară între părți pe durata contractului.</p>
<p><b>Durata Păstrării Datelor:</b> Datele mele personale vor fi păstrate pe durata necesară pentru îndeplinirea scopurilor menționate mai sus și conform legislației aplicabile.</p>
<p><b>Drepturile Mele:</b> Înțeleg că am dreptul de a accesa, rectifica, șterge sau limita prelucrarea datelor mele personale. De asemenea, am dreptul de a mă opune prelucrării datelor mele și dreptul de a-mi retrage acest acord în orice moment, fără a afecta legalitatea prelucrării efectuate pe baza consimțământului înainte de retragere.</p>
<p><b>Transferul Datelor:</b> Nu voi permite transferul datelor mele personale către terțe părți, cu excepția cazurilor prevăzute de lege sau pentru scopurile explicit menționate în acest acord.</p>
<p>Prin semnarea prezentei fișe, confirm că am citit și înțeles termenii acestui acord și că sunt de acord cu prelucrarea datelor mele personale în modul descris mai sus.</p>
<div class="sig"><div>Prestator:</div><div>Beneficiar: ${S.ctip==='pf'?V(S.c.nume,'c_nume'):V(S.c.den,'c_den')}</div></div><p style="margin-top:14px">Data: ${V(fd(S.dataC),'dataC')}</p>`;
function contractSM(){const pr=PR(),AM=baseOf()==='after';return `
<h1>CONTRACT PRESTARE SERVICII</h1><p class="c">încheiat astăzi ${V(fd(S.dataC),'dataC')}</p>
<h3>I. PĂRŢILE CONTRACTANTE</h3>
<p>1. ${party()}, în calitate de BENEFICIAR, şi</p><p>2. ${prest()}</p>
<h3>II. OBIECTUL CONTRACTULUI</h3>${AM?B('Servicii video pentru promovarea '+V(S.amDet,'amDet')+' pe retelele de socializare, adica un videoclip de tip aftermovie.'):B('Servicii video pentru social media.')}
<h3>III. VALOAREA CONTRACTUALĂ</h3>${B('Beneficiarul va plăti prestatorului suma de '+pr+', care reprezintă onorariul pentru prestația artistică'+(AM?'':' de '+V(S.smDet,'smDet'))+'.')}
<h3>IV. OBLIGAŢIILE PĂRŢILOR</h3><h4>A. PRESTATORUL</h4>
${B('poate refuza filmarea anumitor evenimente atunci cand condițiile atmosferice (temperatură, umiditate, precipitații) pun in pericol aparatura utilizată ori dacă operatorul este pus in pericol de acțiunea rău voitoare a unor terțe persoane sau alți factori.')}
${B('se obligă să remedieze gratuit 3 inadvertențe tehnice reclamate în termen de 15 zile de la livrare, cu condiția de a fi precizat tot ceea ce nu este în regulă, de prima dată.')}
${B('prestatorul nu poate fi obligat să opereze gratuit modificari ori refacerea materialului daca beneficiarul invocă preferințe de ordin artistic (asamblare imagine-sunet), beneficiarul având obligația de a-și exprima pretențiile înainte de finalizarea montajului, ori dacă materialul, ori suportul a fost deteriorat din vina beneficiarului sau a invitaților.')}
${B('prestatorul îşi rezervă dreptul de a semna (grafic si electronic), la început și/sau la sfarsit, materialul realizat cu text și elemente grafice. Eliminarea acestei clauze presupune un tarif suplimentar echivalent cu '+(AM?50:35)+'% din preţul contractului şi se poate face prin act adiţional.')}
${B('prestatorul îşi rezervă dreptul de a utiliza unele imagini realizate în cadrul acestui contract pentru promovarea activităţii sale, inclusiv în portofoliu şi pe internet. Eliminarea acestei clauze presupune un tarif suplimentar echivalent cu '+(AM?50:30)+'% din preţul contractului şi se poate face prin act adiţional.')}
${B('prestatorul îşi rezervă dreptul de a refuza trimiterea materialelor needitate.')}
<h4>B. BENEFICIARUL</h4>
${B('se obligă să indice prestatorului ce anume trebuie filmat și să plătească contravaloarea prestației.')}
${B('se obliga sa transmita detaliile legate de eveniment si brief-ul video cu '+(AM?'cel putin o saptamana':'o zi')+' inainte de eveniment')}
${B('se obligă să asigure și să respecte securitatea prestatorului pe tot parcursul evenimentelor')}
${B('se obligă să asigure condițiile necesare desfășurării activității: parametri optimi ai atmosferei (temperatura, ambianță, iluminat).')}
${B('se obligă să reclame in termen de 15 zile eventuale inadvertențe tehnice constatate în materialul audio-video și să ceară remedierea gratuită a acestor probleme, cu condiția de a fi precizat tot ceea ce nu este în regulă, de prima dată.')}
${B('beneficiarul va obţine toate aprobările necesare pentru filmatul în locaţiile stabilite cât şi acordul tuturor persoanelor care vor apărea în imagini.')}
<h3>V. CONDITII DE EXECUTARE</h3>${B('Termenul de execuție este de maximum 90 de zile de la data efectuării filmărilor (dupa caz), dar se poate prelungi în funcție de dificultatea lucrării și termenele de distribuție a colaboratorilor prestatorului.')}
${pkTable()}
<h3>VII. LIMITARI TEHNICE</h3>${VII3}
${COMMON_VIII}
<h3>IX. REZILIEREA CONTRACTULUI</h3>${B('Contractul poate fi reziliat în cazul în care evenimentul pentru care s-a solicitat pachetul de servicii nu mai are loc sau dacă prestatorul se află în imposibilitatea de a onora contractul ca urmare a imprejurărilor independente de voința sa (boală gravă ce conduce către invaliditate în condițiile prevăzute de lege, deces în familie/prieteni apropiați, probleme în familie grave).')}${B('În situația rezilierii contractului, din inițiativa beneficiarului, se va restitui suma platită în avans doar dacă se înștiințează, în scris sau verbal, prestatorul asupra nedesfășurării evenimentului cu minim 90 zile înainte de data la care s-ar fi executat.')}${B('Avansul se restituie la 3 luni după reziliere, după ce s-a făcut dovada că evenimentul într-adevăr nu a avut loc.')}${B('Dacă prestatorul este în imposibilitatea de a presta, din cauze tehnice (defectarea camerei video inainte sau în timpul evenimentelor), va restitui necondiționat avansul primit fară a avea vreo alta obligație.')}${B('Daca prestatorul nu a perceput avans inainte de eveniment, isi rezerva dreptul de a rezilia contractul oricand, inainte de eveniment.')}
${COMMON_X}${COMMON_XII}${sig()}
${gdpr()}`}
/* ---------- clauze modificate ---------- */
let edit=false,hasV={},lastDoc='c';
const ovs=()=>((S.ov??={})[S.tip]??={});
const baseOf=()=>S.base||(['sm','after'].includes(S.tip)?S.tip:'nunta');
const tipName=t=>t==='sm'?'Social media':t==='after'?'Aftermovie':t==='nunta'?'Nuntă':(SET.modele?.find(m=>m.id===t)?.nume||'Model propriu');
function contractGol(){return `<h1>CONTRACT PRESTARE SERVICII</h1><p class="c">încheiat astăzi ${V(fd(S.dataC),'dataC')}</p>
<h3>I. PĂRŢILE CONTRACTANTE</h3><p>1. ${party()}, în calitate de BENEFICIAR, şi</p><p>2. ${prest()}</p>
<h3>II. OBIECTUL CONTRACTULUI</h3><p>- </p>
<h3>III. VALOAREA CONTRACTUALĂ</h3>${B('Beneficiarul va plăti prestatorului suma de '+PR()+'.')}
${pkTable()}${sig()}
${gdpr()}`}
const GEN={nunta:()=>contractNunta(),sm:()=>contractSM(),after:()=>contractSM(),gol:()=>contractGol()};
const EXP={eveniment:()=>V(S.amDet,'amDet'),client:()=>party(),prestator:()=>prest(),'data contract':()=>V(fd(S.dataC),'dataC'),'data eveniment':()=>V(fd(S.dataE),'dataE'),detalii:()=>V(S.smDet,'smDet'),nume:()=>S.ctip==='pf'?V(S.c.nume,'c_nume'):V(S.c.den,'c_den'),pret:()=>PR()};
const expand=t=>esc(t).replace(/\{([^{}]+)\}/g,(m,k)=>{const f=EXP[k.trim().toLowerCase()];return f?f():m});
const isH=t=>{t=t.trim();if(/^[IVXLC]+\.\s/.test(t)&&t.length<90)return 'h3';if(/^[A-Z]\.\s/.test(t)&&t.length<60)return 'h4';return 'p'};
function cHtml(ed){const box=document.createElement('div');TOK=ed;try{box.innerHTML=(GEN[baseOf()]||GEN.nunta)()}finally{TOK=false}
  const O=ovs();
  const tools=h=>{const t=document.createElement('div');t.className='tools';t.contentEditable='false';t.innerHTML=h;return t};
  const mkEd=k=>{k.setAttribute('contenteditable','plaintext-only');k.setAttribute('spellcheck','false')};
  [...box.children].forEach((k,i)=>{
    if(k.hidden){k.remove();return}
    k.dataset.a='b'+i;
    const o=O[i]||{},canEd=/^(P|H1|H3|H4)$/.test(k.tagName),fixed=k.classList.contains('html2pdf__page-break');
    if(o.t!=null&&canEd){if(ed)k.textContent=o.t;else k.innerHTML=expand(o.t)}
    const adds=(o.add||[]).map((t,j)=>{const p=document.createElement(isH(t));if(ed)p.textContent=t;else p.innerHTML=expand(t);p.dataset.ax=i+':'+j;p.dataset.a='x'+i+':'+j;return p});
    if(!ed){k.after(...adds.filter(p=>p.textContent.replace(/^[-\s]+/,'').trim()));if(o.del||(k.tagName==='P'&&!k.textContent.replace(/^[-\s]+/,'').trim()))k.remove();return}
    if(fixed)return;
    const w=document.createElement('div');w.className='blk'+(o.del?' del':'');k.replaceWith(w);
    w.append(tools(`<button data-bx="del" data-bi="${i}">${o.del?'Restaurează':'Șterge'}</button>${o.t!=null?`<button data-bx="reset" data-bi="${i}">Text original</button>`:''}<button data-bx="add" data-bi="${i}">+ Clauză dedesubt</button>`),k);
    k.dataset.bi=i;if(canEd&&!o.del)mkEd(k);
    let last=w;adds.forEach((p,j)=>{const a=document.createElement('div');a.className='blk';mkEd(p);a.append(tools(`<button data-bx="adel" data-ax="${i}:${j}">Șterge</button>`),p);last.after(a);last=a});
  });
  return box.innerHTML}


/* ---------- factura (previzualizare) ---------- */
const FT={titlu:'FACTURA',serie:'Serie și număr:',data:'Data (zi/luna/an):',furnizor:'Furnizor:',client:'Client:',c1:'Nr. crt',c2:'Denumirea produselor sau a serviciilor',c3:'U.M.',c4:'Cant.',c5:'Pret unitar\n-Lei-',c6:'Valoarea\n-Lei-',c7:'Valoarea TVA\n-Lei-',cota:'Cota TVA:',tf:'Total fără TVA',tt:'TVA',total:'Total plata',s1:'Date expeditie:',s2:'Semnatura si stampila furnizorului:',s3:'Semnatura de primire:',intocmit:'Intocmit de:',n1:'Factura circula fara stampila si semnatura conform art.319 din Codul fiscal',n2:'Expedierea s-a efectuat in prezenta noastra la data de ....................ora.........',n3:'Semnaturile:'};
/* ---------- modele de factură ---------- */
function fmods(){if(!SET.fmod?.length)SET.fmod=[{id:'std',nume:'Standard',ft:SET.ft||{},col:'#2F8FD8',tva:false,cota:21}];return SET.fmod}
const fm=f=>fmods().find(m=>m.id===f?.model)||fmods()[0];
let FM=null;
const T=k=>(FM||fmods()[0]).ft?.[k]??FT[k];
const E=k=>`<span data-ft="${k}" style="white-space:pre-line"${edit?' contenteditable="plaintext-only" spellcheck="false"':''}>${esc(T(k))}</span>`;
const cota=f=>fm(f).tva?num(fm(f).cota):0;
const lnNet=l=>num(l.q)*num(l.p);
const invNet=f=>(f.ln||[]).reduce((a,l)=>a+lnNet(l),0);
const invTVA=f=>(f.ln||[]).reduce((a,l)=>a+Math.round(lnNet(l)*cota(f))/100,0);
const invTotal=f=>invNet(f)+invTVA(f);
function factura(f){FM=fm(f);const fc=f.fc||{},tva=FM.tva,cols=tva?7:6;
  const r=`<div style="--ac:${esc(FM.col||'#2F8FD8')}"><div class="inv-h" data-a="hdr"><div style="flex:1">
  <div class="inv-box"><div style="font-size:16px;font-weight:700">${E('titlu')}</div><div>${E('serie')} ${V(invSerie(f)+invNr(f),'f_nr')}</div><div>${E('data')} ${V(fd(invData(f),'/'),'f_data')}</div></div>
  <div style="font-weight:700">${E('furnizor')}</div><div class="inv-n">${P(SET.den,'s_den')}</div>
  <div>Reg. com.: ${P(SET.reg,'s_reg')}</div><div>CIF: ${P(SET.cif,'s_cif')}</div>${tva?`<div>${E('cota')} ${esc(FM.cota)}%</div>`:''}<div>Adresa: ${P(SET.adresa,'s_adresa')}</div><div>IBAN: ${P(SET.iban,'s_iban')}</div><div>Banca: ${P(String(SET.banca||'').toUpperCase(),'s_banca')}</div><div>Email: ${P(SET.email,'s_email')}</div></div>
  <div style="text-align:right;flex:1"><div style="font-weight:700">${E('client')}</div><div class="inv-n">${V(fc.nume,'fc_nume')}</div>
  ${fc.reg?`<div>Reg. com.: ${V(fc.reg,'fc_reg')}</div>`:''}<div>${idLbl(fc)}: ${V(fc.id,'fc_id')}</div><div>Adresa: ${V(fc.adresa,'fc_adresa')}</div>${fc.iban?`<div>IBAN: ${V(fc.iban,'fc_iban')}</div>`:''}${fc.banca?`<div>Banca: ${V(String(fc.banca).toUpperCase(),'fc_banca')}</div>`:''}</div></div>
  <table class="it" data-a="tbl"><thead><tr><th style="width:7%">${E('c1')}</th><th>${E('c2')}</th><th style="width:8%">${E('c3')}</th><th style="width:7%">${E('c4')}</th><th style="width:12%">${E('c5')}</th><th style="width:12%">${E('c6')}</th>${tva?`<th style="width:12%">${E('c7')}</th>`:''}</tr></thead>
  <tbody><tr class="idx"><td>0</td><td>1</td><td>2</td><td>3</td><td>4</td><td>5(3x4)</td>${tva?'<td>6</td>':''}</tr>
  ${f.ln.map((l,i)=>`<tr><td class="ctr">${i+1}</td><td>${V(l.d,'ln'+i+'d')}</td><td class="ctr">${esc(l.um)}</td><td class="r">${esc(l.q)}</td><td class="r">${V(m2(num(l.p)),'ln'+i+'p')}</td><td class="r">${m2(lnNet(l))}</td>${tva?`<td class="r">${m2(Math.round(lnNet(l)*cota(f))/100)}</td>`:''}</tr>`).join('')}
  <tr><td style="height:${Math.max(60,300-f.ln.length*40)}px"></td>${'<td></td>'.repeat(cols-1)}</tr></tbody>
  <tfoot>${tva?`<tr class="sub"><td colspan="${cols-3}"></td><td class="r" colspan="2">${E('tf')}</td><td class="r">${m2(invNet(f))}</td></tr><tr class="sub"><td colspan="${cols-3}"></td><td class="r" colspan="2">${E('tt')} ${esc(FM.cota)}%</td><td class="r">${m2(invTVA(f))}</td></tr>`:''}<tr><td colspan="${cols-3}"></td><td class="r" colspan="2">${E('total')}</td><td class="r">${V(m2(invTotal(f)),'ln0p')}</td></tr></tfoot></table>
  ${f.nota?`<div data-a="nota" style="margin-top:8px;white-space:pre-line">${V(f.nota,'f_nota')}</div>`:''}
  <div data-a="sl" style="display:flex;justify-content:space-between;margin-top:8px;font-weight:700;font-size:12px"><span>${E('s1')}</span><span style="text-align:center">${E('s2')}</span><span>${E('s3')}</span></div>
  <div data-a="int" style="font-size:11px;margin-top:4px">${E('intocmit')} ${esc(SET.intocmit)}</div>
  <div data-a="n1" style="font-size:11px;color:#777">${E('n1')}</div>
  <div data-a="n2" style="font-size:11px">${E('n2')}</div><div data-a="n3" style="font-size:11px">${E('n3')}</div></div>`;FM=null;return r}
const idLbl=fc=>(fc.reg||/^RO/i.test(String(fc.id||'').trim())||(S.ctip==='firma'&&!cnpOk(fc.id)))?'CIF':'CNP';

/* ---------- PDF cu text real (pdfmake) ---------- */
const RED='#C0392B',BLUE='#2F8FD8';
const CHECK='<svg viewBox="0 0 12 12" xmlns="http://www.w3.org/2000/svg"><path d="M2 6.5l3 3 5-7" fill="none" stroke="#111" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function runs(n){const out=[];for(const k of n.childNodes){
    if(k.nodeType===3){if(k.textContent)out.push({text:k.textContent.replace(/\s+/g,' ')})}
    else if(k.tagName==='BR')out.push({text:'\n'});
    else if(k.tagName==='B')out.push({text:k.textContent,bold:true});
    else out.push(...runs(k))}
  return out.length?out:[{text:''}]}
function contractDD(html){const box=document.createElement('div');box.innerHTML=html;const C=[];let brk=false,hold=null,cur_=null;const SG=pdfSigs('c');
  const push=n=>{if(brk){n.pageBreak='before';brk=false}C.push(withSig(n,SG[cur_?.dataset.a]))};
  for(const k of box.children){const t=k.tagName;cur_=k;
    if(k.classList.contains('html2pdf__page-break')){brk=true;continue}
    if(t==='H1')push({text:k.textContent,fontSize:13,bold:true,alignment:'center',color:k.style.color?'#111':RED,margin:[0,0,0,2]});
    else if(t==='H3'){const h={text:k.textContent,fontSize:10,bold:true,color:RED,margin:[0,8,0,3],headlineLevel:1};
      if(k.nextElementSibling?.tagName==='TABLE')hold=withSig(h,SG[k.dataset.a]);else push(h)}
    else if(t==='H4')push({text:k.textContent,bold:true,margin:[0,4,0,2],headlineLevel:1});
    else if(t==='P')push({text:runs(k),alignment:k.classList.contains('c')?'center':'justify',margin:[0,k.style.marginTop?9:0,0,3.5]});
    else if(t==='TABLE'){const body=[...k.rows].map(r=>{const v=r.cells[1].textContent.trim();
        return [{text:r.cells[0].textContent},v==='✓'?{svg:CHECK,width:9,alignment:'center'}:{text:v.replace(/✓/g,'x'),alignment:'center'}]});
      const tb={table:{widths:[200,70],body,dontBreakRows:true},fontSize:9,margin:[0,2,0,6],layout:{hLineWidth:()=>.7,vLineWidth:()=>.7,paddingTop:()=>2,paddingBottom:()=>2}};
      push({stack:hold?[hold,tb]:[tb],unbreakable:true});hold=null}
    else if(k.classList.contains('sig'))push({unbreakable:true,stack:[{columns:[{text:runs(k.children[0])},{text:runs(k.children[1]),alignment:'right'}]}],margin:[0,18,0,sigOn()?75:0]});
  }
  return {pageSize:'A4',pageMargins:[42,40,42,40],content:C,defaultStyle:{font:'Roboto',fontSize:9.5,lineHeight:1.22},
    pageBreakBefore:(n,after)=>n.headlineLevel===1&&after.length===0}}
function facturaDD(f){FM=fm(f);const SG=pdfSigs('f'),A=(a,n)=>withSig(n,SG[a]);const fc=f.fc||{},fill='#f1f1f1',AC=FM.col||'#2F8FD8',tva=FM.tva,n=tva?7:6;
  const th=t=>({text:t,bold:true,color:'#fff',fillColor:AC,alignment:'center',margin:[0,4,0,4]});
  const ix=t=>({text:t,fontSize:8,color:'#777',alignment:'center'});
  const row=(lbl,val,big)=>[{text:'',colSpan:n-3,fillColor:fill},...Array(n-4).fill(''),{colSpan:2,text:lbl,bold:true,color:AC,fontSize:big?11:9,alignment:'right',fillColor:fill,margin:[0,big?5:2,0,big?5:2]},'',{text:val,bold:true,color:AC,fontSize:big?11:9,alignment:'right',fillColor:fill,margin:[0,big?5:2,0,big?5:2]}];
  const body=[[th(T('c1')),th(T('c2')),th(T('c3')),th(T('c4')),th(T('c5')),th(T('c6')),...(tva?[th(T('c7'))]:[])],
    [ix('0'),ix('1'),ix('2'),ix('3'),ix('4'),ix('5(3x4)'),...(tva?[ix('6')]:[])],
    ...f.ln.map((l,i)=>[{text:String(i+1),alignment:'center'},{text:l.d||''},{text:l.um||'',alignment:'center'},{text:l.q||'',alignment:'right'},{text:m2(num(l.p)),alignment:'right'},{text:m2(lnNet(l)),alignment:'right'},...(tva?[{text:m2(Math.round(lnNet(l)*cota(f))/100),alignment:'right'}]:[])]),
    [{text:' ',margin:[0,0,0,Math.max(40,240-f.ln.length*30)]},...Array(n-1).fill('')],
    ...(tva?[row(T('tf'),m2(invNet(f))),row(T('tt')+' '+FM.cota+'%',m2(invTVA(f)))]:[]),
    row(T('total'),m2(invTotal(f)),true)];
  const dd={pageSize:'A4',pageMargins:[36,36,36,36],defaultStyle:{font:'Roboto',fontSize:9,lineHeight:1.2},content:[
    A('hdr',{columns:[
      {width:'*',stack:[
        {table:{widths:[190],body:[[{stack:[{text:T('titlu'),bold:true,fontSize:13},{text:T('serie')+' '+invSerie(f)+invNr(f)},{text:T('data')+' '+fd(invData(f),'/')}],alignment:'center',margin:[0,4,0,4]}]]},layout:{hLineWidth:()=>.7,vLineWidth:()=>.7,hLineColor:()=>'#ddd',vLineColor:()=>'#ddd'},margin:[0,0,0,10]},
        {text:T('furnizor'),bold:true},{text:SET.den,bold:true,fontSize:12,color:AC},
        'Reg. com.: '+SET.reg,'CIF: '+SET.cif,...(tva?[T('cota')+' '+FM.cota+'%']:[]),'Adresa: '+SET.adresa,'IBAN: '+SET.iban,'Banca: '+String(SET.banca||'').toUpperCase(),'Email: '+SET.email]},
      {width:'*',alignment:'right',margin:[0,72,0,0],stack:[{text:T('client'),bold:true},{text:fc.nume||'',bold:true,fontSize:12,color:AC},
        ...(fc.reg?['Reg. com.: '+fc.reg]:[]),idLbl(fc)+': '+(fc.id||''),'Adresa: '+(fc.adresa||''),...(fc.iban?['IBAN: '+fc.iban]:[]),...(fc.banca?['Banca: '+String(fc.banca).toUpperCase()]:[])]}]}),
    A('tbl',{margin:[0,16,0,0],table:{headerRows:1,widths:tva?[26,'*',30,30,52,52,52]:[28,'*',32,32,58,58],body},
      layout:{hLineWidth:i=>i===2?.5:0,vLineWidth:(i)=>i>0&&i<n?.5:0,hLineColor:()=>'#e5e5e5',vLineColor:()=>'#e5e5e5',paddingTop:()=>4,paddingBottom:()=>4}}),
    ...(f.nota?[A('nota',{text:f.nota,margin:[0,8,0,0]})]:[]),
    A('sl',{margin:[0,8,0,0],columns:[{text:T('s1'),bold:true},{text:T('s2'),bold:true,alignment:'center'},{text:T('s3'),bold:true,alignment:'right'}]}),
    A('int',{text:T('intocmit')+' '+SET.intocmit,fontSize:8,margin:[0,3,0,0]}),
    A('n1',{text:T('n1'),fontSize:8,color:'#777'}),
    A('n2',{text:T('n2'),fontSize:8}),A('n3',{text:T('n3'),fontSize:8})]};FM=null;return dd}


const clean=s=>String(s||'').normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu,' ').replace(/\s+/g,' ').trim();
async function download(force){
  if(!window.pdfMake){say('Generatorul de PDF nu s-a încărcat. Reîncarcă aplicația.',true);return}
  sync();const L=issues();if(L.length&&!force){showWarn(L);return}
  hideWarn();const f=cur(),inv=!!f;
  const name=inv?`Factura ${invSerie(f)}${invNr(f)} ${clean(f.fc?.nume)}.pdf`.replace(/\s+/g,' '):`Contract ${clean(who())} ${fd(S.dataC)}.pdf`.replace(/\s+/g,' ');
  $('bPdf').disabled=true;say('Generez PDF-ul…');
  try{
    const dd=inv?facturaDD(f):contractDD(cHtml(false));
    const blob=await new Promise((res,rej)=>{try{pdfMake.createPdf(dd).getBlob(res)}catch(e){rej(e)}});
    const res=await api.savePdf(name,inv?'Facturi':'Contracte',new Uint8Array(await blob.arrayBuffer()));
    if(inv){if(!f.emis){f.sumaF=invSuma(f);f.nr=invNr(f);f.data=invData(f);f.serie=SET.serie;f.emis=true;f.lnEd=true;f.clEd=true}
      const n=parseInt(f.nr,10);if(n>(+SET.lastNr||0)){SET.lastNr=n;saveSet()}}
    else S.cDl=Date.now();
    say(res.folder==='share'?'PDF trimis: '+name:res.folder==='Descărcări'?'PDF descărcat: '+name:'PDF salvat în '+res.folder.replace(/\//g,' › ')+': '+name);
  }catch(e){if(e?.message!=='anulat')say('Nu am putut salva PDF-ul: '+(e?.message||e),true)}
  finally{$('bPdf').disabled=false;render(true)}
}
$('bPdf').onclick=()=>download(false);

/* ---------- afișare ---------- */
function renderPk(){ $('pkBody').innerHTML=S.pk.map((x,i)=>`<tr><td><input type="checkbox" data-pk="${i}" data-f="on" ${x.on?'checked':''} aria-label="Inclus"></td><td><input data-pk="${i}" data-f="n" value="${esc(x.n)}" aria-label="Serviciu"></td><td><input data-pk="${i}" data-f="v" value="${esc(x.v)}" aria-label="Coloana 2"></td><td><button class="sm" data-pkdel="${i}" aria-label="Șterge rândul">✕</button></td></tr>`).join('') }
function renderPresets(){const P=SET.pachete||[];
  $('presets').innerHTML=P.length?'<span class="hint">Pachete:</span>'+P.map((p,i)=>`<button class="sm" data-preset="${i}">${esc(p.nume)}${p.pret?' · '+esc(p.pret)+' '+esc(p.moneda):''}</button>`).join(''):'';
  $('presetList').innerHTML=P.length?P.map((p,i)=>`<div class="cl"><div style="flex:1"><div style="font-weight:600">${esc(p.nume)}</div><div class="hint">${esc(p.items.join(', '))}${p.pret?' · '+esc(p.pret)+' '+esc(p.moneda):''}</div></div><button class="sm" data-predel="${i}">Șterge</button></div>`).join(''):'<p class="hint">Niciun pachet salvat. Le creezi din pasul 3, cu „Salvează ca pachet”.</p>'}
let delArm=null;
function renderInvs(){
  $('invList').innerHTML=S.invs.length?S.invs.map(f=>`<div class="inv ${f.id===doc?'on':''}"><button class="t" data-inv="${f.id}"><strong>${esc(TIP[f.tip])}</strong> · ${esc(invSerie(f)+invNr(f))}<br><span class="hint">${f.emis?'emisă '+fd(f.data):'ciornă'} · ${m2(invTotal(f))} lei</span></button><span class="chip ${f.emis?'':'w'}">${f.emis?'Emisă':'Ciornă'}</span><button class="sm" data-invdel="${f.id}">${delArm===f.id?'Sigur?':'✕'}</button></div>`).join(''):'<p class="hint">Nicio factură încă. Numărul și data se stabilesc când o descarci.</p>';
  $('docTabs').innerHTML=`<button class="${doc==='c'?'on':''}" data-doc="c">Contract</button>`+S.invs.map(f=>`<button class="${f.id===doc?'on':''}" data-doc="${f.id}">Factura ${esc(invSerie(f)+invNr(f))}</button>`).join('')+`<button class="dash" data-add2="integral">+ Factură</button>`;
  const f=cur();$('invEd').classList.toggle('hide',!f);
  $('bPdf').textContent=f?'Descarcă factura (PDF)':'Descarcă contractul (PDF)';
  if(!f)return;
  $('invTitle').textContent=TIP[f.tip];$('invChip').textContent=f.emis?'Emisă':'Ciornă';$('invChip').className='chip '+(f.emis?'':'w');
  $('nrHint').textContent=f.emis?'Factură emisă. Dacă o modifici, descarc-o din nou.':`Ultima emisă: ${SET.serie}${SET.lastNr}. Numărul și data se fixează când descarci factura.`;
  $('sumaLbl').textContent=(f.tip==='avans'?'Suma avansului':f.tip==='rest'?'Rest de plată':'Sumă')+' ('+S.moneda+')';
  $('cursLbl').classList.toggle('hide',S.moneda!=='EURO');$('bnrRow').classList.toggle('hide',S.moneda!=='EURO');
  const k=num(f.curs),bad=S.moneda==='EURO'&&k&&(k<3||k>10);
  if(bad){$('cursHint').textContent='Atenție: cursul pare greșit (ex. 5,09).';$('cursHint').style.color='var(--err)'}
  else{$('cursHint').style.color='';$('cursHint').textContent=f.lnEd?'Rândurile sunt modificate manual: suma și cursul nu le mai schimbă.':(bnr&&f.curs===bnr.curs?'Curs BNR din '+bnr.data+'.':'')}
  $('clChip').textContent=f.clEd&&!f.emis?'modificate manual':'preluate din contract';
  $('totF').textContent='Total: '+m2(invTotal(f))+' lei';
}
function renderLn(){const f=cur();if(!f){$('lnBody').innerHTML='';return}
  $('lnBody').innerHTML=f.ln.map((l,i)=>`<div style="border:1px solid var(--in);border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:10px">
  <label class="f">Descriere serviciu ${f.ln.length>1?i+1:''}<textarea id="ln${i}d" data-ln="${i}" data-f="d" rows="3" style="resize:vertical">${esc(l.d)}</textarea></label>
  <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1.6fr) auto;gap:10px;align-items:end">
  <label class="f">U.M.<input data-ln="${i}" data-f="um" value="${esc(l.um)}"></label>
  <label class="f">Cant.<input data-ln="${i}" data-f="q" value="${esc(l.q)}" inputmode="decimal"></label>
  <label class="f">Preț unitar (lei)<input id="ln${i}p" data-ln="${i}" data-f="p" value="${esc(l.p)}" inputmode="decimal"></label>
  <button data-lndel="${i}" aria-label="Șterge rândul" style="min-height:44px">✕</button></div></div>`).join('')}
function fillInputs(){const A=document.activeElement;
  document.querySelectorAll('[data-k]').forEach(e=>{const v=get(S,e.dataset.k);if(e.type==='checkbox')e.checked=!!v;else if(A!==e)e.value=v??''});
  document.querySelectorAll('[data-s]').forEach(e=>{if(A!==e)e.value=SET[e.dataset.s]??''});
  const f=cur();if(f)document.querySelectorAll('[data-i]').forEach(e=>{const k=e.dataset.i;
    if(e.type==='checkbox'){e.checked=!!f[k];return}
    if(k==='nr')e.placeholder=invNr(f);if(k==='suma')e.placeholder=f.tip==='avans'?'ex. 500':String(invSuma(f)||'');
    if(A===e)return;e.value=k==='data'?invData(f):(get(f,k)??'')})}
// modelele Nuntă / Social media / Aftermovie sunt ale tale: le vede doar administratorul
function OWN(){return !ME||!!ME.admin}
const BUILTIN=['nunta','sm','after'];
function fixTip(){if(OWN()||!BUILTIN.includes(S.tip))return;const m=SET.modele?.[0];
  if(m){S.tip=m.id;S.base=m.base;S.ov??={};if(!S.ov[m.id])S.ov[m.id]=cp(m.ov)}else{S.tip='gol';S.base='gol'}
  if(S.tabel&&S.pk.every(x=>!x.on)&&S.pk.length===PK.length&&S.pk.every((x,i)=>x.n===PK[i]))S.pk=[]}
const noModel=()=>!OWN()&&!(SET.modele||[]).length;
const EMPTY=`<div class="emptyM"><h2>Încarcă modelul tău de contract</h2><p>Alege contractul tău din Word (.docx). Aplicația păstrează textul tău și pune singură datele clientului, ale firmei tale, prețul, data, semnăturile și acordul GDPR.</p>
<p><button class="pri" data-act="upModel">Încarcă contractul meu (Word)</button></p><p><button class="sm" data-act="golModel">Sau pornesc de la un contract gol</button></p></div>`;
function render(full){
  fixTip();sync();if(doc!=='c'&&!cur())doc='c';
  document.querySelectorAll('[data-tip]').forEach(b=>b.classList.toggle('on',b.dataset.tip===S.tip));
  document.querySelectorAll('[data-ctip]').forEach(b=>b.classList.toggle('on',b.dataset.ctip===S.ctip));
  $('pfF').classList.toggle('hide',S.ctip!=='pf');$('fiF').classList.toggle('hide',S.ctip!=='firma');$('drop').classList.toggle('hide',S.ctip!=='pf');
  $('lblE').classList.toggle('hide',baseOf()!=='nunta'&&baseOf()!=='gol');$('lblSm').classList.toggle('hide',baseOf()!=='sm');$('lblAm').classList.toggle('hide',baseOf()!=='after');
  cifHints();const cn=String(S.c.cnp||'').trim();$('cnpHint').textContent=cn&&!cnpOk(cn)?(cn.replace(/\s/g,'').length!==13?'CNP-ul are 13 cifre':'CNP greșit (cifra de control)'):'';
  if(full){renderPk();renderPresets();renderModels();renderLn()}
  renderInvs();fillInputs();
  const f=cur();$('docV').innerHTML=f?factura(f):noModel()?EMPTY:cHtml(edit);$('docV').classList.toggle('placing',placing);$('docV').classList.toggle('sigon',!f&&sigOn());document.querySelectorAll('.cOnly').forEach(e=>e.classList.toggle('hide',!!f));if(f&&lastDoc!==f.id){$('fcDet').open=true;document.querySelector('#t-work .side')?.scrollTo(0,0)}lastDoc=f?f.id:'c';
  $('spBar').classList.toggle('hide',!placing);$('bSig').classList.toggle('on',placing);$('bSig').textContent=placing?'Gata cu semnătura':'Semnătura';
  requestAnimationFrame(placeSigs);
  $('bEdit').classList.toggle('on',edit);$('bEdit').textContent=edit?'Gata cu modificările':(f?'Modifică textele facturii':'Modifică clauzele');
  $('edBar').classList.toggle('hide',!edit||!!f);$('edBarF').classList.toggle('hide',!edit||!f);
  if(f){const m=fm(f),A=document.activeElement;$('f_model').innerHTML=fmods().map(x=>`<option value="${esc(x.id)}"${x.id===m.id?' selected':''}>${esc(x.nume)}</option>`).join('');
    $('fmName').textContent='„'+m.nume+'”';if(A!==$('fm_nume'))$('fm_nume').value=m.nume;$('fm_col').value=m.col||'#2F8FD8';$('fm_tva').checked=!!m.tva;if(A!==$('fm_cota'))$('fm_cota').value=m.cota??21;
    $('fmCotaL').classList.toggle('hide',!m.tva);$('fmTvaHint').textContent=m.tva?'Cu TVA: prețul din contract se consideră cu TVA inclus; pe factură apar valoarea fără TVA, TVA-ul și totalul.':''}
  autosave();
}
function setView(v){view=v;if(v==='setari'){renderSig();renderAcc()}document.querySelectorAll('nav [data-view]').forEach(x=>x.classList.toggle('on',x.dataset.view===v));
  ['work','clienti','setari'].forEach(t=>$('t-'+t).classList.toggle('hide',t!==v));hideWarn();if(v==='clienti'){listClients();doSave().then(listClients)}render(true)}

/* ---------- evenimente ---------- */
document.querySelectorAll('nav [data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
let mArm=null;const cp=o=>JSON.parse(JSON.stringify(o||{}));
function pickTip(t){const m=SET.modele?.find(x=>x.id===t);S.tip=t;S.base=m?m.base:t;S.ov??={};if(m&&!S.ov[t])S.ov[t]=cp(m.ov);
  if(S.base==='sm'||S.base==='after'){S.tabel=false;if(S.moneda==='EURO')S.moneda='RON'}else S.tabel=true;edit=false;doc='c';render(true)}
function renderModels(){const M=SET.modele||[];
  document.querySelectorAll('#mBase option').forEach(o=>{if(BUILTIN.includes(o.value))o.hidden=o.disabled=!OWN()});if(!OWN()&&BUILTIN.includes($('mBase').value))$('mBase').value='fisier';
  $('tipRow').innerHTML=[...(OWN()?[{id:'nunta',nume:'Nuntă'},{id:'sm',nume:'Social media'},{id:'after',nume:'Aftermovie'}]:[]),...M].map(m=>`<button data-tip="${esc(m.id)}" class="${S.tip===m.id?'on':''}">${esc(m.nume)}</button>`).join('')+'<button class="dash" data-newm="1">+ Model nou</button>';
  $('modelList').innerHTML=M.length?M.map(m=>`<div class="cl"><div style="flex:1"><div style="font-weight:600">${esc(m.nume)}</div><div class="hint">pornit de la: ${m.base==='gol'?'model gol':tipName(m.base)}</div></div><button class="sm" data-mdel="${esc(m.id)}">${mArm===m.id?'Sigur? Apasă din nou':'Șterge'}</button></div>`).join(''):'<p class="hint">Ai modelele Nuntă și Social media. Adaugi altele din pasul 1, cu „+ Model nou”.</p>'}
/* ---------- model nou dintr-un fișier: Word (.docx) sau text ---------- */
async function unzipEntry(buf,name){const v=new DataView(buf),u8=new Uint8Array(buf);let e=-1;
  for(let i=buf.byteLength-22;i>=Math.max(0,buf.byteLength-66000);i--)if(v.getUint32(i,true)===0x06054b50){e=i;break}
  if(e<0)throw new Error('zip');let p=v.getUint32(e+16,true);const n=v.getUint16(e+10,true),td=new TextDecoder();
  for(let k=0;k<n;k++){const meth=v.getUint16(p+10,true),csz=v.getUint32(p+20,true),fl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),off=v.getUint32(p+42,true);
    const fn=td.decode(u8.subarray(p+46,p+46+fl));p+=46+fl+xl+cl;if(fn!==name)continue;
    const d=off+30+v.getUint16(off+26,true)+v.getUint16(off+28,true),raw=u8.subarray(d,d+csz);
    if(meth===0)return td.decode(raw);
    const s=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));return await new Response(s).text()}
  throw new Error('docx')}
async function fileParas(f){
  if(/\.docx$/i.test(f.name)){const x=new DOMParser().parseFromString(await unzipEntry(await f.arrayBuffer(),'word/document.xml'),'application/xml');
    const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main',out=[];
    const ptxt=p=>{let t='';p.querySelectorAll('*').forEach(n=>{if(n.namespaceURI!==W)return;if(n.localName==='t')t+=n.textContent;else if(n.localName==='tab')t+=' ';else if(n.localName==='br')t+='\n'});return t};
    const body=x.getElementsByTagNameNS(W,'body')[0];
    for(const n of body?body.children:[]){if(n.localName==='p')out.push(ptxt(n));
      else if(n.localName==='tbl')for(const r of n.getElementsByTagNameNS(W,'tr'))out.push([...r.getElementsByTagNameNS(W,'tc')].map(c=>[...c.getElementsByTagNameNS(W,'p')].map(ptxt).join(' ').trim()).filter(Boolean).join(' | '))}
    return out}
  if(/\.(txt|md)$/i.test(f.name)||f.type.startsWith('text/'))return (await f.text()).split(/\r?\n/);
  throw new Error('format')}
// păstrează corpul contractului; titlul, părțile, semnăturile și acordul GDPR le pune aplicația singură
function importBody(lines){let L=lines.map(t=>t.replace(/\s+/g,' ').trim()).filter(Boolean);
  const up=t=>t.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const caps=t=>t.length<80&&/[A-ZĂÂÎȘŞȚŢ]{3}/.test(t)&&t===t.toUpperCase()&&!/[.;,]$/.test(t);
  const head=t=>/^[IVXLC]+\.\s?\S/.test(t)||caps(t);
  const g=L.findIndex(t=>/^ACORD PRIVIND PRELUCRAREA/.test(up(t)));if(g>=0)L=L.slice(0,g);
  let i=0;while(i<L.length&&i<4&&(/^CONTRACT\b/.test(up(L[i]))||/^(INCHEIAT|NR\.?\s|DIN DATA)/.test(up(L[i]))))i++;
  const pa=L.findIndex(t=>/PARTILE CONTRACTANTE/.test(up(t)));
  if(pa>=0&&pa<12){let j=pa+1;while(j<L.length&&!head(L[j]))j++;i=Math.max(i,j)}
  let e=L.length;for(let k=L.length-1;k>=Math.max(i,L.length-8);k--){if(/^(PRESTATOR|BENEFICIAR|SEMNATURA)\b.{0,30}$/.test(up(L[k]))||/^[._]{3,}$/.test(L[k]))e=k}
  const R=n=>['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX'][n]||String(n);
  let nr=1,sub=0;const out=[];
  for(const t of L.slice(i,e)){
    if(/^(PRESTATORUL|BENEFICIARUL|PRESTATOR|BENEFICIAR)$/.test(up(t))){out.push(String.fromCharCode(65+sub++)+'. '+t);continue}
    if(/^[IVXLC]+\.\s?\S/.test(t)){nr++;sub=0;out.push(t.replace(/^([IVXLC]+)\.\s?/,'$1. '));continue}
    if(caps(t)){nr++;sub=0;out.push(R(nr)+'. '+t);continue}
    out.push(/^[-•–]/.test(t)||/^\d+[.)]/.test(t)?t.replace(/^[•–]\s*/,'- '):'- '+t)}
  // prima sumă din contract devine câmpul automat de preț
  const k=out.findIndex(t=>/suma de\s*[\d.,\s]+\s*(RON|LEI|EURO|EUR|€)/i.test(t));
  if(k>=0)out[k]=out[k].replace(/suma de\s*[\d.,\s]+\s*(RON|LEI|EURO|EUR|€)/i,'suma de {pret}');
  return out}
$('mBase').onchange=()=>{if($('mBase').value==='fisier')$('mFile').click()};
$('mFile').onchange=async()=>{const f=$('mFile').files[0];$('mFile').value='';if(!f)return;let body;
  try{body=importBody(await fileParas(f))}catch(e){say(e.message==='format'?'Merge cu fișiere Word (.docx) sau text. Un PDF îl salvezi întâi ca Word.':'Nu am putut citi fișierul. Salvează-l din Word ca .docx și încearcă iar.',true);return}
  if(body.length<2){say('Nu am găsit text în fișier.',true);return}
  const n=$('mName').value.trim()||f.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').trim();
  // în modelul gol: după părți (blocul 4) vine textul tău; obiectul și valoarea goale se scot
  const m={id:uid('m'),nume:n,base:'gol',ov:{4:{add:body},5:{del:true},6:{del:true},7:{del:true},8:{del:true}}};
  (SET.modele??=[]).push(m);saveSet();$('mName').value='';$('mBase').value='nunta';$('newM').classList.add('hide');
  pickTip(m.id);edit=true;render(true);
  say('Model „'+n+'” creat din '+f.name+': '+body.length+' paragrafe. Părțile, semnăturile și acordul GDPR le pune aplicația. Înlocuiește prețul și datele din text cu câmpurile automate de sus.')};
$('mCreate').onclick=()=>{const n=$('mName').value.trim(),b=$('mBase').value;if(b==='fisier'){$('mFile').click();return}if(!n){say('Scrie un nume pentru model.',true);$('mName').focus();return}
  const m={id:uid('m'),nume:n,base:b,ov:b==='gol'?{}:cp(S.tip===b?ovs():SET.ov?.[b])};(SET.modele??=[]).push(m);saveSet();$('mName').value='';$('newM').classList.add('hide');
  pickTip(m.id);edit=true;render(true);say('Model nou: '+n+'. Modifică textul, apoi apasă „Păstrează modificările în model”.')};
$('tokRow').addEventListener('mousedown',e=>e.preventDefault());
$('tokRow').addEventListener('click',e=>{const b=e.target.closest('[data-tok]');if(!b)return;if(!document.activeElement?.isContentEditable){say('Dă întâi clic în paragraful unde vrei câmpul.',true);return}document.execCommand('insertText',false,'{'+b.dataset.tok+'}')});
$('ftReset').onclick=()=>{fm(cur()).ft={};saveSet();render();say('Textele modelului au revenit la original.')};
$('f_model').onchange=e=>{const f=cur();f.model=e.target.value;SET.fLast=f.model;saveSet();if(!f.lnEd)f.ln=invLines(f);render(true)};
for(const id of ['fm_nume','fm_col','fm_tva','fm_cota'])$(id).addEventListener('input',e=>{const m=fm(cur()),t=e.target;
  if(id==='fm_nume')m.nume=t.value||'Model';else if(id==='fm_col')m.col=t.value;else if(id==='fm_tva')m.tva=t.checked;else m.cota=t.value;
  saveSet();const f=cur();if(f&&!f.lnEd&&!f.emis)f.ln=invLines(f);render(id!=='fm_nume')});
$('fmCopy').onclick=()=>{const f=cur(),m=fm(f),n={...cp(m),id:uid('fm'),nume:m.nume+' (copie)'};fmods().push(n);f.model=n.id;SET.fLast=n.id;saveSet();render(true);$('fm_nume').focus();$('fm_nume').select();say('Model nou de factură. Dă-i un nume și modifică-l.')};
let fmArm=false;$('fmDel').onclick=()=>{const L=fmods();if(L.length<2){say('Trebuie să rămână cel puțin un model de factură.',true);return}
  if(!fmArm){fmArm=true;$('fmDel').textContent='Sigur? Apasă din nou';return}fmArm=false;$('fmDel').textContent='Șterge modelul';
  const f=cur(),id=fm(f).id;SET.fmod=L.filter(x=>x.id!==id);if(SET.fLast===id)SET.fLast='';f.model=SET.fmod[0].id;saveSet();render(true);say('Model șters.')};

document.querySelectorAll('[data-ctip]').forEach(b=>b.onclick=()=>{S.ctip=b.dataset.ctip;render(true)});
document.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>newInv(b.dataset.add));
document.addEventListener('input',e=>{const t=e.target;
  if(t.dataset.k){if(t.dataset.k==='dataC')S.dataCman=true;put(S,t.dataset.k,t.type==='checkbox'?t.checked:t.value);render();if(['moneda','pret','dataC'].includes(t.dataset.k))renderLn();return}
  if(t.dataset.i){const f=cur();if(!f)return;const k=t.dataset.i,v=t.type==='checkbox'?t.checked:t.value;
    if(k.startsWith('fc.')){f.clEd=true;f.emis||0;put(f,k,v)}else f[k]=v;
    sync();if(!f.lnEd)renderLn();render();return}
  if(t.dataset.pk){const x=S.pk[+t.dataset.pk];x[t.dataset.f]=t.type==='checkbox'?t.checked:t.value;render();const f=cur();if(f&&!f.lnEd&&f.pkDesc)renderLn();return}
  if(t.dataset.ln){const f=cur();f.lnEd=true;f.ln[+t.dataset.ln][t.dataset.f]=t.value;render();return}
  if(t.dataset.s){SET[t.dataset.s]=t.value;saveSet();render();return}
  if(t.id==='q')listClients();
});
document.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset;
  if(d.pkdel){S.pk.splice(+d.pkdel,1);render(true)}
  else if(d.lndel){const f=cur();f.lnEd=true;f.ln.splice(+d.lndel,1);render(true)}
  else if(d.add2)newInv(d.add2)
  else if(d.inv||d.doc){doc=d.inv||d.doc;edit=false;placing=false;hideWarn();render(true)}
  else if(d.tip)pickTip(d.tip)
  else if(d.newm){$('newM').classList.toggle('hide');$('mName').focus()}
  else if(d.mdel){if(mArm!==d.mdel){mArm=d.mdel;renderModels();return}SET.modele=SET.modele.filter(m=>m.id!==d.mdel);mArm=null;saveSet();render(true)}
  else if(d.invdel){if(delArm!==d.invdel){delArm=d.invdel;renderInvs();return}S.invs=S.invs.filter(x=>x.id!==d.invdel);delArm=null;render(true)}
  else if(d.preset){const p=SET.pachete[+d.preset];S.pk.forEach(x=>x.on=p.items.includes(x.n));for(const n of p.items)if(!S.pk.some(x=>x.n===n))S.pk.push({n,on:true,v:'✓'});
    if(p.pret){S.pret=p.pret;S.moneda=p.moneda}render(true);say('Pachet aplicat: '+p.nume)}
  else if(d.predel){SET.pachete.splice(+d.predel,1);saveSet();render(true)}
});
$('pkSave').onclick=()=>{const n=$('pkName').value.trim(),items=S.pk.filter(x=>x.on&&x.n).map(x=>x.n);
  if(!n){say('Scrie un nume pentru pachet.',true);$('pkName').focus();return}
  if(!items.length){say('Bifează întâi serviciile din pachet.',true);return}
  SET.pachete=(SET.pachete||[]).filter(p=>p.nume!==n);SET.pachete.push({nume:n,items,pret:S.pret,moneda:S.moneda});saveSet();$('pkName').value='';render(true);say('Pachet salvat: '+n)};
function goTo(id){
  if(id.startsWith('s_')){if(view!=='setari')setView('setari')}else if(view!=='work')setView('work');
  if(['c_den','c_sediu','c_cif','c_reg','c_repr','c_func','c_iban','c_banca','c_ftel','c_femail'].includes(id)&&S.ctip!=='firma'){S.ctip='firma';render(true)}
  if(id.startsWith('fc_'))$('fcDet').open=true;
  if(id.startsWith('pk:')){const r=$('pkBody').querySelector(`input[data-pk="${id.slice(3)}"][data-f="on"]`)?.closest('tr');if(!r)return;
    r.scrollIntoView({block:'center',behavior:'smooth'});const c=r.querySelector('input[data-f="on"]');setTimeout(()=>{c.focus({preventScroll:true});r.classList.remove('flash');void r.offsetWidth;r.classList.add('flash')},250);return}
  const el=$(id)||(/^ln/.test(id)?$('lnBody'):null);if(!el)return;
  el.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  const f=el.matches('input,textarea,select')?el:el.querySelector('input,textarea');
  setTimeout(()=>{f?.focus({preventScroll:true});const box=el.closest('label')||el;box.classList.remove('flash');void box.offsetWidth;box.classList.add('flash')},250);
}
$('docV').addEventListener('click',e=>{
  const ac=e.target.closest('[data-act]')?.dataset.act;
  if(ac==='upModel'){$('mFile').click();return}
  if(ac==='golModel'){$('mName').value='Contractul meu';$('mBase').value='gol';$('mCreate').click();return}
  const b=e.target.closest('[data-bx]');
  if(b){const O=ovs(),x=b.dataset.bx;
    if(x==='adel'){const [i,j]=b.dataset.ax.split(':');O[i].add.splice(+j,1)}
    else{const i=b.dataset.bi,o=(O[i]??={});
      if(x==='del')o.del=!o.del;else if(x==='reset')delete o.t;
      else{(o.add??=[]).push('');render();const ps=$('docV').querySelectorAll(`[data-ax^="${i}:"]`);const p=ps[ps.length-1];if(p){p.focus();getSelection().selectAllChildren(p);getSelection().collapseToEnd()}return}}
    render();return}
  if(edit)return;
  const t=e.target.closest('[data-go]');if(t)goTo(t.dataset.go)});
$('docV').addEventListener('focusin',e=>{const k=e.target;if(edit&&k.isContentEditable)k.dataset.o0=k.innerText});
$('docV').addEventListener('focusout',e=>{const k=e.target;if(!edit||!k.isContentEditable||k.dataset.o0==null)return;const t=k.innerText;
  if(t===k.dataset.o0)return;
  if(k.dataset.ft){const v=t.replace(/\s+$/,''),m=fm(cur());m.ft??={};if(v===FT[k.dataset.ft])delete m.ft[k.dataset.ft];else m.ft[k.dataset.ft]=v;saveSet();return}
  const O=ovs(),L=t.split(/\n+/).map(x=>x.trim()).filter(Boolean);
  if(k.dataset.ax){const [i,j]=k.dataset.ax.split(':');if(O[i]?.add)O[i].add.splice(+j,1,...(L.length?L:['']))}
  else if(k.dataset.bi){const o=(O[k.dataset.bi]??={});o.t=L[0]??'';if(L.length>1)o.add=[...L.slice(1),...(o.add||[])]}
  autosave();if(L.length>1)setTimeout(render,0)});

$('bEdit').onclick=()=>{edit=!edit;if(edit)placing=false;render()};
$('edReset').onclick=()=>{(S.ov??={})[S.tip]={};render();say('Contractul a revenit la textul modelului de bază.')};
$('edModel').onclick=()=>{document.activeElement?.blur?.();const m=SET.modele?.find(x=>x.id===S.tip);
  if(m)m.ov=cp(ovs());else (SET.ov??={})[S.tip]=cp(ovs());saveSet();say('Salvat în modelul „'+tipName(S.tip)+'”. Se aplică la contractele noi făcute cu el.')};
$('addPk').onclick=()=>{S.pk.push({n:'',on:true,v:'✓'});render(true);const ins=$('pkBody').querySelectorAll('input[data-f="n"]');ins[ins.length-1]?.focus()};
$('addLn').onclick=()=>{const f=cur();f.lnEd=true;f.ln.push({d:'',um:'BUC',q:'1',p:''});render(true)};
$('reLn').onclick=()=>{const f=cur();f.lnEd=false;f.emis&&(f.ln=invLines(f));render(true)};
$('reClient').onclick=()=>{const f=cur();f.clEd=false;f.fc=clientFromContract();render(true)};
$('bNou').onclick=async()=>{await doSave();S=blank();doc='c';lastSaved='';setView('work');say('Client nou.')};

/* ---------- verificare CIF (cifra de control) și Nr. Reg. Com. ---------- */
const cuiN=v=>String(v||'').toUpperCase().replace(/^\s*RO/,'').replace(/\s/g,'');
function cuiOk(v){const d=cuiN(v);if(!/^\d{2,10}$/.test(d))return false;const k='753217532',b=d.slice(0,-1).padStart(9,'0');
  let s=0;for(let i=0;i<9;i++)s+=+b[i]*+k[i];let c=s*10%11;if(c===10)c=0;return c===+d.slice(-1)}
// vechi: J32/2200/2019 · nou (din 2024): J2019002200325 · plus F/C pentru PFA și cooperative
const regOk=v=>{const r=String(v||'').trim().toUpperCase().replace(/\s/g,'');return /^[JFC]\d{1,2}\/\d{1,8}\/(19|20)\d{2}$/.test(r)||/^[JFC](19|20)\d{2}\d{6,9}$/.test(r)};
const normTxt=s=>String(s||'').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Z0-9]/g,'');
// după ANAF, compară cu ce e scris; noul format J nu e greșeală dacă e același număr
function regSame(a,b){const n=x=>{x=String(x||'').toUpperCase().replace(/\s/g,'');let m=/^([JFC])(\d+)\/(\d+)\/(\d{4})$/.exec(x);if(m)return m[1]+m[4]+'.'+(+m[3]);m=/^([JFC])(\d{4})(\d{6})(\d{2,3})$/.exec(x);if(m)return m[1]+m[2]+'.'+(+m[3]);return x};return n(a)===n(b)}
const ANAFD={};
function cifHints(){for(const [inp,h] of [['c_cif','cifHint'],['s_cif','sCifHint']]){const v=$(inp)?.value.trim(),el=$(h);if(!el)continue;
    el.style.color='var(--err)';el.textContent=v&&!cuiOk(v)?(/^\d{2,10}$/.test(cuiN(v))?'CIF greșit (cifra de control nu se potrivește)':'CIF-ul are doar cifre, eventual cu RO în față'):''}
  const r=$('c_reg')?.value.trim();if($('regHint'))$('regHint').textContent=r&&!regOk(r)?'Format: J32/2200/2019 sau J2019002200325':'';
  const d=ANAFD[cuiN(S.c.cif)];const box=$('anafDif');if(!box)return;
  if(S.ctip==='firma'&&d?.dif?.length){box.classList.remove('hide');box.innerHTML='<b>Diferă de ANAF:</b> '+d.dif.map(x=>esc(x)).join(' · ')+' <button class="sm" id="anafUse">Folosește datele ANAF</button>'}else box.classList.add('hide')}
function anafDiff(r){const c=S.c,dif=[];
  if(r.den&&c.den&&normTxt(r.den)!==normTxt(c.den))dif.push('denumire: '+r.den);
  if(r.reg&&c.reg&&!regSame(r.reg,c.reg))dif.push('Nr. Reg. Com.: '+r.reg);
  if(c.cif&&r.tva!==/^\s*RO/i.test(c.cif))dif.push(r.tva?'e plătitoare de TVA, CIF-ul se scrie '+r.cif:'nu e plătitoare de TVA, CIF-ul se scrie fără RO');
  if(r.stare&&/radiat|inactiv|suspend/i.test(r.stare))dif.push('stare: '+r.stare);
  return dif}
function anafFill(r,all){const c=S.c,set=(k,v)=>{if(v&&(all||!c[k]))c[k]=v};
  if(!c.den||normTxt(c.den)!==normTxt(r.den))set('den',r.den);set('reg',r.reg);set('sediu',r.adresa);if(!c.iban&&r.iban)c.iban=r.iban;if(!c.tel&&r.tel)c.tel=r.tel;if(all||!c.cif||cuiOk(c.cif))c.cif=r.cif}
// căutare automată: când CIF-ul scris e valid, se întreabă ANAF singur (o dată pe CIF)
let anafT=0;function anafAuto(){clearTimeout(anafT);const v=S.c.cif;if(S.ctip!=='firma'||!cuiOk(v))return;const k=cuiN(v);if(ANAFD[k])return;
  anafT=setTimeout(async()=>{if(cuiN(S.c.cif)!==k)return;$('anafCH').textContent='Caut la ANAF…';
    try{const r=await api.anaf(k);anafFill(r,false);ANAFD[k]={...r,dif:anafDiff(r)};$('anafCH').textContent=(r.stare?r.stare+' · ':'')+(r.tva?'plătitoare de TVA':'neplătitoare de TVA');render(true)}
    catch(e){ANAFD[k]={dif:[]};$('anafCH').textContent=e.status===404?'ANAF nu găsește acest CIF.':'ANAF nu răspunde acum; încearcă butonul.'}},700)}
document.addEventListener('click',e=>{if(e.target.id!=='anafUse')return;const d=ANAFD[cuiN(S.c.cif)];if(!d)return;anafFill(d,true);d.dif=[];render(true);say('Am pus datele de la ANAF.')});
document.addEventListener('input',e=>{if(e.target.id==='c_cif')anafAuto();if(['c_cif','s_cif','c_reg'].includes(e.target.id))cifHints()});

/* ---------- date firmă de la ANAF (registrul public, după CIF) ---------- */
async function anafGet(cif,btn,hint){const cui=String(cif||'').replace(/\D/g,'');
  if(cui.length<2||cui.length>10){say('Scrie întâi CIF-ul firmei.',true);return null}
  btn.disabled=true;hint.textContent='Caut la ANAF…';
  try{const r=await api.anaf(cui);hint.textContent=(r.stare?r.stare+' · ':'')+(r.tva?'plătitoare de TVA':'neplătitoare de TVA');return r}
  catch(e){hint.textContent='';say(e.message||'ANAF nu răspunde acum.',true);return null}finally{btn.disabled=false}}
$('anafC').onclick=async()=>{const r=await anafGet(S.c.cif,$('anafC'),$('anafCH'));if(!r)return;
  anafFill(r,true);ANAFD[cuiN(r.cif)]={...r,dif:[]};render(true);say('Date luate de la ANAF: '+r.den)};
$('anafS').onclick=async()=>{const r=await anafGet(SET.cif,$('anafS'),$('anafSH'));if(!r)return;
  const ch=[];if(r.den&&normTxt(r.den)!==normTxt(SET.den)){SET.den=r.den;ch.push('denumirea')}if(r.reg&&r.reg!==SET.reg){SET.reg=r.reg;ch.push('Nr. Reg. Com. → '+r.reg)}
  if(!SET.adresa&&r.adresa){SET.adresa=r.adresa;ch.push('adresa')}
  saveSet();render(true);say(ch.length?'Actualizat: '+ch.join(', '):'Datele firmei sunt deja la zi.')};

/* ---------- curs BNR direct de la bnr.ro ---------- */
async function getBnr(quiet){
  try{
    if(!bnr||bnr.zi!==today()){const r=await api.bnr();if(!(r.eur>3&&r.eur<10))throw 0;bnr={curs:r.eur.toFixed(4),data:fd(r.date),zi:today()}}
    const f=cur();if(f&&!f.emis&&(!quiet||!f.curs)){f.curs=bnr.curs;render(true);if(!quiet)say('Curs BNR din '+bnr.data+': '+bnr.curs)}
  }catch(e){if(!quiet)say('Nu am putut lua cursul de la BNR. Verifică internetul sau scrie-l manual.',true)}
}
$('bBnr').onclick=()=>getBnr(false);$('bBnr').classList.remove('hide');

/* ---------- buletin: citire locală pe Mac (fără internet) ---------- */
let ocrW=null;
async function ocrWorker(){if(ocrW)return ocrW;
  const base=new URL('vendor/ocr/',location.href).href;
  ocrW=await Tesseract.createWorker('ron+eng',1,{workerPath:base+'worker.min.js',corePath:base+'core',langPath:base+'lang',gzip:false,cacheMethod:'none',workerBlobURL:false});
  return ocrW}
function prep(file){return new Promise((res,rej)=>{const u=URL.createObjectURL(file),im=new Image();
  im.onload=()=>{const k=Math.min(2.5,Math.max(1,2000/Math.max(im.width,im.height)));const c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;
    const g=c.getContext('2d');g.filter='grayscale(1) contrast(1.35)';g.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c)};
  im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('img'))};im.src=u})}
async function readId(file){
  if(!file)return;
  $('ocrSt').textContent='Citesc buletinul…';$('drop').style.opacity=.6;
  try{
    const w=await ocrWorker();const cv=await prep(file);
    let {data}=await w.recognize(cv);let r=OCRCI.parseCI(data.text);
    if(!r.cnp||!r.nume){const c2=document.createElement('canvas');c2.width=cv.height;c2.height=cv.width;const g=c2.getContext('2d');g.translate(c2.width/2,c2.height/2);g.rotate(Math.PI/2);g.drawImage(cv,-cv.width/2,-cv.height/2);
      for(const c of [c2]){const d2=(await w.recognize(c)).data;const r2=OCRCI.parseCI(d2.text);if((r2.cnp?1:0)+(r2.nume?1:0)>(r.cnp?1:0)+(r.nume?1:0))r=r2}}
    const c=S.c;let n=0;
    for(const k of ['nume','cnp','adresa','ci']){const v=String(r[k]||'').trim();if(v){c[k]=v;n++}}
    S.ctip='pf';render(true);
    const miss=[!r.nume&&'numele',!r.cnp&&'CNP-ul',!r.adresa&&'domiciliul'].filter(Boolean);
    $('ocrSt').textContent=n?'Date preluate din buletin':'';
    if(!n)say('Nu am putut citi buletinul. Încearcă o poză mai clară, dreaptă, fără reflexii.',true);
    else if(c.cnp&&!cnpOk(c.cnp))say('Am completat datele, dar CNP-ul citit pare greșit. Verifică-l pe buletin.',true);
    else if(miss.length)say('Am completat ce am putut citi. Completează manual: '+miss.join(', ')+'.',true);
    else say('Datele din buletin au fost completate. Verifică-le.');
  }catch(e){$('ocrSt').textContent='';say('Citirea a eșuat. Încearcă din nou cu o poză JPG sau PNG.',true)}
  finally{$('drop').style.opacity=1;$('idFile').value=''}
}
$('idFile').onchange=e=>readId(e.target.files[0]);
const dr=$('drop');
dr.addEventListener('dragover',e=>{e.preventDefault();dr.classList.add('over')});
dr.addEventListener('dragleave',()=>dr.classList.remove('over'));
dr.addEventListener('drop',e=>{e.preventDefault();dr.classList.remove('over');const f=[...e.dataTransfer.files].find(f=>/^image\//.test(f.type));if(f)readId(f)});
document.addEventListener('paste',e=>{if(view!=='work'||S.ctip!=='pf')return;const f=[...(e.clipboardData?.files||[])].find(f=>/^image\//.test(f.type));if(f){e.preventDefault();readId(f)}});

/* ---------- salvare automată (în cont, pe server) ---------- */
let CL={};
function saveSet(){clearTimeout(saveSet.t);saveSet.t=setTimeout(()=>api.set('setari',JSON.parse(JSON.stringify(SET))).then(()=>{$('saveSt').textContent='Salvat'}).catch(e=>{$('saveSt').textContent='Nesalvat!';if(e.status===401)gate()}),400)}
let saveT,lastSaved='',saving=false;
let lastRun=0;function autosave(){clearTimeout(saveT);if(Date.now()-lastRun>3000){lastRun=Date.now();setTimeout(doSave,0)}else saveT=setTimeout(doSave,500)}
async function doSave(){clearTimeout(saveT);lastRun=Date.now();
  if(!who()&&!num(S.pret)&&!S.invs.length)return;
  const r={...JSON.parse(JSON.stringify(S)),nume:who()||'(fără nume)',upd:Date.now()};
  const j=JSON.stringify({...r,upd:0});if(j===lastSaved||saving)return;lastSaved=j;saving=true;
  CL[S.id]=r;const i=clients.findIndex(c=>c.id===r.id);i<0?clients.unshift(r):clients[i]=r;
  try{await api.putClient(r);$('saveSt').textContent='Salvat'}catch(e){$('saveSt').textContent='Nesalvat! Verifică internetul';lastSaved='';if(e.status===401)gate()}
  saving=false;
}
function migrate(c){c=JSON.parse(JSON.stringify(c));delete c.nume;delete c.upd;
  if(!c.invs){c.invs=[];if(c.f){const emis=parseInt(c.f.nr,10)<=(+SET.lastNr||0);c.invs.push({id:uid('f'),tip:'integral',nr:emis?c.f.nr:'',data:emis?c.f.data:'',serie:c.f.serie||'',emis,suma:'',curs:c.f.curs||'',pkDesc:!!c.f.pkDesc,ln:c.f.ln||[],lnEd:emis||!!c.f.lnEd,fc:c.fc||{},clEd:emis||!!c.f.clEd})}delete c.f;delete c.fc}
  c.cDl??=0;return c}
async function loadClients(){clients=Object.values(CL).map(c=>({...migrate(c),nume:c.nume,upd:c.upd})).sort((a,b)=>(b.upd||0)-(a.upd||0))}
let clArm=null;
async function listClients(){
  const q=($('q').value||'').toLowerCase();
  const L=clients.filter(c=>!q||String(c.nume).toLowerCase().includes(q));
  const box=$('clList');box.textContent='';
  if(!L.length){const p=document.createElement('p');p.className='hint';p.textContent='Niciun client încă. Clienții se salvează singuri pe măsură ce completezi.';box.append(p);return}
  const chip=(t,w)=>{const s=document.createElement('span');s.className='chip'+(w?' w':'');s.textContent=t;return s};
  for(const c of L){
    const row=document.createElement('div');row.className='cl';
    const info=document.createElement('div');info.style.flex='1';
    const nm=document.createElement('div');nm.style.fontWeight='600';nm.textContent=c.nume;
    const sub=document.createElement('div');sub.className='hint';sub.textContent=`${tipName(c.tip)} · contract ${fd(c.dataC)}${c.dataE?' · eveniment '+fd(c.dataE):''} · ${c.pret||'—'} ${c.moneda||''}`;
    const st=document.createElement('div');st.className='row';st.style.marginTop='6px';
    st.append(chip(c.cDl?'Contract descărcat':'Contract nedescărcat',!c.cDl));
    const em=(c.invs||[]).filter(x=>x.emis);for(const x of em)st.append(chip(`${x.serie||''}${x.nr} emisă`));
    const dr=(c.invs||[]).length-em.length;if(dr)st.append(chip(dr+(dr>1?' facturi ciornă':' factură ciornă'),true));
    const p=num(c.pret),fact=em.some(x=>x.tip==='final'||x.tip==='integral')?p:em.reduce((a,x)=>a+(+x.sumaF||0),0);
    if(p)st.append(fact>=p?chip('Facturat integral'):chip('De facturat: '+(p-fact)+' '+c.moneda,true));
    info.append(nm,sub,st);
    const o=document.createElement('button');o.className='sm';o.textContent='Deschide';o.onclick=async()=>{await doSave();S=migrate(c);doc='c';lastSaved=JSON.stringify({...JSON.parse(JSON.stringify(S)),nume:who()||'(fără nume)',upd:0});setView('work');say('Am deschis: '+c.nume)};
    const d=document.createElement('button');d.className='sm';d.textContent=clArm===c.id?'Sigur? Apasă din nou':'Șterge';d.onclick=async()=>{if(clArm!==c.id){clArm=c.id;d.textContent='Sigur? Apasă din nou';return}
      try{await api.delClient(c.id)}catch(e){say('Nu am putut șterge: '+e.message,true);return}delete CL[c.id];await loadClients();
      if(S.id===c.id){S=blank();doc='c';lastSaved=''}clArm=null;listClients()};
    row.append(info,o,d);box.append(row);
  }
}

/* ---------- pornire ---------- */

async function fetchAll(){
  const s=await api.get('setari');if(s)SET={...DEFSET,...s};else FIRST=true;
  const L=await api.listClients();CL={};for(const c of L||[])if(c&&c.id)CL[c.id]=c;
  fmods();await loadClients()}
async function start(){
  await fetchAll();
  // prima pornire în cont: dacă aplicația de Mac are date vechi, le aduc în cont
  // aplicația de Mac: clienții vechi (de dinainte de cont) se mută o singură dată în cont; nimic nu se suprascrie
  if(api.native){try{const ld=await api.localData();if(ld){let n=0;
    if(FIRST&&ld.setari){const sg=SET.sig;SET={...DEFSET,...ld.setari,sig:sg||ld.setari.sig||''};FIRST=false;await api.set('setari',SET)}
    for(const c of Object.values(ld.clienti||{}))if(c&&c.id&&!CL[c.id]){CL[c.id]=c;try{await api.putClient(c);n++}catch(e){}}
    await window.native.localDone?.();if(n){await loadClients();setTimeout(()=>say('Am mutat în cont '+n+(n>1?' clienți':' client')+' din vechea aplicație de Mac.'),500)}}}catch(e){}}
  try{$('ver').textContent='v'+(await api.version())}catch(e){}
  S=blank();setView('work');
  if(FIRST||!SET.den){$('first').classList.remove('hide')}
}
// când revii în aplicație de pe alt dispozitiv, iau ultimele date
let lastSync=Date.now();
async function resync(){if(document.hidden||Date.now()-lastSync<20000)return;lastSync=Date.now();
  try{await doSave();const s=await api.get('setari');if(s){const sg=JSON.stringify(s);if(sg!==JSON.stringify(SET)&&document.activeElement?.tagName!=='INPUT'){SET={...DEFSET,...s};fmods()}}
    const L=await api.listClients();CL={};for(const c of L||[])if(c&&c.id)CL[c.id]=c;await loadClients();
    const mine=CL[S.id];if(mine&&mine.upd>(S._upd||0)&&JSON.stringify({...migrate(mine),nume:0,upd:0})!==JSON.stringify({...S,nume:0,upd:0})&&!document.activeElement?.matches?.('input,textarea,[contenteditable]')){S=migrate(mine);lastSaved=''}
    if(view==='clienti')listClients();render(true)}catch(e){if(e.status===401)gate()}}
document.addEventListener('visibilitychange',resync);
// site-ul se actualizează singur; dacă a primit o versiune nouă, o încarc când nu lucrezi la nimic
async function webUpdate(){try{const r=await fetch(new URL('api.php?a=update',location.href),{credentials:'same-origin',cache:'no-store'}).then(r=>r.json());
  if(r&&r.updated){await doSave();$('updTxt').textContent='Acte s-a actualizat la versiunea '+r.updated+'.';$('updGo').textContent='Reîncarcă';$('updGo').onclick=()=>location.reload();$('upd').classList.remove('hide')}}catch(e){}}
setTimeout(webUpdate,4000);setInterval(webUpdate,3600*1000);window.addEventListener('focus',resync);
function gate(msg,setup){$('appRoot').classList.add('hide');$('gate').classList.remove('hide');$('gSetup').classList.toggle('hide',!setup);$('gInvL').classList.toggle('hide',!!setup);
  $('gateTxt').textContent=setup?'Prima pornire: creează contul de administrator cu cheia de instalare.':'Ai nevoie de un link de invitație. Dacă ai primit unul, deschide-l pe acest dispozitiv sau lipește-l aici.';$('gErr').textContent=msg||'';$('gGo').dataset.setup=setup?'1':''}
$('gGo').onclick=async()=>{$('gErr').textContent='';$('gGo').disabled=true;
  try{if($('gGo').dataset.setup){await api.setup($('gKey').value.trim(),$('gName').value.trim())}
    else{const v=$('gInv').value.trim(),m=/invite=([\w-]+)/.exec(v);await api.join(m?m[1]:v)}
    await boot()}catch(e){$('gErr').textContent=e.message}finally{$('gGo').disabled=false}};
$('gInv').addEventListener('keydown',e=>{if(e.key==='Enter')$('gGo').click()});
async function boot(){
  const q=new URLSearchParams(location.search),inv=q.get('invite');
  if(inv){try{await api.join(inv)}catch(e){history.replaceState(null,'',location.pathname);return gate(e.message)}history.replaceState(null,'',location.pathname)}
  try{ME=await api.me()}catch(e){return gate('Nu mă pot conecta la server. Verifică internetul și reîncarcă.')}
  if(!ME.id){gate('',ME.setup);const k=q.get('setup');if(k&&ME.setup){$('gKey').value=k;history.replaceState(null,'',location.pathname);$('gName').focus()}return}
  $('gate').classList.add('hide');$('appRoot').classList.remove('hide');
  try{await start()}catch(e){say('Nu am putut încărca datele: '+e.message,true)}
}
let FIRST=false;
$('firstGo').onclick=()=>{$('first').classList.add('hide');saveSet();setView('setari');goTo('s_den')};
$('sImp').onclick=()=>$('bImport').click();
$('firstImp').onclick=()=>{$('first').classList.add('hide');$('bImport').click()};
$('bExport').onclick=async()=>{await doSave();const st={...SET};delete st.sig;const p=await api.exportBackup({app:'Acte',v:1,data:new Date().toISOString(),setari:st,clienti:CL});if(p)say('Backup salvat: '+p)};
$('bImport').onclick=async()=>{let d;try{d=await api.importBackup()}catch(e){say('Fișierul nu e un backup Acte valid.',true);return}if(!d)return;
  if(!d.setari&&!d.clienti){say('Fișierul nu e un backup Acte valid.',true);return}
  if(d.setari){const sg=SET.sig;SET={...DEFSET,...d.setari,sig:sg||d.setari.sig||''};saveSet()}
  if(d.clienti){for(const c of Object.values(d.clienti)){if(c&&c.id){CL[c.id]=c;try{await api.putClient(c)}catch(e){}}}}
  await loadClients();S=blank();lastSaved='';doc='c';$('first').classList.add('hide');setView('work');render(true);const n=Object.keys(d.clienti||{}).length;say('Backup importat: datele firmei'+(n?' și '+n+(n>1?' clienți':' client'):'')+'. Contractul de mai jos e actualizat.')};
$('bDocs').onclick=()=>api.openDocs();
if(!api.native){$('bDocs').classList.add('hide')}else $('pdfWhere').textContent='Pe Mac, PDF-urile se salvează în Documente › Acte.';
function showLink(name,link){$('linkFor').textContent='Link pentru '+name+':';$('linkVal').value=link;$('linkBox').classList.remove('hide')}
$('linkCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('linkVal').value);say('Link copiat.')}catch(e){$('linkVal').select();say('Selectează și copiază linkul.',true)}};
let uArm=null;
async function renderAcc(){if(!ME)return;$('meName').textContent='Conectat: '+ME.name;$('addUserRow').classList.toggle('hide',!ME.admin);
  const box=$('userList');box.textContent='';if(!ME.admin)return;
  let L=[];try{L=await api.users()}catch(e){return}
  for(const u of L){const r=document.createElement('div');r.className='cl';
    const i=document.createElement('div');i.style.flex='1';const n=document.createElement('div');n.style.fontWeight='600';n.textContent=u.name+(u.me?' (tu)':'');
    const h=document.createElement('div');h.className='hint';h.textContent=(u.active?(u.devices?u.devices+(u.devices>1?' dispozitive':' dispozitiv'):'niciun dispozitiv încă'):'acces scos')+(u.seen?' · ultima dată '+new Date(u.seen*1000).toLocaleDateString('ro-RO'):'');
    i.append(n,h);r.append(i);
    if(!u.me){const b1=document.createElement('button');b1.className='sm';b1.textContent=u.active?'Link nou':'Redă accesul';
      b1.onclick=async()=>{try{if(!u.active)await api.revoke(u.id,true);const x=await api.invite(u.id);showLink(u.name,x.link);renderAcc()}catch(e){say(e.message,true)}};
      r.append(b1);
      if(u.active){const b2=document.createElement('button');b2.className='sm';b2.textContent=uArm===u.id?'Sigur? Apasă din nou':'Scoate accesul';
        b2.onclick=async()=>{if(uArm!==u.id){uArm=u.id;b2.textContent='Sigur? Apasă din nou';return}uArm=null;try{await api.revoke(u.id);say('Acces scos pentru '+u.name+'. Datele lui rămân, dar nu mai poate intra.');renderAcc()}catch(e){say(e.message,true)}};r.append(b2)}}
    box.append(r)}}
$('nuAdd').onclick=async()=>{const n=$('nuName').value.trim();if(!n){say('Scrie numele persoanei.',true);$('nuName').focus();return}
  try{const x=await api.addUser(n);$('nuName').value='';showLink(n,x.link);renderAcc()}catch(e){say(e.message,true)}};
$('myLink').onclick=async()=>{try{const x=await api.invite();showLink('alt dispozitiv al tău',x.link)}catch(e){say(e.message,true)}};
let outArm=false;$('outOthers').onclick=async()=>{if(!outArm){outArm=true;$('outOthers').textContent='Sigur? Apasă din nou';return}outArm=false;$('outOthers').textContent='Deconectează-mi celelalte dispozitive';
  try{await api.devicesOut();say('Celelalte dispozitive au fost deconectate.');renderAcc()}catch(e){say(e.message,true)}};
let loArm=false;$('logout').onclick=async()=>{if(!loArm){loArm=true;$('logout').textContent='Sigur? Apasă din nou';return}loArm=false;await doSave();try{await api.logout()}catch(e){}ME=null;gate('Ai ieșit din cont.')};
function renderSig(){const has=!!SET.sig;$('sigImg').style.display=has?'block':'none';$('sigNone').style.display=has?'none':'block';if(has)$('sigImg').src=SET.sig;
  $('sigC').checked=has&&SET.sigC!==false;$('sigF').checked=has&&!!SET.sigF;$('sigC').disabled=$('sigF').disabled=$('sigDel').disabled=!has}
function cleanSig(file){return new Promise((res,rej)=>{const u=URL.createObjectURL(file),im=new Image();
  im.onload=()=>{const k=Math.min(1,1600/Math.max(im.width,im.height)),W=Math.round(im.width*k),H=Math.round(im.height*k);
    const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.drawImage(im,0,0,W,H);URL.revokeObjectURL(u);
    const d=g.getImageData(0,0,W,H),p=d.data;
    // albul hârtiei din poză
    let wr=0,wg=0,wb=0,wn=0;for(let i=0;i<p.length;i+=16){if((p[i]+p[i+1]+p[i+2])/3>200&&p[i+3]>250){wr+=p[i];wg+=p[i+1];wb+=p[i+2];wn++}}
    const Wc=wn?[wr/wn,wg/wn,wb/wn]:[255,255,255];
    let x0=W,y0=H,x1=0,y1=0,n=0;
    for(let i=0;i<p.length;i+=4){
      let a=0;for(let c2=0;c2<3;c2++)a=Math.max(a,(Wc[c2]-p[i+c2])/Math.max(Wc[c2],1));
      a=Math.min(1,Math.max(0,(a-.04)/.96))*(p[i+3]/255);
      if(a<.02){p[i+3]=0;continue}
      for(let c2=0;c2<3;c2++)p[i+c2]=Math.round(Math.min(255,Math.max(0,Wc[c2]-(Wc[c2]-p[i+c2])/a)));
      p[i+3]=Math.round(a*255);
      if(a>.2){n++;const j=i/4,x=j%W,y=(j-x)/W;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
    if(!n){rej(new Error('gol'));return}
    g.putImageData(d,0,0);const pd=16;x0=Math.max(0,x0-pd);y0=Math.max(0,y0-pd);x1=Math.min(W-1,x1+pd);y1=Math.min(H-1,y1+pd);
    const s2=Math.min(1,900/Math.max(x1-x0,y1-y0)),o=document.createElement('canvas');o.width=Math.round((x1-x0)*s2);o.height=Math.round((y1-y0)*s2);
    const og=o.getContext('2d');og.imageSmoothingQuality='high';og.drawImage(c,x0,y0,x1-x0,y1-y0,0,0,o.width,o.height);res(o.toDataURL('image/png'))};
  im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('img'))};im.src=u})}
$('sigFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{SET.sig=await cleanSig(f);if(SET.sigC===undefined)SET.sigC=true;saveSet();renderSig();render();say('Semnătura a fost salvată. Apare pe contracte la Prestator.')}
  catch(err){say('Nu am găsit semnătura în poză. Încearcă o poză pe fundal alb.',true)}};
/* ---------- semnătura: așezare liberă pe document ---------- */
let placing=false;
const K={c:{x:511.28/612,y:.75},f:{x:523.28/612,y:.75}};
const spKey=()=>{const f=cur();return f?'f:'+fm(f).id:'c:'+S.tip};
const sigOn=()=>!!SET.sig&&(cur()?!!SET.sigF:SET.sigC!==false);
function defSp(){const f=cur();
  if(f)return [{a:'sl',dx:250,dy:16,w:110}];
  const box=document.createElement('div');box.innerHTML=cHtml(false);
  return [...box.querySelectorAll('.sig')].map(e=>({a:e.dataset.a,...(e.textContent.includes('PRESTATOR,')?{dx:0,dy:60,w:90}:{dx:0,dy:22,w:80})}))}
const oldDef=L=>Array.isArray(L)&&L.length&&L.every(p=>(p.dx===0&&p.w===150&&(p.dy===56||p.dy===20))||(p.dx===0&&p.dy===16&&p.w===100)||(p.dx===78&&p.dy===2&&p.w===88));
const sps=()=>{const L=(SET.sp??={})[spKey()];return L&&!oldDef(L)?L:defSp()};
function anchorEl(doc,a){let el=doc.querySelector(`[data-a="${CSS.escape(a)}"]`);if(el)return el;
  const m=/^b(\d+)$/.exec(a||'');if(m)for(let i=+m[1]-1;i>=0;i--){el=doc.querySelector(`[data-a="b${i}"]`);if(el)return el}return null}
function placeSigs(){const doc=$('docV');doc.querySelectorAll('.sgo').forEach(e=>e.remove());
  if(!SET.sig||!(sigOn()||placing))return;
  const dr=doc.getBoundingClientRect(),pl=parseFloat(getComputedStyle(doc).paddingLeft);
  sps().forEach((p,i)=>{const a=anchorEl(doc,p.a);if(!a)return;const ar=a.getBoundingClientRect();
    const w=document.createElement('div');w.className='sgo'+(placing?' mv':'');w.dataset.i=i;
    w.style.left=(pl+p.dx)+'px';w.style.top=(ar.top-dr.top+p.dy)+'px';w.style.width=p.w+'px';
    w.innerHTML=`<img src="${SET.sig}" alt="Semnătură" draggable="false">`+(placing?'<button class="x" aria-label="Scoate semnătura">✕</button><span class="rz" aria-hidden="true"></span>':'');
    doc.append(w)})}
function nearest(doc,y){const dr=doc.getBoundingClientRect();let best=null,bt=-1e9;
  doc.querySelectorAll('[data-a]').forEach(e=>{const t=e.getBoundingClientRect().top-dr.top;if(t<=y+2&&t>bt&&e.offsetParent){bt=t;best=e}});
  if(!best){best=doc.querySelector('[data-a]');bt=best?best.getBoundingClientRect().top-dr.top:0}
  return {a:best?.dataset.a,top:bt}}
function saveSp(L){(SET.sp??={})[spKey()]=L;saveSet()}
function spFromBox(box){const doc=$('docV'),dr=doc.getBoundingClientRect(),pl=parseFloat(getComputedStyle(doc).paddingLeft);
  const r=box.getBoundingClientRect(),y=r.top-dr.top,n=nearest(doc,y);
  return {a:n.a,dx:Math.round(r.left-dr.left-pl),dy:Math.round(y-n.top),w:Math.round(r.width)}}
$('docV').addEventListener('pointerdown',e=>{if(!placing)return;const doc=$('docV');
  const box=e.target.closest('.sgo');
  if(e.target.closest('.x')){const L=[...sps()];L.splice(+box.dataset.i,1);saveSp(L);placeSigs();return}
  if(!box){e.preventDefault();const dr=doc.getBoundingClientRect(),pl=parseFloat(getComputedStyle(doc).paddingLeft);
    const y=e.clientY-dr.top-30,n=nearest(doc,y);const L=[...sps(),{a:n.a,dx:Math.round(e.clientX-dr.left-pl-75),dy:Math.round(y-n.top),w:150}];saveSp(L);placeSigs();return}
  e.preventDefault();const rz=e.target.closest('.rz'),sx=e.clientX,sy=e.clientY,ol=box.offsetLeft,ot=box.offsetTop,ow=box.offsetWidth;
  box.setPointerCapture(e.pointerId);box.classList.add('drag');
  const mv=ev=>{if(rz)box.style.width=Math.max(50,Math.min(500,ow+ev.clientX-sx))+'px';else{box.style.left=(ol+ev.clientX-sx)+'px';box.style.top=(ot+ev.clientY-sy)+'px'}};
  const up=()=>{box.removeEventListener('pointermove',mv);box.removeEventListener('pointerup',up);box.classList.remove('drag');
    const L=[...sps()];L[+box.dataset.i]=spFromBox(box);saveSp(L);placeSigs()};
  box.addEventListener('pointermove',mv);box.addEventListener('pointerup',up)});
$('bSig').onclick=()=>{if(!SET.sig){setView('setari');goTo('sigFile');say('Încarcă întâi semnătura.',true);return}
  placing=!placing;if(placing){edit=false;if(cur())SET.sigF=true;else SET.sigC=true;saveSet()}render()};
$('spReset').onclick=()=>{delete (SET.sp??={})[spKey()];saveSet();placeSigs();say('Semnătura a revenit la locul obișnuit.')};
$('spOff').onclick=()=>{if(cur())SET.sigF=false;else SET.sigC=false;placing=false;saveSet();render();say('Semnătura nu mai apare pe '+(cur()?'facturi':'contracte')+'.')};
// în PDF: imaginile plutesc peste text, ancorate la același bloc ca în previzualizare
function pdfSigs(kind){if(!sigOn())return {};const k=K[kind],M={};
  for(const p of sps()){if(!p.a)continue;(M[p.a]??=[]).push({image:SET.sig,width:p.w*k.x,relativePosition:{x:p.dx*k.x,y:p.dy*k.y}})}return M}
function withSig(node,imgs){if(!imgs?.length)return node;const top=(node.margin?.[1])||0;
  imgs=imgs.map(i=>({...i,relativePosition:{x:i.relativePosition.x,y:i.relativePosition.y+top}}));
  const w={stack:[...imgs,node]};if(node.pageBreak){w.pageBreak=node.pageBreak;delete node.pageBreak}if(node.headlineLevel)w.headlineLevel=node.headlineLevel;if(node.unbreakable)w.unbreakable=true;return w}

$('spDone').onclick=()=>{placing=false;render()};
$('sigDel').onclick=()=>{SET.sig='';saveSet();renderSig();render();say('Semnătura a fost ștearsă.')};
$('sigC').onchange=e=>{SET.sigC=e.target.checked;saveSet();render()};
$('sigF').onchange=e=>{SET.sigF=e.target.checked;saveSet();render()};
api.onUpdateError(m=>{$('updTxt').textContent=m;$('updGo').classList.add('hide');$('upd').classList.remove('hide')});
api.onUpdateReady(i=>{$('updGo').classList.remove('hide');$('updTxt').textContent='Acte '+i.version+' e pregătită. Se instalează singură când închizi aplicația, sau acum:';$('upd').classList.remove('hide')});
$('updGo').onclick=async()=>{await doSave();$('updGo').disabled=true;$('updGo').textContent='Repornesc…';
  try{await api.installUpdate()}catch(e){$('updGo').disabled=false;$('updGo').textContent='Încearcă din nou';say(String(e?.message||e).replace(/^Error invoking remote method '[^']+': (Error: )?/,''),true)}};
api.onMenu(async c=>{if(c==='nou')$('bNou').click();else if(c==='pdf'){if(view!=='work')setView('work');download(false)}else if(c==='setari')setView('setari');else if(c==='export')$('bExport').click();else if(c==='import')$('bImport').click()});
window.addEventListener('beforeunload',()=>{doSave()});
if(api.native)document.body.classList.add('mac');
boot();
}
