(function(){
"use strict";
var $=function(s,r){return (r||document).querySelector(s)}, $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
function css(k){return getComputedStyle(document.documentElement).getPropertyValue(k).trim()}
function fmt(x,d){if(!isFinite(x))return "–";return Math.abs(x)>=100?Math.round(x).toLocaleString("en-US"):x.toFixed(d===undefined?1:d)}

/* ---------- navigation ---------- */
var slides=$$(".slide"), cur=0, redraws={};
var toc=$("#toc"), group=null;
slides.forEach(function(s,i){
  var g=s.dataset.group;
  if(g!==group){group=g;var h=document.createElement("h4");var sec=s.dataset.sec;var col=sec==="s1"?"var(--s1)":sec==="s2"?"var(--s2)":sec==="s3"?"var(--s3)":"var(--accent)";h.innerHTML='<i style="background:'+col+'"></i>'+g;toc.appendChild(h)}
  var a=document.createElement("a");a.href="#"+s.id;a.innerHTML="<em>"+String(i+1).padStart(2,"0")+"</em>"+s.dataset.title;
  a.addEventListener("click",function(e){e.preventDefault();go(i)});toc.appendChild(a);
});
var links=$$("a",toc);
function go(i,noHash){
  cur=Math.max(0,Math.min(slides.length-1,i));
  slides.forEach(function(s,k){s.classList.toggle("on",k===cur)});
  links.forEach(function(a,k){a.classList.toggle("on",k===cur)});
  var s=slides[cur];
  $("#crumb").textContent=s.dataset.group+" · "+s.dataset.title;
  $("#pos").textContent=(cur+1)+" / "+slides.length;
  $("#prog").style.width=((cur+1)/slides.length*100)+"%";
  if(!noHash){try{history.replaceState(null,"","#"+s.id)}catch(e){location.hash=s.id}}
  if(redraws[s.id])redraws[s.id]();
  if(typeof fit==="function")fit();
  if(window.matchMedia("(max-width:860px)").matches&&!noHash){try{window.scrollTo({top:Math.max(0,$("#stage").getBoundingClientRect().top+window.scrollY-60)})}catch(e){}}
  if(document.activeElement&&document.activeElement.blur&&s.contains(document.activeElement)===false)document.activeElement.blur();
}
function byId(id){for(var i=0;i<slides.length;i++)if(slides[i].id===id)return i;return -1}
$("#prev").onclick=function(){go(cur-1)}; $("#next").onclick=function(){go(cur+1)};
document.addEventListener("keydown",function(e){
  var t=e.target.tagName; if(t==="INPUT"||t==="SELECT"||t==="TEXTAREA")return;
  if(e.key==="ArrowRight"||e.key==="PageDown"){go(cur+1);e.preventDefault()}
  else if(e.key==="ArrowLeft"||e.key==="PageUp"){go(cur-1);e.preventDefault()}
  else if(e.key==="Home"){go(0)} else if(e.key==="End"){go(slides.length-1)}
  else if(e.key==="h"||e.key==="H"){var d=$$("details.hint",slides[cur]).filter(function(x){return x.offsetParent!==null});var open=d.some(function(x){return !x.open});d.forEach(function(x){x.open=open})}
});
$$("[data-go]").forEach(function(b){b.addEventListener("click",function(){var k=byId(b.dataset.go);if(k>=0)go(k)})});
window.addEventListener("hashchange",function(){var k=byId(location.hash.slice(1));if(k>=0&&k!==cur)go(k,true)});



/* ---------- auto-fit: a board never overflows its 16:9 frame ---------- */
var NARROW=window.matchMedia("(max-width:860px)");
function fit(){
  var s=slides[cur]; if(!s)return;
  s.style.fontSize="";
  if(NARROW.matches)return;
  var base=parseFloat(getComputedStyle(s).fontSize), f=1;
  for(var i=0;i<14&&s.scrollHeight>s.clientHeight+1;i++){f-=0.03;s.style.fontSize=(base*f).toFixed(2)+"px"}
}
var fitT=null;
window.addEventListener("resize",function(){clearTimeout(fitT);fitT=setTimeout(function(){slides.forEach(function(x){x.style.fontSize=""});fit()},60)});
document.addEventListener("toggle",function(){fit()},true);

/* ---------- drawer (medium widths) ---------- */
var appEl=$(".app"), scrim=$("#scrim");
function drawer(open){appEl.classList.toggle("open",open);scrim.hidden=!open;$("#menu").setAttribute("aria-expanded",String(open))}
$("#menu").onclick=function(){drawer(!appEl.classList.contains("open"))};
scrim.onclick=function(){drawer(false)};
document.addEventListener("keydown",function(e){if(e.key==="Escape")drawer(false)});
links.forEach(function(a){a.addEventListener("click",function(){drawer(false)})});

/* ---------- level + theme ---------- */
var notes={"1":"Gợi ý vừa đủ để hoàn thành. Đổi mức bất cứ lúc nào.","2":"Thêm câu hỏi đào sâu và gợi ý cho phần lõi.","3":"Mở cả thử thách: YOLOX, 3.14t, kiến trúc nhiều tầng."};
function setLevel(v){document.body.dataset.level=v;$$(".lvl button").forEach(function(b){b.setAttribute("aria-pressed",String(b.dataset.lv===v))});$("#lvl-note").textContent=notes[v];store("lab17-level",v);if(typeof fit==="function")fit()}
$$(".lvl button").forEach(function(b){b.onclick=function(){setLevel(b.dataset.lv)}});
setLevel(store("lab17-level")||"1");
function applyTheme(t){if(t)document.documentElement.dataset.theme=t;var dark=t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches;$("#theme").textContent=dark?"☀ sáng":"☾ tối";redrawAll()}
$("#theme").onclick=function(){var dark=document.documentElement.dataset.theme?document.documentElement.dataset.theme==="dark":matchMedia("(prefers-color-scheme: dark)").matches;var t=dark?"light":"dark";store("lab17-theme",t);applyTheme(t)};
function redrawAll(){Object.keys(redraws).forEach(function(k){try{redraws[k]()}catch(e){}})}
try{matchMedia("(prefers-color-scheme: dark)").addEventListener("change",function(){if(!document.documentElement.dataset.theme)redrawAll()})}catch(e){}

function seg(groupSel,attr,cb){$$(groupSel).forEach(function(b){b.addEventListener("click",function(){var key=b.dataset[attr];$$(groupSel).filter(function(x){return x.dataset[attr]===key||attr==="v"}).forEach(function(x){if(x.parentNode===b.parentNode)x.setAttribute("aria-pressed",String(x===b))});cb(b)})})}

/* ---------- day timeline ---------- */
var tlText={
 pre:["Tối hôm trước · 15–20′","<ul class='tight'><li>Tạo <code>submission/student.txt</code> gồm một dòng MSSV, dùng cùng giá trị trên GPU và laptop trước khi đo.</li><li>Colab/Kaggle: <code>python run.py check env</code> và <code>python run.py s1 data</code>.</li><li>Laptop: <code>pip install -r requirements.txt</code> rồi <code>python run.py check local</code>.</li><li>Nộp <code>results/env.json</code> và <code>results/local.json</code>, để TA biết ai chưa có GPU trước 11:00.</li></ul>"],
 brief:["11:00 · brief 5′","Bấm chạy <code>s1 bench --tag baseline</code> ngay. Baseline chạy trong lúc bạn đọc đề, nên đừng để GPU ngồi chờ."],
 s1:["① Một GPU · 40′","<ul class='tight'><li>Đọc stack, trả lời 2 câu trong <code>STACK.md</code>.</li><li>Profile → sửa một thứ → bench, ít nhất 3 lượt có speed-up thật.</li><li>Xuất <code>results/s1.json</code> rồi tải về laptop.</li></ul>"],
 s2:["② Một cụm · 40′","<ul class='tight'><li>Ghi dự đoán <b>trước</b>, rồi chạy matrix.</li><li>Sửa spawn và pickle, viết async, đo đường scaling.</li><li>Sửa shard, viết <code>policy_queue</code>, rồi export.</li></ul>"],
 s3:["③ Thiết kế · 20′","Chọn ứng dụng, trả lời 8 câu hỏi, dùng số từ ① và ②. Máy tính sizing ở trang 13 giúp phần số liệu."],
 sub:["Kiểm tiến độ · 15′","<code>status</code> → <code>s3 check</code> → <code>grade</code> → commit → push. Chọn sẵn một con số để giải thích trong vấn đáp. Hoàn thiện báo cáo cá nhân và tự nộp link repo trên LMS trước <b>23:59 GMT+7 ngày học Day17</b>; xem <a href='../SUBMISSION.md'>SUBMISSION.md</a>."]};
function tl(k){$$("#tl button").forEach(function(b){b.setAttribute("aria-pressed",String(b.dataset.k===k))});$("#tl-detail").innerHTML="<h3>"+tlText[k][0]+"</h3><div>"+tlText[k][1]+"</div>"}
$$("#tl button").forEach(function(b){b.onclick=function(){tl(b.dataset.k)}}); tl("s1");

/* ---------- stack tower ---------- */
var towerText={
 hw:["GPU","Kiến trúc quyết định kernel nào chạy được. T4 là <code>sm_75</code>: có tensor core fp16, không có đường nhanh cho bf16.","<code>torch.cuda.get_device_capability()</code>","Image chỉ build cho <code>sm_90</code> → \"no kernel image is available\"."],
 kmd:["Kernel driver","Module nhân của hệ điều hành, đi kèm <code>nvidia-smi</code>. Dòng \"CUDA Version\" là mức tối đa driver này hỗ trợ.","<code>nvidia-smi</code>","Update driver mà chưa reboot → \"Driver/library version mismatch\"."],
 umd:["User-mode driver","<code>libcuda</code> mà runtime gọi vào. Phải cùng phiên bản với kernel driver, và container lấy nó từ host qua container toolkit.","<code>nvidia-smi</code> · <code>ldconfig -p | grep libcuda</code>","Container báo \"could not select device driver … [[gpu]]\" → thiếu toolkit hoặc CDI."],
 rt:["CUDA runtime","Đi kèm wheel PyTorch, nên thường bạn không cần cài CUDA toolkit.","<code>torch.version.cuda</code>","Runtime mới hơn mức driver hỗ trợ → \"CUDA driver version is insufficient\"."],
 lib:["Thư viện","Thư viện toán và giao tiếp: cuDNN (conv), cuBLAS (GEMM), NCCL (giữa các GPU).","<code>torch.backends.cudnn.version()</code>","<code>cudnn.benchmark</code> chọn thuật toán conv nhanh nhất cho shape cố định."],
 fw:["Framework","PyTorch và wheel của nó. Bản <code>+cpu</code> không bao giờ thấy GPU.","<code>torch.__version__</code> · <code>torch.cuda.is_available()</code>","Cài nhầm wheel CPU-only → <code>is_available()</code> trả về <code>False</code> dù <code>nvidia-smi</code> vẫn chạy."]};
function tower(k){$$("#tower button").forEach(function(b){b.setAttribute("aria-pressed",String(b.dataset.k===k))});var t=towerText[k];$("#tower-detail").innerHTML="<h3>"+t[0]+"</h3><p>"+t[1]+"</p><p class='note' style='margin-top:.4em'>xem bằng: "+t[2]+"</p><p style='margin-top:.4em'><span class='wrong'>hỏng điển hình:</span> "+t[3]+"</p>"}
$$("#tower button").forEach(function(b){b.onclick=function(){tower(b.dataset.k)}}); tower("hw");
$$("#q1 button").forEach(function(b){b.onclick=function(){$$("#q1 button").forEach(function(x){x.style.borderColor=x.dataset.ok==="1"?"var(--ok)":(x===b?"var(--bad)":"")});$("#q1 .why").hidden=false;$("#q1 .why").insertAdjacentHTML("afterbegin",b.dataset.ok==="1"?"<span class='right'>Đúng. </span>":"<span class='wrong'>Chưa đúng. </span>");b.parentNode.querySelectorAll(".why span").forEach(function(s,i){if(i>0)s.remove()})}});


/* ---------- repo tree ---------- */
var TREE=[
 ["gốc",[["run.py","doc","Một lệnh cho mọi thứ: check, s1, s2, s3, status, grade. Đọc <code>python run.py --help</code>."],["README.md","doc","Bản đồ một trang và sơ đồ ba phần."],["RUBRIC.md","doc","Script chấm gì, TA chấm gì, bonus, những gì bị 0 điểm."],["FROZEN.sha256","frozen","Hash của mọi file bị khóa."]]],
 ["lab/s1 · ①",[["pipeline.py","edit","<b>File duy nhất bạn tối ưu ở ①.</b> Giữ đúng tên hàm trong docstring. Chậm có chủ đích ở nhiều chỗ."],["bench.py","frozen","Đo giống nhau cho mọi người: warmup, sync, median/p95, cold start, kiểm dự đoán so với fp32."],["prepare_data.py","frozen","Tạo <code>data/cifar10k.npz</code> (10k train + 2k test, cân bằng lớp)."]]],
 ["lab/s2 · ②",[["executors.py","edit","Sửa <code>run_processes</code> và viết <code>run_async</code>."],["demo_spawn.py","edit","Hỏng dưới spawn. Sửa mà không đổi start method."],["shard.py","edit","Hai lỗi: một về tính đúng, một về cân bằng tải."],["policy.py","edit","Viết <code>policy_queue</code>. Grader replay nó trên seed ẩn."],["workloads.py","frozen","W1 Python thuần, W2 sha256, W3 gọi IO."],["cluster.py · sim.py","frozen","Cụm thật bằng process, và bản replay tất định dùng để chấm."]]],
 ["lab/s3 · ③",[["check.py","frozen","Kiểm các con số có khớp nhau không. Không chấm thiết kế có hay hay không."]]],
 ["src · CLI",[["cli.py","doc","Điều phối lệnh, chạy qua <code>python run.py</code> từ root."],["console.py","doc","Định dạng output dùng chung cho CLI và checker."],["README.md","doc","Input/output, cách chạy và các file học viên được sửa."]]],
 ["templates",[["predictions.yaml","doc","Copy sang <code>submission/s2/</code> <b>trước</b> khi chạy matrix."],["design.yaml · DESIGN.md","doc","Khung cho ③. DESIGN nộp ở định dạng nào cũng được."]]],
 ["report/individual",[["MSSV_HoTen.md","edit","Đổi tên theo MSSV, họ tên thật; tự điền báo cáo và dẫn link đến bằng chứng S1/S2/S3."]]],
 ["results · submission",[["results/*.json","out","Do lệnh sinh ra, kèm vân tay thiết bị và raw timing. Không sửa tay."],["submission/","edit","Các file chữ của bạn: STACK, OPTIMISE, FINDINGS, DESIGN, manifest."]]]];
var tree=$("#tree"), tlabel={edit:"bạn sửa",frozen:"FROZEN",out:"kết quả",doc:"đọc"};
TREE.forEach(function(g){var d=document.createElement("div");d.className="dir";d.textContent=g[0];d.style.gridColumn="1 / -1";tree.appendChild(d);
  g[1].forEach(function(f){var b=document.createElement("button");b.type="button";b.innerHTML='<span class="tg '+f[1]+'">'+tlabel[f[1]]+'</span>'+f[0];b.onclick=function(){$$("button",tree).forEach(function(x){x.setAttribute("aria-pressed",String(x===b))});$("#tree-detail").innerHTML="<h3 class='mono'>"+f[0]+"</h3><p>"+f[2]+"</p>"};tree.appendChild(b)})});
$$("button",tree)[4].click();

/* ---------- pipeline toy ---------- */
var BATCH=[16,32,64,128,256,512], pp={prec:"fp32",prep:"cpu"};
function pipe(){
  var C=+$("#pp-c").value, w=+$("#pp-w").value, b=BATCH[+$("#pp-b").value];
  $("#pp-c-o").textContent=C;$("#pp-w-o").textContent=w;$("#pp-b-o").textContent=b;
  function model(C,w,b,prec,prep){
    var prepImg = prep==="cpu"?0.32:0.03;            // ms per image of CPU work
    var xferImg = prep==="cpu"?0.0040:0.0010;         // ms per image over PCIe (float32 vs uint8)
    var compImg = (prec==="fp32"?0.140:0.055) + (prep==="gpu"?0.006:0);
    var overhead = 1.6;                               // ms per step: launches, sync, optimizer
    var par = w===0?1:Math.min(w,C)/(1+0.22*Math.max(0,w-C));
    var tData = prepImg*b/par, tXfer=xferImg*b, tComp=compImg*b+overhead;
    var step = w===0? tData+tXfer+tComp : Math.max(tData, tXfer+tComp);
    return {tData:tData,tXfer:tXfer,tComp:tComp,step:step,ips:b/step*1000,gpu:(tComp)/step,
            bn: w===0?(tData>tComp?"data (nối tiếp)":"compute"):(tData>tXfer+tComp?"data":(overhead>compImg*b?"overhead/batch":"compute"))};
  }
  var r=model(C,w,b,pp.prec,pp.prep), base=model(2,0,16,"fp32","cpu");
  $("#pp-ips").textContent=fmt(r.ips,0);$("#pp-gpu").textContent=Math.round(r.gpu*100)+"%";$("#pp-bn").textContent=r.bn;$("#pp-x").textContent=fmt(r.ips/base.ips,2)+"×";
  var W=640,H=250,pl=96,pr=48, mx=Math.max(r.tData+r.tXfer+r.tComp, base.tData+base.tXfer+base.tComp)*1.02;
  var x=function(v){return pl+(v/mx)*(W-pl-pr)}, ink=css("--ink2"), line=css("--line");
  var s="", c1=css("--s1"), c2=css("--warn"), c3=css("--s2");
  s+='<text x="0" y="22" fill="'+ink+'" font-size="12">một step · ms</text>';
  var rows=[["CPU chuẩn bị",0,r.tData,c2],["PCIe",w===0?r.tData:0,r.tXfer,c3],["GPU tính",w===0?r.tData+r.tXfer:r.tXfer,r.tComp,c1]];
  rows.forEach(function(rw,i){var y=48+i*44;s+='<text x="0" y="'+(y+18)+'" fill="'+ink+'" font-size="12">'+rw[0]+'</text><rect x="'+pl+'" y="'+y+'" width="'+(W-pl-pr)+'" height="26" rx="5" fill="'+line+'" opacity=".45"/><rect x="'+x(rw[1])+'" y="'+y+'" width="'+Math.max(1.5,x(rw[1]+rw[2])-x(rw[1]))+'" height="26" rx="5" fill="'+rw[3]+'"/><text x="'+(x(rw[1]+rw[2])+6)+'" y="'+(y+18)+'" fill="'+css("--ink")+'" font-size="12">'+fmt(rw[2],1)+'</text>'});
  var yS=48+3*44+10; s+='<line x1="'+x(r.step)+'" x2="'+x(r.step)+'" y1="40" y2="'+(yS)+'" stroke="'+css("--ink")+'" stroke-dasharray="4 4"/><text x="'+(W-2)+'" y="'+(yS+14)+'" text-anchor="end" fill="'+css("--ink")+'" font-size="12">step = '+fmt(r.step,1)+' ms'+(w===0?' · nối tiếp':' · chồng lấp')+'</text>';
  $("#pipe-svg").innerHTML=s;
}
["#pp-c","#pp-w","#pp-b"].forEach(function(id){$(id).addEventListener("input",pipe)});
$$("[data-pp]").forEach(function(b){b.addEventListener("click",function(){pp[b.dataset.pp]=b.dataset.v;$$('[data-pp="'+b.dataset.pp+'"]').forEach(function(x){x.setAttribute("aria-pressed",String(x===b))});pipe()})});
redraws["s1-pipe"]=pipe;

/* ---------- sync timeline ---------- */
var syncOn=false;
function sync(){
  var W=640, ink=css("--ink2"), c1=css("--s1"), c2=css("--s2"), bad=css("--bad"), ok=css("--ok"), line=css("--line");
  var s='<text x="0" y="40" fill="'+ink+'" font-size="12">CPU</text><text x="0" y="110" fill="'+ink+'" font-size="12">GPU</text>';
  s+='<line x1="60" x2="630" y1="62" y2="62" stroke="'+line+'"/><line x1="60" x2="630" y1="132" y2="132" stroke="'+line+'"/>';
  var cx=70, gx=90;
  for(var i=0;i<6;i++){ s+='<rect x="'+cx+'" y="26" width="16" height="26" rx="3" fill="'+c2+'"/>'; var gw=70; s+='<rect x="'+Math.max(gx,cx+12)+'" y="96" width="'+gw+'" height="26" rx="3" fill="'+c1+'"/>'; gx=Math.max(gx,cx+12)+gw+4; cx+=22; }
  var stopCPU=cx+4, stopGPU=gx;
  s+='<line x1="66" x2="66" y1="16" y2="150" stroke="'+ink+'" stroke-width="2"/><text x="66" y="12" text-anchor="middle" fill="'+ink+'" font-size="11">t0</text>';
  var stop=syncOn?stopGPU:stopCPU, col=syncOn?ok:bad;
  if(syncOn){s+='<rect x="'+stopCPU+'" y="26" width="'+(stopGPU-stopCPU)+'" height="26" rx="3" fill="'+line+'" opacity=".8"/><text x="'+(stopCPU+8)+'" y="44" fill="'+ink+'" font-size="11">CPU chờ synchronize()</text>'}
  s+='<line x1="'+stop+'" x2="'+stop+'" y1="16" y2="150" stroke="'+col+'" stroke-width="2.5"/><text x="'+stop+'" y="12" text-anchor="middle" fill="'+col+'" font-size="11">t1</text>';
  s+='<rect x="66" y="166" width="'+(stop-66)+'" height="10" rx="3" fill="'+col+'"/><text x="66" y="198" fill="'+col+'" font-size="13">'+(syncOn?"đo được thời gian GPU thật":"đo được thời gian CPU xếp hàng: nhanh đến khó tin")+'</text>';
  $("#sync-svg").innerHTML=s;
  $("#sync-no").setAttribute("aria-pressed",String(!syncOn));$("#sync-yes").setAttribute("aria-pressed",String(syncOn));
}
$("#sync-no").onclick=function(){syncOn=false;sync()};$("#sync-yes").onclick=function(){syncOn=true;sync()};
redraws["s1-sync"]=sync;

/* ---------- flips ---------- */
$$(".flip").forEach(function(f){function t(){f.classList.toggle("on")}f.addEventListener("click",t);f.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){t();e.preventDefault()}})});

