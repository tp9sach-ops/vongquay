/* Mô phỏng Code.gs trên bộ giả lập Google Sheet (KHÔNG phải Apps Script thật) để kiểm quy tắc vận hành.
   Chạy: node tests/sim.js [đường-dẫn-Code.gs]   (mặc định ../Code.gs) */
const fs=require('fs'),vm=require('vm'),path=require('path');
const SRC=fs.readFileSync(path.resolve(process.argv[2]||path.join(__dirname,'..','Code.gs')),'utf8');
const TZOFF=7*3600e3;
function pad(n){return String(n).padStart(2,'0')}
function mkEnv(){
  let clock=Date.UTC(2026,11,5,3,0,0); // 05/12/2026 10:00 giờ VN
  class FDate extends Date{constructor(...a){a.length?super(...a):super(clock)}static now(){return clock}}
  const sheets={};
  function Sheet(name){this.name=name;this.rows=[]}
  Sheet.prototype={
    getDataRange(){const me=this;return{getValues:()=>me.rows.map(r=>r.slice())}},
    appendRow(r){this.rows.push(r.slice())},
    getLastRow(){return this.rows.length},
    getMaxRows(){return this.rows.length+1000},
    getMaxColumns(){return Math.max(13,...this.rows.map(r=>r.length))},
    insertColumnsAfter(){},deleteRow(n){this.rows.splice(n-1,1)},setFrozenRows(){},
    getRange(r,c,nr,nc){const me=this;nr=nr||1;nc=nc||1;
      const o={getValues:()=>{const out=[];for(let i=0;i<nr;i++){const row=[];for(let j=0;j<nc;j++){const v=(me.rows[r-1+i]||[])[c-1+j];row.push(v===undefined?'':v)}out.push(row)}return out},
        getValue:()=>{const v=(me.rows[r-1]||[])[c-1];return v===undefined?'':v},
        setValue:v=>{o.setValues([[v]]);return o},
        setValues:a=>{for(let i=0;i<a.length;i++){while(me.rows.length<r+i)me.rows.push([]);for(let j=0;j<a[i].length;j++)me.rows[r-1+i][c-1+j]=a[i][j]}return o}};
      ['setNumberFormat','setFontWeight','setBackground','setFontColor'].forEach(k=>o[k]=()=>o);return o}
  };
  const H={Admin:['SDT','Ten','Quyen','CuaHang'],CuaHang:['Ten','Bat','Ma'],GiaiThuong:['ID','CuaHang','Ten','TyLe','SoLuong','Bat','Vip','SlNgay','NgayBD','NgayKT','SlBanDau'],KhachQuay:['ThoiGian','CuaHang','Ten','SDT','SoHoaDon','SoTien','Qua','TrangThai','NguoiXacNhan','ThoiGianXacNhan','Token','FbUid','FbTen'],CauHinh:['Khoa','GiaTri'],AnhQua:['Ten','Anh']};
  Object.keys(H).forEach(n=>{sheets[n]=new Sheet(n);sheets[n].rows.push(H[n].slice())});
  const cache={};
  const ctx={console,Math,JSON,Number,String,Array,Object,Date:FDate,
    SpreadsheetApp:{getActive:()=>({getSheetByName:n=>sheets[n]||null,insertSheet:n=>sheets[n]=new Sheet(n)})},
    CacheService:{getScriptCache:()=>({get:k=>k in cache?cache[k]:null,put:(k,v)=>{cache[k]=v},remove:k=>{delete cache[k]},removeAll:a=>a.forEach(k=>delete cache[k])})},
    LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
    Utilities:{getUuid:()=>'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,()=>(Math.random()*16|0).toString(16)),
      formatDate:(d,tz,f)=>{const t=new Date(+d+TZOFF);const m={yyyy:t.getUTCFullYear(),MM:pad(t.getUTCMonth()+1),dd:pad(t.getUTCDate()),HH:pad(t.getUTCHours()),mm:pad(t.getUTCMinutes())};return f.replace(/yyyy|MM|dd|HH|mm/g,k=>m[k])}},
    ContentService:{},UrlFetchApp:{}};
  vm.createContext(ctx);vm.runInContext(SRC,ctx);
  return{ctx,sheets,API:ctx.API,
    addDays(n){clock+=n*864e5},
    setStore(ten){sheets.CuaHang.rows.push([ten,true,'']);},
    addPrize(store,ten,tyle,sl,extra){extra=extra||{};sheets.GiaiThuong.rows.push([ten.slice(0,4)+Math.random().toString(36).slice(2,5),store,ten,tyle,sl,extra.bat!==false,!!extra.vip,extra.sln||0,extra.bd||'',extra.kt||'',extra.sb||sl])},
    reset(){ctx.CC.removeAll(['cfg','img','st','adm','qimg','v'])}};
}
if(require.main!==module){module.exports={mkEnv};return}
const PRIZES=['Ly nhựa','Gấu bông','Móc khóa','Sữa chua','Pana','Bánh ổ size 12'];
let pass=0,fail=0;
function ok(c,msg){if(c){pass++;console.log('  ✅',msg)}else{fail++;console.log('  ❌',msg)}}
function race(e,store,hd){try{return e.API.race({store:store,hd:hd})}catch(x){return{err:x.message}}}
function claim(e,hd,tok){return e.API.claim({hd:hd,tok:tok,ten:'Khách thử',sdt:'0901234567'})}
function pend(e,store){return e.API.adminAll({au:{}}).prizes.filter(p=>p.store===store)}
function mgrAll(e){return e.API.adminAll({})}
function T(name,fn){console.log('\n■ '+name);fn()}

