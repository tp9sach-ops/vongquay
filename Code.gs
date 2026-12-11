var S={A:'Admin',C:'CuaHang',G:'GiaiThuong',K:'KhachQuay',H:'CauHinh',Q:'AnhQua'};
var CC=CacheService.getScriptCache();
function sh(n){var s=SpreadsheetApp.getActive().getSheetByName(n);if(!s&&n===S.Q){s=SpreadsheetApp.getActive().insertSheet(n);s.appendRow(['Ten','Anh'])}return s}
function rowsR(n){var v=sh(n).getDataRange().getValues(),h=v.shift(),out=[];v.forEach(function(r,i){if(r.join('')==='')return;var o={_r:i+2};h.forEach(function(k,j){o[k]=r[j]});out.push(o)});return out}
function nz(x){return String(x==null?'':x).replace(/[^0-9]/g,'').replace(/^0+/,'')}
function on(x){return x===true||String(x).toUpperCase()==='TRUE'}
function nk(x){return String(x==null?'':x).normalize('NFC').replace(/\s+/g,' ').trim().toLowerCase()}
function canon(n){var k=nk(n),a=stores();for(var i=0;i<a.length;i++)if(nk(a[i])===k)return a[i];return ''}
function cg(k,f,t){var v=CC.get(k);if(v!==null)return JSON.parse(v);var r=f();try{CC.put(k,JSON.stringify(r),t||120)}catch(e){}return r}
function ver(){return CC.get('v')||'0'}
function bumpPub(){CC.put('v',String(Date.now()),21600)}
function bump(){bumpPub();CC.removeAll(['cfg','img','st','adm','qimg'])}
function cfg(){return cg('cfg',function(){var o={};rowsR(S.H).forEach(function(r){if(r.Khoa==='TieuDe'||r.Khoa==='MinTien'||r.Khoa==='VipOn')o[r.Khoa]=r.GiaTri});return o})}
function imgs(){return cg('img',function(){var o={};rowsR(S.H).forEach(function(r){if(r.Khoa==='Logo'||r.Khoa==='Nen')o[r.Khoa]=r.GiaTri});return o},300)}
function qimg(){return cg('qimg',function(){var o={};rowsR(S.Q).forEach(function(r){if(r.Ten&&r.Anh)o[r.Ten]=r.Anh});return o},300)}
function allSt(){return cg('st',function(){return rowsR(S.C).map(function(r){return{ten:r.Ten,bat:on(r.Bat)}})})}
function stores(){return allSt().filter(function(s){return s.bat}).map(function(s){return s.ten})}
/* ===== QUÀ VIP: cột thêm ở sheet GiaiThuong: Vip, SlNgay (số quà ra tối đa/ngày), NgayBD, NgayKT (yyyy-mm-dd), SlBanDau ===== */
var GH=['ID','CuaHang','Ten','TyLe','SoLuong','Bat','Vip','SlNgay','NgayBD','NgayKT','SlBanDau'],TZ='Asia/Ho_Chi_Minh';
function today(){return Utilities.formatDate(new Date(),TZ,'yyyy-MM-dd')}
function dstr(x){if(x===''||x==null)return '';if(x instanceof Date)return Utilities.formatDate(x,TZ,'yyyy-MM-dd');var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(x).trim());return m?m[1]+'-'+m[2]+'-'+m[3]:''}
/* Sửa mã quà (ID) trống hoặc trùng trong cùng cửa hàng: nếu không, bấm Lưu ở dòng thứ 2 trở đi sẽ ghi nhầm dòng 1. */
function newId(){return 'g'+Utilities.getUuid().replace(/-/g,'').slice(0,7)}
function fixIds(){var g=sh(S.G),n=g.getLastRow();if(n<2)return;var v=g.getRange(2,1,n-1,2).getValues(),seen={},ch=false;
 for(var i=0;i<v.length;i++){var id=String(v[i][0]==null?'':v[i][0]).trim(),st=String(v[i][1]==null?'':v[i][1]);if(!id&&!st)continue;var k=st+'|'+id;if(!id||seen[k]){id=newId();k=st+'|'+id;ch=true}seen[k]=1;v[i][0]=id}
 if(ch){g.getRange(2,1,v.length,1).setNumberFormat('@').setValues(v.map(function(r){return[r[0]]}));bumpPub()}}
