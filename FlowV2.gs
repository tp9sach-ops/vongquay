/* FlowV2.gs v53 - luồng ĐUA TRƯỚC, NHẬP HÓA ĐƠN SAU cho Đua Cọp (repo luutru).
   v53: ĐUA XONG LÀ GHI LƯỢT NGAY ('Chưa trao') -> trang admin có nút TRAO QUÀ liền. Số hóa đơn (bill) và chia sẻ FB / tên + SĐT (claim) chỉ BỔ SUNG thông tin vào đúng lượt đó (tìm theo token), trao rồi vẫn bổ sung được.
   Thêm vào Apps Script thành 1 TỆP MỚI tên FlowV2 (nằm dưới Code.gs), giữ nguyên Code.gs, rồi Triển khai phiên bản mới. */
/* v54: đua xong -> admin thấy quà ngay ở trạng thái 'Chờ nhập thông tin' (chưa có nút); khách nhập hóa đơn + XÁC NHẬN -> 'Chưa trao' -> hiện nút TRAO QUÀ. */
var pubTruocV2=API.pub;
API.pub=function(d){var r=pubTruocV2(d);r.hdSau=true;r.ghiNgay=54;return r};
/* Đua trước, nhập hóa đơn sau: bốc quà nhưng CHƯA ghi sheet, chưa giữ kho; nhớ kết quả 6 giờ theo token */
API.racetry=function(d){
 var st=canon(d.store||'');if(!st)throw new Error('Cửa hàng không hợp lệ');
 var K=sh(S.K),n=K.getLastRow(),KV=n>1?K.getRange(2,1,n-1,8).getValues():[];
 var rs=reservedMap(KV),G=rowsR(S.G),t=today(),tm=G.some(function(r){return on(r.Vip)})?todayWins(KV):{},ps=G.filter(function(r){return nk(r.CuaHang)===nk(st)&&on(r.Bat)&&Number(r.TyLe)>0&&availOf(r,rs)>0&&vipOpen(r,tm,t)});
 if(!ps.length)throw new Error('Cửa hàng đã hết quà tặng, xin lỗi bạn');
 var x=Math.random()*ps.reduce(function(a,r){return a+Number(r.TyLe)},0),p=ps[ps.length-1];
 for(var i=0;i<ps.length;i++){x-=Number(ps[i].TyLe);if(x<0){p=ps[i];break}}
 var tok=Utilities.getUuid();
 CC.put('r_'+tok,JSON.stringify({st:st,id:String(p.ID),ten:p.Ten}),21600);
 return{id:String(p.ID),ten:p.Ten,tok:tok}
};
/* v53: đua xong (khách đã thấy quà) -> ghi lượt NGAY, trạng thái 'Chưa trao', giữ chỗ kho. Gọi lại nhiều lần vẫn chỉ 1 dòng (theo token). */
API.raced=function(d){
 var tok=String(d.tok||'');if(!tok)throw new Error('Thiếu thông tin lượt đua');
 return L(function(){
  var K=sh(S.K),n=K.getLastRow();
  if(K.getRange(1,11).getValue()==='')K.getRange(1,11).setValue('Token');
  var KV=n>1?K.getRange(2,1,n-1,11).getValues():[];
  if(KV.some(function(r){return String(r[10])===tok}))return{ok:1};
  var c=CC.get('r_'+tok);if(!c)throw new Error('Lượt đua đã quá hạn, vui lòng đua lại');
  var w=JSON.parse(c),rs=reservedMap(KV),G=rowsR(S.G),t=today(),p=G.filter(function(r){return nk(r.CuaHang)===nk(w.st)&&String(r.ID)===w.id})[0];
  if(!p||availOf(p,rs)<=0||!vipOpen(p,on(p.Vip)?todayWins(KV):{},t))throw new Error('Quà này vừa hết, xin lỗi bạn. Vui lòng đua lại');
  K.getRange(n+1,3,1,3).setNumberFormat('@');
  K.appendRow([new Date(),w.st,'Khách chưa nhập thông tin','','','',w.ten,'Chờ nhập thông tin','','',tok]);
  bumpPub();return{ok:1}
 })
};
/* Nhập số hóa đơn: GHI VÀO ĐÚNG LƯỢT đã ghi lúc đua (theo token). Chưa có lượt (mạng lỗi lúc đua xong) thì ghi mới như cũ. */
API.bill=function(d){
 var hd=String(d.hd||'').trim().toUpperCase(),tok=String(d.tok||'');
 if(!hd)throw new Error('Vui lòng nhập số hóa đơn');
 if(!tok)throw new Error('Thiếu thông tin lượt đua');
 return L(function(){
  var K=sh(S.K),n=K.getLastRow(),nvc=nvCode(),isNv=!!nvc&&nk(hd)===nvc;
  if(K.getRange(1,11).getValue()==='')K.getRange(1,11).setValue('Token');
  var KV=n>1?K.getRange(2,1,n-1,11).getValues():[],i=-1;
  for(var j=KV.length-1;j>=0;j--)if(String(KV[j][10])===tok){i=j;break}
  var dup=function(){return !isNv&&KV.some(function(r,k){return k!==i&&String(r[4]).trim().toUpperCase()===hd})};
  if(i>=0){
   var old=String(KV[i][4]).trim().toUpperCase();
   if(old===hd)return{trao:1};
   if(old)throw new Error('Lượt đua này đã nhập hóa đơn khác');
   if(dup())throw new Error('Hóa đơn này đã tham gia đua, vui lòng kiểm tra lại số hóa đơn');
   K.getRange(i+2,5,1,2).setNumberFormat('@').setValues([[hd,isNv?'NV':'']]);
   if(KV[i][7]==='Chờ nhập thông tin')K.getRange(i+2,8).setValue('Chưa trao');
   bumpPub();return{trao:1}
  }
  var c=CC.get('r_'+tok);if(!c)throw new Error('Lượt đua đã quá hạn, vui lòng đua lại');
  var w=JSON.parse(c);
  if(dup())throw new Error('Hóa đơn này đã tham gia đua, vui lòng kiểm tra lại số hóa đơn');
  var rs=reservedMap(KV),G=rowsR(S.G),t=today(),p=G.filter(function(r){return nk(r.CuaHang)===nk(w.st)&&String(r.ID)===w.id})[0];
  if(!p||availOf(p,rs)<=0||!vipOpen(p,on(p.Vip)?todayWins(KV):{},t))throw new Error('Quà này vừa hết, xin lỗi bạn. Vui lòng đua lại');
  K.getRange(n+1,3,1,3).setNumberFormat('@');
  K.appendRow([new Date(),w.st,'Khách chưa nhập thông tin','',hd,isNv?'NV':'',w.ten,'Chưa trao','','',tok]);
  bumpPub();return{trao:1}
 })
};
/* Chia sẻ FB / nhập tên + SĐT: BỔ SUNG thông tin khách vào lượt (theo token), không đổi trạng thái trao (trao rồi vẫn cập nhật được). */
var claimTruocV2=API.claim;
API.claim=function(d){
 var tok=String(d.tok||''),ten=String(d.ten||'').trim(),sdt=String(d.sdt||'').replace(/[^0-9]/g,'');
 if(!tok)throw new Error('Thiếu thông tin lượt đua');
 if(d.fbt)return claimTruocV2(d);/* đăng nhập FB (không còn dùng) giữ cách cũ */
 if(d.share&&!sdt){ten=ten||'Khách chia sẻ FB';sdt='Chia sẻ FB'}
 else if(sdt==='999'){ten=ten||'Khách không SĐT'}
 else{if(!/^0[0-9]{9}$/.test(sdt))throw new Error('Số điện thoại không hợp lệ (10 số, bắt đầu bằng 0)');ten=ten||'Khách '+sdt.slice(-4)}
 return L(function(){
  var K=sh(S.K),n=K.getLastRow();if(n<2)throw new Error('Không tìm thấy lượt đua');
  var v=K.getRange(2,1,n-1,11).getValues(),i=-1;
  for(var j=v.length-1;j>=0;j--)if(String(v[j][10])===tok){i=j;break}
  if(i<0)throw new Error('Không tìm thấy lượt đua của hóa đơn này');
  var cur=String(v[i][3]);
  /* đã có SĐT thật thì chia sẻ / 999 không ghi đè; SĐT thật thì luôn ghi */
  var real=/^0[0-9]{9}$/.test(sdt),curReal=/^0[0-9]{9}$/.test(cur)||/^FB:/.test(cur);
  if(real||!curReal){
   if(!(sdt==='999'&&cur==='Chia sẻ FB'))K.getRange(i+2,3,1,2).setNumberFormat('@').setValues([[ten,sdt]])}
  if(v[i][7]==='Chờ nhập thông tin')K.getRange(i+2,8).setValue('Chưa trao');
  bumpPub();return{qua:v[i][6],ch:v[i][1]}
 })
};