/* ---------- predict grid ---------- */
var pg=$("#pgrid");
$$("input",pg).forEach(function(i){var v=store("lab17-p-"+i.dataset.k);if(v)i.value=v;i.addEventListener("input",function(){store("lab17-p-"+i.dataset.k,i.value)})});
$("#pg-reveal").onclick=function(){pg.classList.toggle("reveal");this.textContent=pg.classList.contains("reveal")?"Ẩn kết quả mẫu":"Xem một kết quả mẫu"};
$("#pg-clear").onclick=function(){$$("input",pg).forEach(function(i){i.value="";store("lab17-p-"+i.dataset.k,"")});pg.classList.remove("reveal");$("#pg-reveal").textContent="Xem một kết quả mẫu"};

/* ---------- GIL ---------- */
var gilMode="w1", gilText={
 w1:["W1 · Python thuần","Mỗi thời điểm chỉ một thread chạy, các thread chỉ thay phiên nhau. Tổng thời gian gần như bằng chạy tuần tự, nên speed-up ≈ 1×."],
 w2:["W2 · sha256 trong C","Phần lớn thời gian nằm trong code C đã nhả GIL, nên nhiều thread chạy thật sự song song. Chỉ đoạn ngắn đầu và cuối mỗi task là cần khóa."],
 w3:["W3 · chờ mạng","Thread chủ yếu ngủ chờ server trả lời và nhả khóa trong lúc chờ. Nhiều lời gọi chồng lên nhau, nên speed-up gần bằng số thread."]};