T('1. Chỉ trúng quà ĐANG MỞ; tỷ lệ thực tế ≈ trọng số (6 giải, kho lớn)',()=>{
  const e=mkEnv();e.setStore('CH1');const W=[30,25,20,15,8,2];PRIZES.forEach((p,i)=>e.addPrize('CH1',p,W[i],1e6));e.reset();
  const cnt={};const N=20000;let errs=0;
  for(let i=0;i<N;i++){const r=race(e,'CH1','HD'+i);if(r.err){errs++;continue}cnt[r.ten]=(cnt[r.ten]||0)+1}
  ok(errs===0,'20.000 lượt đua đều ra quà, không lỗi');
  const tot=W.reduce((a,b)=>a+b,0);let maxdev=0;PRIZES.forEach((p,i)=>{const s=(cnt[p]||0)/N*100,x=W[i]/tot*100;maxdev=Math.max(maxdev,Math.abs(s-x));console.log('     ',p.padEnd(15),'thực tế',s.toFixed(2)+'%','kỳ vọng',x.toFixed(2)+'%')});
  ok(maxdev<1.2,'lệch tối đa '+maxdev.toFixed(2)+' điểm % (<1,2)')});

T('2. Hết kho: không phát lố, phần còn lại tự chia lại, hết sạch thì báo hết quà',()=>{
  const e=mkEnv();e.setStore('CH1');const S=[5,3,4,2,6,1];PRIZES.forEach((p,i)=>e.addPrize('CH1',p,10,S[i]));e.reset();
  const cnt={};let i=0,last=null;for(;i<200;i++){const r=race(e,'CH1','HD'+i);if(r.err){last=r.err;break}cnt[r.ten]=(cnt[r.ten]||0)+1}
  const sum=S.reduce((a,b)=>a+b,0);
  ok(i===sum,'tổng lượt ra quà = tổng kho ('+sum+'), lượt thứ '+(sum+1)+' bị từ chối');
  ok(PRIZES.every((p,k)=>cnt[p]===S[k]),'mỗi giải ra đúng bằng số lượng kho, không giải nào ra lố');
  ok(/hết quà/.test(last||''),'khi hết hàng báo: "'+last+'"');
  const pub=e.API.pub({});ok(pub.prizes['CH1']&&pub.prizes['CH1'].length===6,'pub: cửa hàng hết quà VẪN liệt kê đủ 6 quà (khách vào được trang), việc chặn nằm ở lúc đua');ok(pub.show['CH1']&&pub.show['CH1'].length===6,'pub.show: vẫn dựng đủ 6 cọp trên đường đua')});

T('3. Quà tắt / tỷ lệ 0 không bao giờ trúng',()=>{
  const e=mkEnv();e.setStore('CH1');e.addPrize('CH1','Ly nhựa',10,1e6);e.addPrize('CH1','Gấu bông',10,100,{bat:false});e.addPrize('CH1','Móc khóa',0,100);e.reset();
  const c={};for(let i=0;i<500;i++){const r=race(e,'CH1','H'+i);c[r.ten]=(c[r.ten]||0)+1}
  ok(Object.keys(c).length===1&&c['Ly nhựa']===500,'500/500 lượt chỉ ra "Ly nhựa" (Gấu bông tắt, Móc khóa tỷ lệ 0)')});

