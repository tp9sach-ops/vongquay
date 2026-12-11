/* FlowV2.gs - luồng ĐUA TRƯỚC, NHẬP HÓA ĐƠN SAU cho Đua Cọp (repo luutru).
   Thêm vào Apps Script thành 1 TỆP MỚI tên FlowV2 (nằm dưới Code.gs), giữ nguyên Code.gs, rồi Triển khai phiên bản mới. */
var pubTruocV2=API.pub;
API.pub=function(d){var r=pubTruocV2(d);r.hdSau=true;return r};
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
/* Nhập hóa đơn sau khi đua: kiểm trùng hóa đơn, kiểm quà còn không, rồi mới ghi lượt đua */
API.bill=function(d){
 var hd=String(d.hd||'').trim().toUpperCase(),tok=String(d.tok||'');
 if(!hd)throw new Error('Vui lòng nhập số hóa đơn');
 if(!tok)throw new Error('Thiếu thông tin lượt đua');
 return L(function(){
  var K=sh(S.K),n=K.getLastRow(),nvc=nvCode(),isNv=!!nvc&&nk(hd)===nvc;
  if(K.getRange(1,11).getValue()==='')K.getRange(1,11).setValue('Token');
  var KV=n>1?K.getRange(2,1,n-1,11).getValues():[];
  /* gửi lại do mất mạng: lượt này đã ghi rồi thì coi như xong */
  var mine=KV.filter(function(r){return String(r[10])===tok})[0];
  if(mine){if(String(mine[4]).trim().toUpperCase()===hd)return mine[7]==='Chờ nhập thông tin'?1:{trao:1};throw new Error('Lượt đua này đã nhập hóa đơn khác')}
  var c=CC.get('r_'+tok);if(!c)throw new Error('Lượt đua đã quá hạn, vui lòng đua lại');
  var w=JSON.parse(c);
  if(!isNv&&KV.some(function(r){return String(r[4]).trim().toUpperCase()===hd}))throw new Error('Hóa đơn này đã tham gia đua, vui lòng kiểm tra lại số hóa đơn');
  var rs=reservedMap(KV),G=rowsR(S.G),t=today(),p=G.filter(function(r){return nk(r.CuaHang)===nk(w.st)&&String(r.ID)===w.id})[0];
  if(!p||availOf(p,rs)<=0||!vipOpen(p,on(p.Vip)?todayWins(KV):{},t))throw new Error('Quà này vừa hết, xin lỗi bạn. Vui lòng đua lại');
  K.getRange(n+1,4,1,2).setNumberFormat('@');
  /* ghi thẳng 'Chưa trao': nhân viên bấm TRAO QUÀ được ngay, khách không cần chia sẻ */
  K.appendRow([new Date(),w.st,'Khách không SĐT','999',hd,isNv?'NV':'',w.ten,'Chưa trao','','',tok]);
  CC.remove('r_'+tok);bumpPub();return{trao:1}
 })
};