function gil(){
  var W=640, ink=css("--ink2"), c=css("--s2"), line=css("--line"), warn=css("--warn");
  var s="", T=560, x0=70;
  for(var k=0;k<4;k++){var y=20+k*44;s+='<text x="0" y="'+(y+18)+'" fill="'+ink+'" font-size="12">thread '+(k+1)+'</text><rect x="'+x0+'" y="'+y+'" width="'+T+'" height="26" rx="4" fill="'+line+'" opacity=".35"/>';
    if(gilMode==="w1"){for(var j=0;j<10;j++){if(j%4===k)s+='<rect x="'+(x0+j*T/10)+'" y="'+y+'" width="'+(T/10-3)+'" height="26" rx="4" fill="'+c+'"/>'}}
    else if(gilMode==="w2"){s+='<rect x="'+(x0+k*6)+'" y="'+y+'" width="8" height="26" rx="2" fill="'+warn+'"/><rect x="'+(x0+k*6+10)+'" y="'+y+'" width="'+(T*0.34)+'" height="26" rx="4" fill="'+c+'" opacity=".85"/><rect x="'+(x0+k*6+12+T*0.34)+'" y="'+y+'" width="8" height="26" rx="2" fill="'+warn+'"/>'}
    else{for(var j=0;j<3;j++){var st=x0+k*10+j*T*0.16;s+='<rect x="'+st+'" y="'+y+'" width="5" height="26" rx="2" fill="'+warn+'"/><rect x="'+(st+6)+'" y="'+(y+9)+'" width="'+(T*0.14)+'" height="8" rx="3" fill="'+c+'" opacity=".45"/>'}}
  }
  var end=gilMode==="w1"?x0+T:(gilMode==="w2"?x0+T*0.4:x0+T*0.52);
  s+='<line x1="'+end+'" x2="'+end+'" y1="14" y2="196" stroke="'+css("--ink")+'" stroke-dasharray="4 4"/><text x="'+Math.min(end+6,W-110)+'" y="212" fill="'+css("--ink")+'" font-size="12">xong</text>';
  s+='<rect x="'+x0+'" y="214" width="10" height="10" fill="'+c+'"/><text x="'+(x0+16)+'" y="223" fill="'+ink+'" font-size="11">chạy</text><rect x="'+(x0+70)+'" y="214" width="10" height="10" fill="'+warn+'"/><text x="'+(x0+86)+'" y="223" fill="'+ink+'" font-size="11">cần GIL</text>';
  $("#gil-svg").innerHTML=s; $("#gil-detail").innerHTML="<h3>"+gilText[gilMode][0]+"</h3><p style='margin-top:.3em'>"+gilText[gilMode][1]+"</p>";
  $$("[data-gil]").forEach(function(b){b.setAttribute("aria-pressed",String(b.dataset.gil===gilMode))});
}
$$("[data-gil]").forEach(function(b){b.onclick=function(){gilMode=b.dataset.gil;gil()}}); redraws["s2-gil"]=gil;