T('4. Giới hạn/ngày của quà VIP (Bánh ổ size 12): đủ số → 0%, sang ngày mới mở lại, hết thời gian chạy → đóng',()=>{
  const e=mkEnv();e.setStore('CH1');e.addPrize('CH1','Ly nhựa',50,1e6);e.addPrize('CH1','Bánh ổ size 12',50,100,{vip:true,sln:3,bd:'2026-12-01',kt:'2026-12-06'});e.reset();
  let n=0;for(let i=0;i<400;i++){const r=race(e,'CH1','A'+i);if(r.ten==='Bánh ổ size 12')n++}
  ok(n===3,'ngày 05/12: Bánh ổ ra đúng 3 lần (giới hạn 3), thực tế '+n);
  e.addDays(1);e.reset();n=0;for(let i=0;i<400;i++){const r=race(e,'CH1','B'+i);if(r.ten==='Bánh ổ size 12')n++}
  ok(n===3,'ngày 06/12 (còn trong thời gian chạy): lại ra đúng 3 lần, thực tế '+n);
  e.addDays(1);e.reset();n=0;for(let i=0;i<400;i++){const r=race(e,'CH1','C'+i);if(r.ten==='Bánh ổ size 12')n++}
  ok(n===0,'ngày 07/12 (quá NgayKT 06/12): Bánh ổ = 0 lần, thực tế '+n)});

T('5. Quà THƯỜNG không có giới hạn/ngày (chỉ bị kho giới hạn) — ghi nhận hành vi hiện tại',()=>{
  const e=mkEnv();e.setStore('CH1');e.addPrize('CH1','Pana',50,1000,{sln:2});e.addPrize('CH1','Ly nhựa',50,1e6);e.reset();
  let n=0;for(let i=0;i<300;i++){if(race(e,'CH1','P'+i).ten==='Pana')n++}
  ok(n>2,'Pana (không tích VIP) có điền "số ra/ngày = 2" vẫn ra '+n+' lần → giới hạn ngày CHỈ áp dụng cho quà tích VIP')});

T('6. Số hóa đơn: trùng bị chặn (không phân biệt hoa/thường, khoảng trắng), kể cả khác cửa hàng',()=>{
  const e=mkEnv();e.setStore('CH1');e.setStore('CH2');['CH1','CH2'].forEach(s=>e.addPrize(s,'Ly nhựa',10,100));e.reset();
  ok(!race(e,'CH1','hd001').err,'lượt đầu với hd001 được đua');
  ok(/đã tham gia/.test(race(e,'CH1',' HD001 ').err||''),'" HD001 " (khác hoa/thường + khoảng trắng) bị chặn');
  ok(/đã tham gia/.test(race(e,'CH2','HD001').err||''),'CÙNG số hóa đơn ở CỬA HÀNG KHÁC cũng bị chặn → kiểm tra trên TOÀN hệ thống, không theo cửa hàng');
  ok(/nhập số hóa đơn/.test(race(e,'CH1','').err||''),'để trống số hóa đơn bị chặn')});

T('7. Vòng đời: đua → nhập thông tin → TRAO QUÀ; kho chỉ trừ khi trao',()=>{
  const e=mkEnv();e.setStore('CH1');e.addPrize('CH1','Ly nhựa',10,5);e.reset();
  const r=race(e,'CH1','V1');let p=()=>mgrAll(e).prizes[0];
  ok(p().sl===5&&p().won===1&&p().given===0,'sau khi đua: kho vẫn 5, giữ chỗ 1 (trúng 1, trao 0)');
  let cf;try{e.API.confirm({r:2,hd:'V1',au:{}});cf='NO'}catch(x){cf=x.message}
  ok(/chưa nhập thông tin/.test(cf),'chưa nhập thông tin → không trao được: "'+cf+'"');
  claim(e,'V1',r.tok);
  e.API.confirm({r:2,hd:'V1',au:{},nv:'NV A'});
  ok(p().sl===4&&p().given===1,'sau khi trao: kho 4, đã trao 1');
  let again;try{e.API.confirm({r:2,hd:'V1',au:{}});again='NO'}catch(x){again=x.message}
  ok(/đã được trao rồi/.test(again),'trao lần 2 bị chặn: "'+again+'"')});