function ensureG(){var g=sh(S.G);if(g.getMaxColumns()<GH.length)g.insertColumnsAfter(g.getMaxColumns(),GH.length-g.getMaxColumns());var c=g.getRange(1,1,1,GH.length),v=c.getValues()[0],ch=false;for(var i=6;i<GH.length;i++)if(v[i]!==GH[i]){v[i]=GH[i];ch=true}if(ch){c.setValues([v]);g.getRange(1,7,1,GH.length-6).setFontWeight('bold').setBackground('#c8102e').setFontColor('#ffffff');g.getRange(2,9,Math.max(1,g.getMaxRows()-1),2).setNumberFormat('@')}fixIds()}
/* Số lần mỗi quà đã trúng TRONG HÔM NAY (mọi trạng thái, kể cả chưa trao, kể cả lượt nhập mã nhân viên) theo cửa hàng|quà */
function todayWins(rows){var m={},t=today(),v=rows;if(!v){var K=sh(S.K),n=K.getLastRow();if(n<2)return m;var a=Math.max(2,n-2999);v=K.getRange(a,1,n-a+1,8).getValues()}v.forEach(function(r){if(dstr(r[0])===t){var k=nk(r[1])+'|'+nk(r[6]);m[k]=(m[k]||0)+1}});return m}
/* Quà VIP còn được quay không: trong thời gian chạy và chưa ra đủ số lượng của hôm nay (đủ số => tỷ lệ tự động = 0% đến hết ngày) */
/* Công tắt quà VIP toàn hệ thống (CauHinh: VipOn). Chưa có dòng này = BẬT. TẮT = mọi quà VIP ở MỌI cửa hàng có tỷ lệ 0% (không trúng được) */
function vipOn(){var v=cfg().VipOn;return v===undefined||v===null||v===''||on(v)}
function vipOpen(r,tm,t){if(!on(r.Vip))return true;if(!vipOn())return false;var b=dstr(r.NgayBD),e=dstr(r.NgayKT);if(b&&t<b)return false;if(e&&t>e)return false;var c=Number(r.SlNgay)||0;return !(c>0&&(tm[nk(r.CuaHang)+'|'+nk(r.Ten)]||0)>=c)}
/* MÃ NHÂN VIÊN (bảo mật): đặt ở sheet CauHinh, dòng Khoa=MaNV, GiaTri=<mã>. Dùng khi máy in bill lỗi, không có số hóa đơn: nhân viên nhập mã này vào ô Số hóa đơn => khách thật được đua, KHÔNG kiểm trùng số hóa đơn, dùng được nhiều lần. Lượt đua này là lượt THẬT: vẫn giữ chỗ kho, vẫn tính giới hạn quà VIP/ngày, vẫn trao quà và trừ kho như thường; chỉ đánh dấu cột SoTien='NV' để đối soát. Mã không được trả về cho khách. Chưa có dòng MaNV = tính năng tắt. */
function nvCode(){var f=rowsR(S.H).filter(function(r){return r.Khoa==='MaNV'})[0];return f?nk(f.GiaTri):''}
function L(f){var l=LockService.getScriptLock();l.waitLock(25000);try{return f()}finally{l.releaseLock()}}
function setup(){
 var T={Admin:['SDT','Ten','Quyen','CuaHang'],CuaHang:['Ten','Bat'],GiaiThuong:['ID','CuaHang','Ten','TyLe','SoLuong','Bat','Vip','SlNgay','NgayBD','NgayKT','SlBanDau'],KhachQuay:['ThoiGian','CuaHang','Ten','SDT','SoHoaDon','SoTien','Qua','TrangThai','NguoiXacNhan','ThoiGianXacNhan','Token','FbUid','FbTen'],CauHinh:['Khoa','GiaTri'],AnhQua:['Ten','Anh']};
 var ss=SpreadsheetApp.getActive();
 Object.keys(T).forEach(function(n){var s=ss.getSheetByName(n)||ss.insertSheet(n);if(s.getLastRow()==0){s.getRange(1,1,1,T[n].length).setValues([T[n]]).setFontWeight('bold').setBackground('#c8102e').setFontColor('#ffffff');s.setFrozenRows(1)}});
 sh('Admin').getRange('A:A').setNumberFormat('@');sh('KhachQuay').getRange('D:E').setNumberFormat('@');
 if(sh('Admin').getLastRow()<2)sh('Admin').appendRow(['0900000000','Quản lý mẫu','quản lý','']);
 if(sh('CuaHang').getLastRow()<2){['Cửa hàng 1','Cửa hàng 2'].forEach(function(c){sh('CuaHang').appendRow([c,true]);[['Bánh sầu riêng mini',30,50],['Voucher giảm 20K',30,100],['Hộp bánh sầu riêng',5,10],['Nón ông già Noel',25,60]].forEach(function(p){sh('GiaiThuong').appendRow([Utilities.getUuid().slice(0,8),c,p[0],p[1],p[2],true])})})}
 if(sh('CauHinh').getLastRow()<2){[['TieuDe','VÒNG QUAY MAY MẮN'],['MinTien',199000],['Logo',''],['Nen','']].forEach(function(r){sh('CauHinh').appendRow(r)})}
}
function master(){var f=rowsR(S.H).filter(function(r){return r.Khoa==='MaTong'})[0];return f?String(f.GiaTri||''):''}
function storeRow(n){return rowsR(S.C).filter(function(r){return nk(r.Ten)===nk(n)})[0]}
function newKey(){return Utilities.getUuid().replace(/-/g,'').slice(0,14)}
function storeKey(n){var C=sh(S.C);if(C.getRange(1,3).getValue()!=='Ma')C.getRange(1,3).setValue('Ma');var f=storeRow(n);if(!f)throw new Error('Không tìm thấy cửa hàng');if(f.Ma)return String(f.Ma);var k=newKey();C.getRange(f._r,3).setValue(k);return k}
function auth(d){var a=d.au||{};
 if(a.k&&a.ch){var f=storeRow(a.ch);if(!f||!f.Ma||String(f.Ma)!==String(a.k))throw new Error('Link admin không đúng hoặc đã bị đổi mã');return{ten:'Admin '+f.Ten,mgr:false,own:f.Ten,stores:[f.Ten]}}
 if(!String(a.sdt||'').trim()&&!String(a.ten||'').trim()){var m=master();if(m&&String(a.mk||'')!==m)throw new Error('Thiếu mã quản lý tổng');return{ten:'Quản lý',mgr:true,stores:allSt().map(function(x){return x.ten})}}var t=String(a.ten||'').trim().toLowerCase(),s=nz(a.sdt);var A=cg('adm',function(){return rowsR(S.A).map(function(r){return{s:nz(r.SDT),t:String(r.Ten).trim().toLowerCase(),n:r.Ten,q:String(r.Quyen).toLowerCase(),c:String(r.CuaHang||'')}})});var u=A.filter(function(x){return x.s===s&&x.t===t})[0];if(!u)throw new Error('Sai số điện thoại hoặc tên');var m=u.q.indexOf('quản')>=0;return{ten:u.n,mgr:m,stores:m?allSt().map(function(x){return x.ten}):u.c.split(',').map(function(x){return x.trim()}).filter(String)}}