/* ---------- spawn ---------- */
var spawnLines=['import multiprocessing as mp','from concurrent.futures import ProcessPoolExecutor','','mp.set_start_method("spawn", force=True)','','def square(x):','    return x * x','','print("starting a pool")','with ProcessPoolExecutor(2) as pool:','    print(list(pool.map(square, range(8))))'];
var spMode="parent";
function esc(t){return t.replace(/&/g,"&amp;").replace(/</g,"&lt;")}
function spawn(){
  var html=spawnLines.map(function(l,i){var cls="";if(spMode==="parent"){cls=l?"hl":""}else{if(i<=6&&l)cls="hl";if(i>=8&&l)cls="er"}return '<span class="'+cls+'">'+String(i+1).padStart(2," ")+"  "+esc(l||" ")+"</span>"}).join("\n");
  $("#spawn-code").innerHTML=html;
  $("#spawn-detail").innerHTML=spMode==="parent"?"<h3>Process cha</h3><p style='margin-top:.3em'>Chạy từ trên xuống, đến dòng 10 thì tạo 2 process con.</p>":"<h3>Process con</h3><p style='margin-top:.3em'>Import lại file. Dòng 1–7 không sao, vì <code>square</code> cần được định nghĩa. Nhưng dòng 9–11 cũng chạy lại: process con lại tạo pool của riêng nó, và Python dừng nó với lỗi <i>bootstrapping</i> → <code>BrokenProcessPool</code>.</p>";
  $$("[data-sp]").forEach(function(b){b.setAttribute("aria-pressed",String(b.dataset.sp===spMode))});
}
$$("[data-sp]").forEach(function(b){b.onclick=function(){spMode=b.dataset.sp;spawn()}}); spawn();