T('8. Lượt đua bỏ dở (đua xong, khách không nhập thông tin) → giữ kho VĨNH VIỄN (rủi ro đã biết)',()=>{
  const e=mkEnv();e.setStore('CH1');e.addPrize('CH1','Ly nhựa',10,3);e.reset();
  for(let i=0;i<3;i++)race(e,'CH1','X'+i); // 3 lượt, không ai nhập thông tin
  e.addDays(3);e.reset();
  const r=race(e,'CH1','X9');
  ok(/hết quà/.test(r.err||''),'3 lượt bỏ dở giữ hết 3 suất kho, 3 ngày sau lượt thật vẫn báo: "'+r.err+'" → không tự hết hạn');
  ok(mgrAll(e).prizes[0].sl===3,'kho thật vẫn 3 (chưa trao cái nào) nhưng "còn quay được" = 0')});

T('9. Đua hàng loạt bằng số hóa đơn bịa có thể vét sạch quà của cửa hàng (rủi ro đã biết)',()=>{
  const e=mkEnv();e.setStore('CH1');PRIZES.forEach(p=>e.addPrize('CH1',p,10,20));e.reset();
  let n=0;for(let i=0;i<500;i++){if(!race(e,'CH1','FAKE'+i).err)n++}
  ok(n===120,'chỉ cần '+n+' lượt với số hóa đơn bịa là cửa hàng hết sạch 120 quà; hệ thống không có kiểm tra số tiền/định dạng hóa đơn')});

T('10. Công tắc quà VIP toàn hệ thống: TẮT → mọi cửa hàng VIP = 0%, BẬT lại → ra bình thường',()=>{
  const e=mkEnv();['CH1','CH2'].forEach(s=>{e.setStore(s);e.addPrize(s,'Ly nhựa',50,1e6);e.addPrize(s,'Bánh ổ size 12',50,1e6,{vip:true})});e.reset();
  const vipWins=(st,tag)=>{let n=0;for(let i=0;i<300;i++){if(race(e,st,tag+i).ten==='Bánh ổ size 12')n++}return n};
  ok(mgrAll(e).cfg.VipOn===true,'chưa có khóa VipOn → mặc định BẬT (adminAll.cfg.VipOn = true)');
  ok(vipWins('CH1','A')>50,'đang BẬT: quà VIP ra bình thường ở CH1');
  e.API.saveCfg({k:'VipOn',v:false,au:{}});
  ok(mgrAll(e).cfg.VipOn===false,'sau khi TẮT: adminAll.cfg.VipOn = false');
  ok(vipWins('CH1','B')===0&&vipWins('CH2','C')===0,'đang TẮT: 600 lượt ở CẢ 2 cửa hàng, quà VIP = 0 lần');
  const pub=e.API.pub({});
  ok(pub.prizes['CH1'].length===2,'pub: vẫn liệt kê cả 2 quà (cửa hàng vẫn vào đua được), nhưng đua chỉ ra quà thường (đã kiểm ở trên)');
  ok(pub.show['CH1'].length===2,'pub.show: cọp VIP vẫn hiện trên đường đua (nhưng không trúng)');
  const ch1=mgrAll(e).prizes.find(p=>p.store==='CH1'&&p.vip);ok(ch1.sl===1e6&&ch1.bat===true,'cấu hình từng quà VIP (kho, bật) giữ nguyên khi tắt');
  e.API.saveCfg({k:'VipOn',v:true,au:{}});
  ok(vipWins('CH2','D')>50,'BẬT lại: quà VIP ra lại bình thường');
  let bad;try{e.API.saveCfg({k:'KhongCo',v:1,au:{}});bad='NO'}catch(x){bad=x.message}
  ok(/Khóa không hợp lệ/.test(bad),'khóa lạ vẫn bị chặn');
  const E2=mkEnv();E2.setStore('CH3');E2.addPrize('CH3','Bánh ổ size 12',50,5,{vip:true});E2.reset();
  const r=race(E2,'CH3','V1');claim(E2,'V1',r.tok);
  E2.API.saveCfg({k:'VipOn',v:false,au:{}});
  E2.API.confirm({r:2,hd:'V1',au:{},nv:'NV'});
  ok(E2.API.adminAll({}).prizes[0].given===1,'VIP đã trúng trước khi tắt vẫn TRAO QUÀ được bình thường');
  ok(/hết quà/.test(race(E2,'CH3','V2').err||''),'cửa hàng chỉ có quà VIP + đang TẮT → báo hết quà')});

console.log('\nTỔNG KẾT: '+pass+' đạt, '+fail+' không đạt');process.exit(fail?1:0);