function mgr(d){var u=auth(d);if(!u.mgr)throw new Error('Chỉ quản lý mới được thực hiện thao tác này');return u}
/* Quản lý tổng: mọi cửa hàng. Admin cửa hàng (có mã riêng): chỉ cửa hàng của mình, và ép d.store về đúng cửa hàng đó */
function sOwn(d,store){var u=auth(d);if(u.mgr)return u;if(u.own&&nk(u.own)===nk(store)){d.store=u.own;return u}throw new Error('Bạn không có quyền với cửa hàng này')}
function reservedMap(rows){var m={},v=rows;if(!v){var K=sh(S.K),n=K.getLastRow();if(n<2)return m;v=K.getRange(2,1,n-1,8).getValues()}v.forEach(function(r){if(r[7]==='Chưa trao'||r[7]==='Chờ nhập thông tin'){var k=nk(r[1])+'|'+nk(r[6]);m[k]=(m[k]||0)+1}});return m}
function availOf(p,rs){return Number(p.SoLuong)-(rs[nk(p.CuaHang)+'|'+nk(p.Ten)]||0)}
/* Quay trúng quà. KHÔNG trừ kho ở đAy: kho chỉ trừ khi bấm TRAO QUÀ (confirm). Quà đã trúng mà chưa trao được giữ chỗ để không phát lố. Quà (thường hay VIP) có tồn = 0 => tỷ lệ 0%, không bao giờ trúng. */
function draw(d,ten,sdt,tt,tok){
 var hd=String(d.hd||'').trim().toUpperCase(),st=canon(d.store||'');
 if(!hd)throw new Error('Vui lòng nhập số hóa đơn');
 if(!st)throw new Error('Cửa hàng không hợp lệ');
 return L(function(){
  var K=sh(S.K),n=K.getLastRow(),nvc=nvCode(),isNv=!!nvc&&nk(hd)===nvc;
  if(K.getRange(1,11).getValue()==='')K.getRange(1,11).setValue('Token');
  var KV=n>1?K.getRange(2,1,n-1,8).getValues():[];
  if(!isNv&&KV.some(function(r){return String(r[4]).trim().toUpperCase()===hd}))throw new Error('Hóa đơn này đã tham gia đua, không thể đua lại');
  var rs=reservedMap(KV),G=rowsR(S.G),t=today(),tm=G.some(function(r){return on(r.Vip)})?todayWins(KV):{},ps=G.filter(function(r){return nk(r.CuaHang)===nk(st)&&on(r.Bat)&&Number(r.TyLe)>0&&availOf(r,rs)>0&&vipOpen(r,tm,t)});
  if(!ps.length)throw new Error('Cửa hàng đã hết quà tặng, xin lỗi bạn');
  var tot=ps.reduce(function(a,r){return a+Number(r.TyLe)},0),x=Math.random()*tot,p=ps[ps.length-1];
  for(var i=0;i<ps.length;i++){x-=Number(ps[i].TyLe);if(x<0){p=ps[i];break}}
  K.getRange(n+1,4,1,2).setNumberFormat('@');
  K.appendRow([new Date(),st,ten,sdt,hd,isNv?'NV':'',p.Ten,tt,'','',tok]);
  bumpPub();
  return{id:String(p.ID),ten:p.Ten,tok:tok}
 })
}
var API={
/* pub: prizes = MỌI quà đang bật (kể cả hết kho / tỷ lệ 0%) để cửa hàng vẫn vào đua được; quà hết có tỷ lệ 0% nên không bao giờ trúng (draw() chỉ chọn quà còn kho). Nếu TẤT CẢ quà đều hết thì lúc bấm đua máy chủ báo 'hết quà' và KHÔNG tính hóa đơn. show = MỌI quà đang bật kể cả hết kho hoặc tỷ lệ 0% (để game vẫn dựng cọp trên đường đua). Quà hết không bao giờ trúng vì draw() chỉ chọn trong quà còn kho. */
pub:function(d){var st=stores(),c=cfg(),im=imgs(),p=cg('pb_'+ver(),function(){var by={},sw={},rs=reservedMap(),G=rowsR(S.G),t=today(),tm=G.some(function(r){return on(r.Vip)})?todayWins():{};G.forEach(function(r){var cn=canon(r.CuaHang);if(!cn||!on(r.Bat))return;(sw[cn]=sw[cn]||[]).push({id:String(r.ID),ten:r.Ten});(by[cn]=by[cn]||[]).push({id:String(r.ID),ten:r.Ten})});return{by:by,sw:sw}},20);return{cfg:{TieuDe:c.TieuDe,MinTien:Number(c.MinTien||0),Logo:im.Logo,Nen:im.Nen},stores:st,prizes:p.by,show:p.sw,imgs:qimg()}},
/* Cách cũ (vòng quay): gửi đủ tên + SĐT + hóa đơn ngay lúc quay */
spin:function(d){
 var ten=String(d.ten||'').trim(),sdt=String(d.sdt||'').replace(/[^0-9]/g,'');
 if(!ten)throw new Error('Vui lòng nhập họ tên');
 if(!/^0[0-9]{9}$/.test(sdt))throw new Error('Số điện thoại không hợp lệ (10 số, bắt đầu bằng 0)');
 return draw(d,ten,sdt,'Chưa trao','')
},
/* Đua Cọp: chọn cửa hàng + số hóa đơn -> đua -> trúng quà -> khách nhập tên/SĐT (claim) */
race:function(d){return draw(d,'','','Chờ nhập thông tin',Utilities.getUuid())},
claim:function(d){
 var hd=String(d.hd||'').trim().toUpperCase(),tok=String(d.tok||''),ten=String(d.ten||'').trim(),sdt=String(d.sdt||'').replace(/[^0-9]/g,''),fbId='',fbTen='';
 if(!tok||!hd)throw new Error('Thiếu thông tin lượt đua');
 if(d.fbt){
  /* Xác minh phía máy chủ: hỏi Facebook ai là chủ access token, không tin UID do trình duyệt gửi */
  var rp;try{rp=UrlFetchApp.fetch('https://graph.facebook.com/v19.0/me?fields=id,name&access_token='+encodeURIComponent(String(d.fbt)),{muteHttpExceptions:true})}catch(e){throw new Error('Không kết nối được Facebook, vui lòng thử lại')}
  var fj={};try{fj=JSON.parse(rp.getContentText())}catch(e){}
  if(!fj.id)throw new Error('Đăng nhập Facebook không hợp lệ, vui lòng thử lại');
  fbId=String(fj.id);fbTen=String(fj.name||'');ten=ten||fbTen
 }else if(d.share&&!sdt){
  /* Khách bấm chia sẻ Facebook: hợp lệ để trao quà, không cần tên/SĐT */
  ten=ten||'Khách chia sẻ FB';sdt='Chia sẻ FB'
 }else if(sdt==='999'){
  /* Khách không có SĐT và không có Facebook: nhập 999 vào ô SĐT, để trống tên -> vẫn ghi nhận để nhân viên trao quà */
  ten=ten||'Khách không SĐT'
 }else{
  if(!/^0[0-9]{9}$/.test(sdt))throw new Error('Số điện thoại không hợp lệ (10 số, bắt đầu bằng 0)');
  ten=ten||'Khách '+sdt.slice(-4)
 }
 return L(function(){
  var K=sh(S.K),n=K.getLastRow();if(n<2)throw new Error('Không tìm thấy lượt đua');
  if(K.getRange(1,12).getValue()==='')K.getRange(1,12,1,2).setValues([['FbUid','FbTen']]);
  var v=K.getRange(2,1,n-1,11).getValues(),i=-1;
  for(var j=v.length-1;j>=0;j--)if(String(v[j][4]).trim().toUpperCase()===hd&&String(v[j][10])===tok){i=j;break}
  if(i<0)throw new Error('Không tìm thấy lượt đua của hóa đơn này');
  var up=v[i][7]==='Chưa trao'&&String(v[i][3])==='Chia sẻ FB'&&!d.share;/* đã chia sẻ trước, nay bổ sung tên + SĐT */
  if(v[i][7]!=='Chờ nhập thông tin'&&!up)throw new Error('Lượt đua này đã nhập thông tin rồi');
  /* Cột SDT: có FB thì ghi "FB:<uid>" để màn nhân viên/Admin vẫn thấy một mã định danh để đối chiếu */
  K.getRange(i+2,3,1,2).setNumberFormat('@').setValues([[ten,fbId?'FB:'+fbId:sdt]]);
  K.getRange(i+2,12,1,2).setNumberFormat('@').setValues([[fbId,fbTen]]);
  K.getRange(i+2,8).setValue('Chưa trao');
  bumpPub();return{qua:v[i][6],ch:v[i][1],fb:fbId}
 })
},
/* Thông báo cho admin: số quà đang chờ trao + vài dòng mới nhất */
pending:function(d){var u=auth(d),K=sh(S.K),n=K.getLastRow();if(n<2)return{n:0,latest:[]};var v=K.getRange(2,1,n-1,8).getValues(),c=0,l=[];v.forEach(function(r){if(r[7]==='Chưa trao'&&u.stores.indexOf(r[1])>=0){c++;l.push({ch:r[1],ten:String(r[2]),qua:r[6]})}});return{n:c,latest:l.slice(-3).reverse()}},
login:function(d){var u=auth(d),c=cfg();return{ten:u.ten,mgr:u.mgr,own:u.own||'',stores:u.stores,cfg:c}},
storeLinks:function(d){mgr(d);return allSt().map(function(s){return{ten:s.ten,bat:s.bat,k:storeKey(s.ten)}})},
resetKey:function(d){mgr(d);return L(function(){storeKey(d.ten);var f=storeRow(d.ten),k=newKey();sh(S.C).getRange(f._r,3).setValue(k);return k})},
adminAll:function(d){var u=auth(d);if(!u.mgr&&!u.own)throw new Error('Không có quyền');ensureG();var ok=function(s){return u.mgr||nk(u.own)===nk(s)},c=cfg(),t=today(),K=sh(S.K),n=K.getLastRow(),w={},g={},td={},sn={};
 /* thống kê lượt đua: trúng (mọi trạng thái), đã trao, trúng hôm nay theo quà; số lượt + ngày đầu tiên theo cửa hàng */
 if(n>1)K.getRange(2,1,n-1,8).getValues().forEach(function(r){var dd=dstr(r[0]),s=nk(r[1]),k=s+'|'+nk(r[6]);w[k]=(w[k]||0)+1;if(r[7]==='Đã trao')g[k]=(g[k]||0)+1;if(dd===t)td[k]=(td[k]||0)+1;var o=sn[s]||(sn[s]={n:0,d0:'',nt:0});o.n++;if(dd&&(!o.d0||dd<o.d0))o.d0=dd;if(dd===t)o.nt++});
 return{v:2,today:t,cfg:{TieuDe:c.TieuDe,MinTien:Number(c.MinTien||0),VipOn:vipOn()},stores:allSt().filter(function(s){return ok(s.ten)}).map(function(s){var o=sn[nk(s.ten)]||{n:0,d0:'',nt:0};return{ten:s.ten,bat:s.bat,n:o.n,d0:o.d0,nt:o.nt}}),prizes:rowsR(S.G).filter(function(r){return ok(r.CuaHang)}).map(function(r){var k=nk(r.CuaHang)+'|'+nk(r.Ten);return{id:String(r.ID),store:r.CuaHang,ten:r.Ten,tyle:Number(r.TyLe),sl:Number(r.SoLuong),bat:on(r.Bat),vip:on(r.Vip),sln:Number(r.SlNgay)||0,bd:dstr(r.NgayBD),kt:dstr(r.NgayKT),sb:Number(r.SlBanDau)||0,won:w[k]||0,given:g[k]||0,td:td[k]||0}}),imgs:qimg()}},
savePrize:function(d){sOwn(d,d.store);var ten=String(d.ten||'').trim();if(!ten)throw new Error('Vui lòng nhập tên quà');return L(function(){ensureG();var f=d.id?rowsR(S.G).filter(function(r){return String(r.ID)===String(d.id)&&r.CuaHang===d.store})[0]:null,id=f?String(f.ID):newId(),has=function(k){return d[k]!==undefined&&d[k]!==null},
 vip=has('vip')?!!d.vip:(f?on(f.Vip):false),
 sln=has('slNgay')?Math.max(0,Math.floor(Number(d.slNgay)||0)):(f?Number(f.SlNgay)||0:0),
 bd=has('ngayBD')?dstr(d.ngayBD):(f?dstr(f.NgayBD):''),
 kt=has('ngayKT')?dstr(d.ngayKT):(f?dstr(f.NgayKT):''),
 sb=has('slBanDau')?Math.max(0,Number(d.slBanDau)||0):(f?Number(f.SlBanDau)||0:Math.max(0,Number(d.sl)||0));
 if(bd&&kt&&kt<bd)throw new Error('Ngày kết thúc phải sau ngày bắt đầu');
 var v=[id,d.store,ten,Number(d.tyle)||0,Number(d.sl)||0,!!d.bat,vip,sln,bd,kt,sb];
 if(f)sh(S.G).getRange(f._r,1,1,GH.length).setValues([v]);else sh(S.G).appendRow(v);
 bumpPub();return{id:id,store:d.store,ten:ten,tyle:v[3],sl:v[4],bat:v[5],vip:vip,sln:sln,bd:bd,kt:kt,sb:sb}})},
delPrize:function(d){sOwn(d,d.store);return L(function(){var f=rowsR(S.G).filter(function(r){return String(r.ID)===String(d.id)&&r.CuaHang===d.store})[0];if(f)sh(S.G).deleteRow(f._r);bumpPub();return 1})},
saveImg:function(d){mgr(d);var t=String(d.ten||'').trim(),v=String(d.v||'');if(!t)throw new Error('Thiếu tên quà');if(v.length>45000)throw new Error('Ảnh quá lớn');return L(function(){var f=rowsR(S.Q).filter(function(r){return r.Ten===t})[0];if(f)sh(S.Q).getRange(f._r,2).setValue(v);else sh(S.Q).appendRow([t,v]);CC.remove('qimg');return 1})},
saveStore:function(d){mgr(d);var t=String(d.ten||'').trim();if(!t)throw new Error('Vui lòng nhập tên cửa hàng');return L(function(){var f=rowsR(S.C).filter(function(r){return r.Ten===t})[0];if(f)sh(S.C).getRange(f._r,2).setValue(d.toggle?!on(f.Bat):!!d.bat);else sh(S.C).appendRow([t,true]);bump();return 1})},
saveCfg:function(d){mgr(d);if(['TieuDe','MinTien','Logo','Nen','VipOn'].indexOf(d.k)<0)throw new Error('Khóa không hợp lệ');var val=d.k==='VipOn'?on(d.v):d.v;return L(function(){var f=rowsR(S.H).filter(function(r){return r.Khoa===d.k})[0];if(f)sh(S.H).getRange(f._r,2).setValue(val);else sh(S.H).appendRow([d.k,val]);bump();return 1})},
hist:function(d){var u=auth(d),K=sh(S.K),n=K.getLastRow();if(n<2)return[];var a=Math.max(2,n-1499),v=K.getRange(a,1,n-a+1,10).getValues(),out=[];v.forEach(function(r,i){if(u.stores.indexOf(r[1])<0)return;out.push({r:a+i,t:Utilities.formatDate(new Date(r[0]),'Asia/Ho_Chi_Minh','dd/MM/yyyy HH:mm'),ch:r[1],ten:r[2],sdt:String(r[3]),hd:String(r[4]),qua:r[6],tt:r[7],ng:r[8],nv:r[5]==='NV'})});return out.reverse().slice(0,500)},
confirm:function(d){var u=auth(d);return L(function(){var K=sh(S.K),r=Number(d.r);if(!(r>1&&r<=K.getLastRow()))throw new Error('Không tìm thấy dòng đua');var v=K.getRange(r,1,1,10).getValues()[0];if(String(v[4])!==String(d.hd))throw new Error('Không tìm thấy dòng đua');if(u.stores.indexOf(v[1])<0)throw new Error('Bạn không có quyền với cửa hàng này');if(v[7]==='Đã trao')throw new Error('Quà này đã được trao rồi');var man=!!d.manual&&v[7]==='Chờ nhập thông tin';if(v[7]!=='Chưa trao'&&!man)throw new Error('Khách chưa nhập thông tin nhận quà, chưa thể trao');if(man&&String(d.nv||'').trim().length<2)throw new Error('Vui lòng nhập tên nhân viên xác nhận');
 var g=rowsR(S.G).filter(function(x){return nk(x.CuaHang)===nk(v[1])&&nk(x.Ten)===nk(v[6])})[0];
 if(!g||Number(g.SoLuong)<1)throw new Error('Kho quà này đã hết, hãy bổ sung số lượng trước khi trao');
 sh(S.G).getRange(g._r,5).setValue(Number(g.SoLuong)-1);
 K.getRange(r,8,1,3).setValues([['Đã trao',(String(d.nv||'').trim()||u.ten)+(man?' (xác nhận thủ công)':''),new Date()]]);bump();return 1})}
};
function doPost(e){var o;try{var d=JSON.parse(e.postData.contents),f=API[d.a];if(!f)throw new Error('Yêu cầu không hợp lệ');o={ok:true,d:f(d)}}catch(x){o={ok:false,m:String(x.message||x)}}return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON)}
function doGet(){return ContentService.createTextOutput('Vong quay 9 Sach: OK')}