/* ---------- Amdahl ---------- */
var amPts=null;
function amdahl(){
  var s=+$("#am-s").value; $("#am-s-o").textContent=s.toFixed(2);
  var W=640,H=260,pl=44,pr=20,pt=14,pb=34, N=16, ymax=16;
  var x=function(n){return pl+(n-1)/(N-1)*(W-pl-pr)}, y=function(v){return H-pb-v/ymax*(H-pt-pb)};
  var ink=css("--ink2"),line=css("--line"),c=css("--s2"),bad=css("--bad");
  var g="";
  [1,4,8,12,16].forEach(function(n){g+='<line x1="'+x(n)+'" x2="'+x(n)+'" y1="'+pt+'" y2="'+(H-pb)+'" stroke="'+line+'"/><text x="'+x(n)+'" y="'+(H-pb+16)+'" text-anchor="middle" fill="'+ink+'" font-size="11">'+n+'</text>'});
  [0,4,8,12,16].forEach(function(v){g+='<text x="'+(pl-6)+'" y="'+(y(v)+4)+'" text-anchor="end" fill="'+ink+'" font-size="11">'+v+'</text>'});
  g+='<text x="'+(W/2)+'" y="'+(H-4)+'" text-anchor="middle" fill="'+ink+'" font-size="11">số worker n</text>';
  g+='<line x1="'+x(1)+'" y1="'+y(1)+'" x2="'+x(16)+'" y2="'+y(16)+'" stroke="'+ink+'" stroke-dasharray="4 5"/>';
  var d="";for(var n=1;n<=N;n+=0.25){var S=1/(s+(1-s)/n);d+=(n===1?"M":"L")+x(n).toFixed(1)+" "+y(S).toFixed(1)}
  g+='<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="3"/>';
  var lim=s>0?1/s:Infinity; if(isFinite(lim)&&lim<ymax){g+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+y(lim)+'" y2="'+y(lim)+'" stroke="'+bad+'" stroke-dasharray="2 4"/><text x="'+(W-pr)+'" y="'+(y(lim)-5)+'" text-anchor="end" fill="'+bad+'" font-size="11">trần 1/s = '+lim.toFixed(1)+'×</text>'}
  if(amPts)amPts.forEach(function(p){g+='<circle cx="'+x(p[0])+'" cy="'+y(p[1])+'" r="5.5" fill="'+css("--board")+'" stroke="'+css("--ink")+'" stroke-width="2"/>'});
  $("#am-svg").innerHTML=g;
}
$("#am-s").addEventListener("input",amdahl);
$("#am-fit").onclick=function(){
  var pts=[[2,+$("#am-2").value],[4,+$("#am-4").value],[8,+$("#am-8").value]].filter(function(p){return p[1]>0});
  if(!pts.length){$("#am-out").textContent="Nhập ít nhất một giá trị S(n).";return}
  var best=0,err=1e9;for(var s=0;s<=0.95;s+=0.001){var e=0;pts.forEach(function(p){var S=1/(s+(1-s)/p[0]);e+=Math.pow(S-p[1],2)});if(e<err){err=e;best=s}}
  amPts=pts;$("#am-s").value=best.toFixed(2);amdahl();
  $("#am-out").innerHTML="s ≈ <b>"+best.toFixed(3)+"</b> · trần ≈ "+(best>0?(1/best).toFixed(1)+"×":"∞")+" · RMS lệch "+Math.sqrt(err/pts.length).toFixed(2)+"<br><span class='note'>Ghi giá trị này vào FINDINGS.md, kèm câu: phần nối tiếp đó là gì?</span>";
};
redraws["s2-amdahl"]=amdahl;

/* ---------- shard ---------- */
var sh={key:"depot",hash:"salted"};
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function fnv(str,salt){var h=0x811c9dc5^salt;for(var i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
var DEP=["HCM","HCM","HCM","HCM","HCM","HCM","HCM","HCM","HCM","HN","HN","HN","HN","HN","DN","CT","HP","NT","QN","VT"];
var PARCELS=(function(){var r=rng(7),a=[];for(var i=0;i<6000;i++){a.push(DEP[Math.floor(r()*DEP.length)]+"-"+String(1+Math.floor(r()*80)).padStart(4,"0")+"-"+String(i).padStart(7,"0"))}return a})();
function shard(){
  var N=4, salts=[0x1234,0x9e37,0x51ed,0xc0de], counts=[0,0,0,0], seen={};
  PARCELS.forEach(function(p){var key=sh.key==="depot"?p.split("-")[0]:p;
    for(var r=0;r<N;r++){var salt=sh.hash==="salted"?salts[r]:0; if(fnv(key,salt)%N===r){counts[r]++;seen[p]=(seen[p]||0)+1}}});
  var once=0,dup=0;Object.keys(seen).forEach(function(k){if(seen[k]===1)once++;else dup++});var miss=PARCELS.length-Object.keys(seen).length;
  var imb=Math.max.apply(null,counts)/(PARCELS.length/N);
  $("#sh-once").textContent=once.toLocaleString("en-US");$("#sh-dup").textContent=dup.toLocaleString("en-US");$("#sh-miss").textContent=miss.toLocaleString("en-US");$("#sh-imb").textContent=imb.toFixed(2)+"×";
  $("#sh-k2").className="kpi "+(dup?"badk":"good");$("#sh-k3").className="kpi "+(miss?"badk":"good");$("#sh-k4").className="kpi "+(imb>1.25?"badk":"good");$("#sh-k1").className="kpi "+(once===PARCELS.length?"good":"");
  var W=640,H=220,pl=70,pr=70, mx=Math.max(3000,Math.max.apply(null,counts));
  var ink=css("--ink2"),c=css("--s2"),line=css("--line"),g="";
  var fair=PARCELS.length/N, xf=pl+fair/mx*(W-pl-pr);
  counts.forEach(function(v,i){var y=18+i*46;g+='<text x="0" y="'+(y+20)+'" fill="'+ink+'" font-size="12">worker '+i+'</text><rect x="'+pl+'" y="'+y+'" width="'+(W-pl-pr)+'" height="30" rx="5" fill="'+line+'" opacity=".4"/><rect x="'+pl+'" y="'+y+'" width="'+Math.max(2,v/mx*(W-pl-pr))+'" height="30" rx="5" fill="'+c+'"/><text x="'+(pl+v/mx*(W-pl-pr)+6)+'" y="'+(y+20)+'" fill="'+css("--ink")+'" font-size="12">'+v.toLocaleString("en-US")+'</text>'});
  g+='<line x1="'+xf+'" x2="'+xf+'" y1="10" y2="200" stroke="'+css("--ok")+'" stroke-dasharray="4 4"/><text x="'+xf+'" y="214" text-anchor="middle" fill="'+css("--ok")+'" font-size="11">chia đều = 1,500</text>';
  $("#sh-svg").innerHTML=g;
}
$$("[data-sh]").forEach(function(b){b.addEventListener("click",function(){sh[b.dataset.sh]=b.dataset.v;$$('[data-sh="'+b.dataset.sh+'"]').forEach(function(x){x.setAttribute("aria-pressed",String(x===b))});shard()})});
redraws["s2-shard"]=shard;

/* ---------- autoscaler toy ---------- */
var auSeed=1, auCount=true;
function trace(seed,secs){var r=rng(seed*977),peak=40+Math.floor(r()*30),bAt=25+Math.floor(r()*15),bLen=8+Math.floor(r()*8),out=[];
  for(var t=0;t<secs;t++){var base=t<bAt?4+peak*0.45*t/bAt:t<bAt+bLen?peak:t<secs-20?peak*0.55:3;var v=Math.max(0,Math.round(base+(r()-0.5)*2*Math.sqrt(base)));out.push(v)}return out}
function simulate(policy,seed,cold){
  var cap=8,secs=90,arr=trace(seed,secs),q=[],ready=1,starting=[],mem={},waits=[],ws=0,tl=[];
  for(var t=0;t<secs+300;t++){
    if(t>=secs&&!q.length)break;
    var still=[];starting.forEach(function(s){if(s<=t)ready++;else still.push(s)});starting=still;
    if(t<secs)q.push([t,arr[t]]);
    var budget=ready*cap,served=0;
    while(q.length&&budget>=1){var take=Math.min(q[0][1],Math.floor(budget));for(var k=0;k<take;k++)waits.push(t-q[0][0]);q[0][1]-=take;budget-=take;served+=take;if(q[0][1]===0)q.shift()}
    var waiting=q.reduce(function(a,b){return a+b[1]},0), cpu=(ready?served/(ready*cap):0)*0.15;
    if(t%5===0){var want=Math.max(1,Math.min(16,Math.round(policy({t:t,waiting:waiting,running:served,ready:ready,starting:starting.length,cpu:cpu,cold:cold,cap:cap},mem))));
      var curN=ready+starting.length;if(want>curN){for(var i=0;i<want-curN;i++)starting.push(t+cold)}else if(want<curN){var drop=curN-want,kk=Math.min(drop,starting.length);starting=starting.slice(0,starting.length-kk);drop-=kk;ready=Math.max(1,ready-drop)}}
    ws+=ready+starting.length; if(t<secs+60)tl.push([t,waiting,ready,starting.length]);
  }
  waits.sort(function(a,b){return a-b});var p95=waits.length?waits[Math.floor(0.95*(waits.length-1))]:0;
  var late=waits.reduce(function(a,w){return a+Math.max(0,w-2)},0);
  return {tl:tl,p95:p95,ws:ws,cost:ws+0.2*late};
}
function polCPU(o,m){var cur=o.ready+o.starting,ratio=o.cpu/0.6,d=Math.abs(ratio-1)<=0.1?cur:Math.ceil(cur*ratio);m.h=(m.h||[]).concat([[o.t,d]]).filter(function(x){return o.t-x[0]<=30});if(d<cur)d=Math.max.apply(null,m.h.map(function(x){return x[1]}));return d}
function auto(){
  var cold=+$("#au-cold").value,tgt=+$("#au-t").value,win=+$("#au-win").value;
  $("#au-cold-o").textContent=cold;$("#au-t-o").textContent=tgt;$("#au-win-o").textContent=win;
  function polQ(o,m){var have=auCount?o.ready+o.starting:o.ready;var need=Math.max(1,Math.ceil((o.waiting)/tgt)+(o.running>0?Math.ceil(o.running/o.cap):0));
    if(!auCount)need=Math.max(need,o.ready+Math.ceil(o.waiting/tgt));
    m.h=(m.h||[]).concat([[o.t,need]]).filter(function(x){return o.t-x[0]<=win});if(need<have&&win>0)need=Math.max.apply(null,m.h.map(function(x){return x[1]}));
    return auCount?need:o.ready+o.starting+Math.max(0,need-o.ready)}
  var A=simulate(polCPU,auSeed,cold),B=simulate(polQ,auSeed,cold);
  $("#au-ca").textContent=fmt(A.cost,0);$("#au-cb").textContent=fmt(B.cost,0);$("#au-pb").textContent=B.p95+" s";$("#au-wb").textContent=fmt(B.ws,0);
  var W=640,H=250,pl=46,pr=46,pt=16,pb=30,n=Math.max(A.tl.length,B.tl.length);
  var qmax=Math.max(10,Math.max.apply(null,A.tl.map(function(r){return r[1]})),Math.max.apply(null,B.tl.map(function(r){return r[1]})))*1.05;
  var rmax=Math.max(4,Math.max.apply(null,B.tl.map(function(r){return r[2]+r[3]})))+1;
  var x=function(i){return pl+i/(n-1)*(W-pl-pr)},yq=function(v){return H-pb-v/qmax*(H-pt-pb)},yr=function(v){return H-pb-v/rmax*(H-pt-pb)};
  var ink=css("--ink2"),line=css("--line"),cA=css("--bad"),cB=css("--s2"),g="";
  for(var i=0;i<=4;i++){var v=qmax/1.05*i/4;g+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+yq(v)+'" y2="'+yq(v)+'" stroke="'+line+'"/><text x="'+(pl-6)+'" y="'+(yq(v)+4)+'" text-anchor="end" fill="'+ink+'" font-size="10">'+Math.round(v)+'</text>'}
  for(var r=0;r<=rmax;r+=Math.max(1,Math.ceil(rmax/4)))g+='<text x="'+(W-pr+6)+'" y="'+(yr(r)+4)+'" fill="'+ink+'" font-size="10">'+r+'</text>';
  [0,30,60,90,120].forEach(function(t){if(t<n)g+='<text x="'+x(t)+'" y="'+(H-pb+15)+'" text-anchor="middle" fill="'+ink+'" font-size="10">'+t+'s</text>'});
  g+='<text x="'+pl+'" y="10" fill="'+ink+'" font-size="10">việc đang chờ</text><text x="'+(W-pr)+'" y="10" text-anchor="end" fill="'+ink+'" font-size="10">worker B (đậm = ready)</text>';
  B.tl.forEach(function(r,i){var bw=(W-pl-pr)/n;g+='<rect x="'+(x(i)-bw/2)+'" y="'+yr(r[2]+r[3])+'" width="'+bw+'" height="'+(yr(r[2])-yr(r[2]+r[3]))+'" fill="'+cB+'" opacity=".14"/><rect x="'+(x(i)-bw/2)+'" y="'+yr(r[2])+'" width="'+bw+'" height="'+(H-pb-yr(r[2]))+'" fill="'+cB+'" opacity=".22"/>'});
  var path=function(tl){return tl.map(function(r,i){return(i?"L":"M")+x(i).toFixed(1)+" "+yq(r[1]).toFixed(1)}).join(" ")};
  g+='<path d="'+path(A.tl)+'" fill="none" stroke="'+cA+'" stroke-width="2.4"/><path d="'+path(B.tl)+'" fill="none" stroke="'+cB+'" stroke-width="2.6"/>';
  g+='<g transform="translate('+(W-pr-176)+','+(H-pb-52)+')"><rect width="168" height="40" rx="6" fill="'+css("--board")+'" stroke="'+line+'"/><line x1="8" x2="28" y1="14" y2="14" stroke="'+cA+'" stroke-width="2.4"/><text x="34" y="18" fill="'+css("--ink")+'" font-size="10">A · theo CPU</text><line x1="8" x2="28" y1="30" y2="30" stroke="'+cB+'" stroke-width="2.6"/><text x="34" y="34" fill="'+css("--ink")+'" font-size="10">B · theo việc chờ</text></g>';
  $("#au-svg").innerHTML=g;
  $("#au-count").setAttribute("aria-pressed",String(auCount));
}
["#au-cold","#au-t","#au-win"].forEach(function(id){$(id).addEventListener("input",auto)});
$("#au-count").onclick=function(){auCount=!auCount;auto()};
$$("[data-seed]").forEach(function(b){b.onclick=function(){auSeed=+b.dataset.seed;$$("[data-seed]").forEach(function(x){x.setAttribute("aria-pressed",String(x===b))});auto()}});
redraws["s2-auto"]=auto;

/* ---------- 8 questions ---------- */
var Q=[
 ["1 · Tải","λ peak, SLO, giờ cao điểm","\"Nhiều người dùng, cần nhanh.\"","\"300 cửa hàng, 80% gửi hóa đơn từ 17:00 đến 18:00, khoảng 12 hóa đơn mỗi cửa hàng → λ ≈ 1 req/s, đỉnh 5 phút ≈ 4 req/s. SLO p95 3 s, vì người dùng chờ ngay trên màn hình.\""],
 ["2 · Nút thắt","GPU, CPU hay IO, dẫn số từ ①②","\"GPU là nút thắt.\"","\"Tiền xử lý PDF→ảnh là Python thuần. Ở ② W1 cho s ≈ 0.12, nên 8 process chỉ được khoảng 4×. Model ở ① chạy 2,500 img/s, tức GPU chỉ bận 8%: nút thắt là CPU.\""],
 ["3 · Sizing","⌈λ/(Xρ)⌉, L = λW, λ·T_cold","\"Dùng 4 GPU cho chắc.\"","\"X = 25 req/s, ρ = 0.7 → 1 replica ở peak. L = 4 × 0.4 = 1.6 request đang xử lý. T_cold 20 s → 80 request dồn lại nếu scale từ 0, nên đặt min = 1.\""],
 ["4 · Kiến trúc","tầng, queue, tín hiệu scale","Một hộp \"backend\" nối với một hộp \"AI\".","Upload → queue → CPU worker (KEDA theo queue) → GPU InferenceService (concurrency) → store. Lý do không dùng HPA CPU cho tầng GPU được ghi rõ."],
 ["5 · GPU","loại, số lượng, chia sẻ, quota","\"Dùng H100.\"","\"T4 là đủ, vì GPU bận dưới 10%. Dùng time-slicing để chung card với job batch ban đêm. Kueue đặt quota 1 GPU cho serving và cho batch mượn ngoài giờ.\""],
 ["6 · Manifest","2–4 YAML, GPU số nguyên, readiness","Copy một ví dụ, không có readiness probe.","InferenceService có <code>nvidia.com/gpu: 1</code> và readiness trỏ tới <code>/ready</code> (chỉ đạt sau khi load model), cùng một ScaledObject theo độ dài queue."],
 ["7 · Hỏng hóc","3 tình huống riêng của ứng dụng","\"Server có thể down.\"","\"Ảnh mờ khiến OCR trả về rỗng: phát hiện bằng tỉ lệ trường rỗng > 5%, xử lý bằng cách chuyển sang người duyệt. Queue tràn lúc 17:00 trong khi replica đang cold start: báo động khi tuổi việc cũ nhất > 30 s.\""],
 ["8 · Chi phí","GPU-giờ, $/1k, phương án rẻ hơn","\"Chi phí hợp lý.\"","\"Chạy 24 GPU-giờ/ngày × $0.35 thì $/1k request là … Phương án rẻ hơn: scale-to-zero ngoài 16:00–19:00, đổi lại người gửi đầu tiên phải chờ 20 s.\""]];
var q8=$("#q8");Q.forEach(function(q,i){var b=document.createElement("button");b.type="button";b.className="btn";b.textContent=q[0];b.onclick=function(){showQ(i)};q8.appendChild(b)});
function showQ(i){$$("button",q8).forEach(function(b,k){b.setAttribute("aria-pressed",String(k===i))});var q=Q[i];$("#q8-detail").innerHTML="<h3>"+q[0]+" <span class='note'>· "+q[1]+"</span></h3><p style='margin-top:.5em'><span class='wrong'>Yếu</span> "+q[2]+"</p><p style='margin-top:.4em'><span class='right'>Mạnh</span> "+q[3]+"</p><p class='note' style='margin-top:.5em'>Ví dụ minh họa với số giả định, không phải đáp án.</p>"}
showQ(0);

/* ---------- sizing ---------- */
function num(id){var v=parseFloat(String($(id).value).replace(",","."));return isFinite(v)?v:0}
function size(){
  var l=num("#z-l"),sh2=num("#z-sh")||1,X=num("#z-x"),r=num("#z-r"),w=num("#z-w"),c=num("#z-c"),g=num("#z-g"),p=num("#z-p"),hp=num("#z-hp"),mn=Math.max(0,Math.round(num("#z-min")));
  var lt=l*sh2, rep=(X>0&&r>0)?Math.ceil(lt/(X*r)):NaN, L=lt*w, hold=lt*c;
  var gh=g*(rep*hp+mn*(24-hp)), day=gh*p, perk=(lt>0)?(rep*g*p)/(lt*3600)*1000:NaN;
  $("#z-o-rep").textContent=isFinite(rep)?rep:"–";$("#z-o-L").textContent=fmt(L,1);$("#z-o-h").textContent=fmt(hold,0);
  $("#z-o-gh").textContent=fmt(gh,1);$("#z-o-d").textContent="$"+fmt(day,2);$("#z-o-k").textContent=isFinite(perk)?"$"+perk.toFixed(4):"–";
  $("#z-yaml").textContent=["  - name: my-tier","    kind: InferenceService","    bound: gpu","    load_share: "+sh2,"    per_replica_rps: "+X,"    target_util: "+r,"    replicas_peak: "+(isFinite(rep)?rep:0),"    replicas_min: "+mn,"    latency_s: "+w,"    in_flight: "+(+L.toFixed(2)),"    cold_start_s: "+c,"    scale_signal: queue_depth","    gpu: {type: T4, per_replica: "+Math.round(g)+", sharing: dedicated}"].join("\n");
}
$$("#s3-size input").forEach(function(i){i.addEventListener("input",size)}); size();
$("#z-copy").onclick=function(){var t=$("#z-yaml").textContent;function done(m){$("#z-copied").textContent=m}
  try{navigator.clipboard.writeText(t).then(function(){done("Đã copy")},function(){sel()})}catch(e){sel()}
  function sel(){var rg=document.createRange();rg.selectNodeContents($("#z-yaml"));var s=getSelection();s.removeAllRanges();s.addRange(rg);done("Đã chọn sẵn, nhấn Ctrl/⌘+C")}};

/* ---------- checklist ---------- */
function chk(){var b=$$("#chk input"),n=b.filter(function(x){return x.checked}).length;$("#chk-n").textContent=n+" / "+b.length+" mục đã xong"+(n===b.length?" · sẵn sàng push":"")}
$$("#chk input").forEach(function(c){c.checked=store("lab17-"+c.id)==="1";c.addEventListener("change",function(){store("lab17-"+c.id,c.checked?"1":"0");chk()})}); chk();

/* ---------- boot ---------- */
var saved=store("lab17-theme"); applyTheme(saved||null);
var start=byId(location.hash.slice(1)); go(start>=0?start:0,true);
redrawAll();
})();
