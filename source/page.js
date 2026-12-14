export const page = String.raw`<!doctype html>
<html lang="sl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="theme-color" content="#212121">
  <meta name="description" content="Javni pregledovalnik prostih delovnih mest v Sloveniji">
  <title>DeloRadar · Prosta delovna mesta v Sloveniji</title>
  <style>
    :root{font-family:Inter,ui-sans-serif,-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;color:#192b2b;background:#f7f8f5;font-synthesis:none}
    *{box-sizing:border-box}body{margin:0}button,input,select{font:inherit}button{cursor:pointer}a{color:inherit}button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #76b9a7;outline-offset:2px}
    .shell{max-width:1470px;margin:auto;padding:0 38px}.topbar{height:76px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e5e9e4}.brand{display:flex;align-items:center;gap:12px;text-decoration:none;font-weight:850;font-size:21px;letter-spacing:-1px}.mark{background:#146a5c;color:#fff;width:34px;height:34px;display:grid;place-items:center;border-radius:11px;font-size:20px;box-shadow:0 3px 0 #bcd7cc}.brand span:last-child{color:#146a5c}.topright{display:flex;gap:12px;align-items:center;font-size:12px;font-weight:700;color:#77827c}.priv{background:#e7f1ed;color:#246c5b;border:1px solid #cde5dc;border-radius:24px;padding:7px 12px}.topright .smalllink{color:#52645e;text-decoration:none}.topright .smalllink:hover{text-decoration:underline}
    .intro{display:flex;align-items:flex-end;justify-content:space-between;gap:25px;padding:43px 0 31px}.eyebrow{color:#16876d;font-size:11px;font-weight:850;letter-spacing:1.6px;text-transform:uppercase;margin-bottom:14px}.intro h1{font-size:clamp(30px,3.2vw,48px);line-height:1.1;letter-spacing:-2px;margin:0 0 11px;font-weight:820}.intro p{margin:0;color:#66716e;font-size:14px;line-height:1.65;max-width:690px}.refresh{display:flex;align-items:center;gap:9px;border:1px solid #cbd9d1;color:#1d6a5a;background:#fff;padding:12px 17px;border-radius:10px;font-weight:760;white-space:nowrap;box-shadow:0 2px 3px #e8ece6}.refresh:hover{background:#eff9f3}.refresh:disabled{opacity:.6;cursor:wait}
    .stats{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}.stat{position:relative;border:1px solid #e4eae4;border-radius:14px;padding:21px 24px;background:#fff;min-height:116px}.stat .kicker{font-weight:700;font-size:12px;color:#75817d}.stat .n{display:block;font-weight:850;font-size:30px;letter-spacing:-1px;margin-top:12px;line-height:1}.stat .foot{position:absolute;right:22px;bottom:23px;font-size:11px;color:#8d9a96}.stat.highlight{background:#165f51;color:#fff;border-color:#165f51}.stat.highlight .kicker,.stat.highlight .foot{color:#b5d3ca}.stat.highlight .n{color:#fff}.stat .lightdot{position:absolute;right:22px;top:23px;width:10px;height:10px;border-radius:50%;background:#83dec0;box-shadow:0 0 0 5px #ffffff17}
    .content{display:grid;grid-template-columns:236px minmax(0,1fr);gap:27px;margin-top:29px;align-items:start}.sidebar{display:flex;flex-direction:column;gap:18px}.panel{background:#fff;border:1px solid #e5ebe5;border-radius:13px;padding:21px}.sectionlabel{font-size:11px;text-transform:uppercase;letter-spacing:1.15px;font-weight:850;color:#8a9791;margin:0 0 18px}.filterhead{display:flex;justify-content:space-between;align-items:center}.clear{color:#0c8269;background:transparent;border:0;font-size:12px;font-weight:750;padding:3px}.filtergroup{margin-bottom:20px}.filtergroup:last-child{margin-bottom:0}.filtergroup label{display:block;font-size:12px;color:#475853;font-weight:800;margin-bottom:8px}.field{width:100%;border:1px solid #e0e7df;border-radius:9px;background:#fbfcfa;padding:10px 11px;font-size:12px;color:#263d36;outline:0}.field:focus{border-color:#61b393;box-shadow:0 0 0 3px #caeee0}.checkrow{display:flex;align-items:center;gap:10px;margin:11px 0;color:#53625d;font-size:12px;cursor:pointer}.checkrow input{accent-color:#167c62;width:15px;height:15px}.sourceitem{display:flex;justify-content:space-between;gap:6px;font-size:12px;color:#52645d;margin:14px 0}.sourceitem .pill{font-size:10px;font-weight:800;color:#207e66;background:#e7f6ec;border-radius:8px;padding:3px 6px}.sourceitem .pill.err{background:#fff1e5;color:#ad6c35}.sourceitem .name{font-weight:700}.srcfooter{font-size:11px;color:#9aa69e;border-top:1px solid #edf0ea;padding-top:15px;line-height:1.7}.asidecallout{border-radius:13px;background:#e7f3ea;border:1px solid #d4e8d8;padding:20px;color:#315e4d}.asidecallout h3{margin:0 0 8px;font-size:13px}.asidecallout p{font-size:11px;line-height:1.65;margin:0 0 10px}.asidecallout button{border:0;background:transparent;color:#0f785e;font-weight:850;font-size:11px;padding:0;text-decoration:underline}
    .mainpanel{min-width:0}.tablehead{display:flex;justify-content:space-between;align-items:center;gap:16px;margin:0 0 15px}.tablehead h2{font-size:19px;letter-spacing:-.6px;margin:0}.countsub{color:#8d9992;font-size:12px;font-weight:550;margin-left:8px}.actions{display:flex;align-items:center;gap:9px}.sortselect,.outline{background:#fff;border:1px solid #dfe7de;border-radius:9px;padding:10px 12px;color:#52645d;font-size:12px;font-weight:700}.outline:hover{border-color:#a8c8b7;color:#176b55}.tablewrap{border:1px solid #e5ebe5;background:#fff;border-radius:14px;overflow:hidden}.listtable{border-collapse:collapse;width:100%;table-layout:fixed}.listtable th{text-align:left;font-size:10px;color:#97a39d;text-transform:uppercase;letter-spacing:1px;font-weight:850;background:#fcfdfb;padding:17px 20px;border-bottom:1px solid #e9eee7}.listtable td{padding:17px 20px;border-bottom:1px solid #eef1eb;vertical-align:middle}.listtable tbody tr:last-child td{border:0}.listtable tbody tr:hover{background:#fbfdf9}.jobtitle{font-size:13px;font-weight:800;line-height:1.5;color:#20382f;text-decoration:none;display:block}.jobtitle:hover{color:#0e856a;text-decoration:underline}.jobcompany{color:#8b9790;font-size:11px;margin-top:5px;line-height:1.5}.muted{color:#697b72;font-size:12px}.srcbadge{display:inline-block;font-size:10px;font-weight:800;color:#366a54;background:#eaf5ed;border-radius:6px;padding:6px 9px;white-space:nowrap}.srcbadge.kariera{background:#f1edf9;color:#775998}.dead{font-size:11px;color:#718078}.state{border:1px solid #dfe7e0;background:#fff;color:#718078;border-radius:9px;padding:7px 8px;font-size:11px;max-width:100%}.state.applied{color:#1c775e;background:#eaf8ee;border-color:#bad9c6}.state.saved{color:#9a672f;background:#fff8e9;border-color:#eedbad}.openjob{text-decoration:none;font-size:14px;color:#278469;font-weight:800}.rowactions{display:flex;align-items:center;gap:11px}.star{font-size:18px;border:0;background:none;color:#bac7bf;line-height:1;padding:3px}.star.active{color:#d9a52b}.more{padding:15px 21px;font-size:11px;color:#94a19a;background:#fcfdfa;border-top:1px solid #e9eee9}.empty{padding:52px 24px;text-align:center;color:#738279}.empty .big{font-size:30px;margin-bottom:8px}.empty h3{font-size:16px;color:#2d493b;margin:0 0 7px}.empty p{margin:0 auto;max-width:420px;font-size:12px;line-height:1.65}.loader{height:3px;background:linear-gradient(90deg,#d6eee3,#167f62,#d6eee3);background-size:200% 100%;animation:pulse 1s linear infinite}@keyframes pulse{to{background-position:200% 0}}.notice{margin:0 0 13px;border-radius:8px;padding:10px 13px;font-size:12px;color:#655a3d;background:#fff8e6;border:1px solid #f3e8c2}.refreshinfo{font-size:11px;color:#88978c;margin-top:13px}.bottom{border-top:1px solid #e2e8df;margin:52px 0 0;padding:21px 0 28px;display:flex;justify-content:space-between;gap:14px;color:#99a59e;font-size:11px}.bottom a{color:#668579}.sourcecatalog{display:none;margin-top:35px}.sourcecatalog.show{display:block}.sourcecatalog h2{font-size:20px;margin:0 0 6px}.sourcecatalog>p{margin:0 0 18px;color:#728079;font-size:12px;line-height:1.6}.sourcegrid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.sourcecard{padding:17px;background:white;border:1px solid #e3e9e1;border-radius:11px}.sourcecard a{font-weight:790;font-size:13px;color:#205b4c;text-decoration:none}.sourcecard a:hover{text-decoration:underline}.sourcecard p{font-size:11px;color:#86948b;line-height:1.55;margin:9px 0 0}.sourcecard .tag{display:inline-block;color:#ab8244;background:#fbf1dd;padding:4px 7px;border-radius:5px;font-size:9px;font-weight:800;text-transform:uppercase;margin-top:12px;letter-spacing:.4px}
    @media(max-width:1100px){.shell{padding:0 24px}.content{grid-template-columns:205px minmax(0,1fr);gap:17px}.listtable th,.listtable td{padding:14px 11px}.listtable th:nth-child(4),.listtable td:nth-child(4){display:none}.stat{padding:20px}.stat .foot{display:none}}
    @media(max-width:770px){.shell{padding:0 16px}.topbar{height:62px}.topright .smalllink{display:none}.intro{display:block;padding:30px 0 22px}.intro h1{letter-spacing:-1.4px}.intro p{font-size:12px}.refresh{margin-top:17px;width:100%;justify-content:center}.stats{grid-template-columns:repeat(2,1fr);gap:9px}.stat{padding:17px;min-height:98px}.stat .n{font-size:26px}.stat .kicker{font-size:11px}.content{grid-template-columns:1fr;margin-top:20px}.sidebar{display:grid;grid-template-columns:1fr 1fr;gap:9px}.panel{padding:15px}.asidecallout{grid-column:1/-1;padding:15px}.tablehead{align-items:flex-start;flex-direction:column}.actions{width:100%;justify-content:space-between}.tablewrap{border:0;background:transparent;overflow:visible}.listtable,.listtable tbody,.listtable tr,.listtable td{display:block;width:100%}.listtable thead{display:none}.listtable tr{position:relative;display:grid;grid-template-columns:1fr auto;gap:9px 15px;border:1px solid #e5ebe5;background:#fff;border-radius:12px;margin-bottom:10px;padding:17px}.listtable td{border:0!important;padding:0!important}.listtable td:nth-child(1){grid-column:1/3;padding-right:20px!important}.listtable td:nth-child(2),.listtable td:nth-child(3){font-size:11px}.listtable td:nth-child(4){display:none}.listtable td:nth-child(5){grid-column:1/2}.listtable td:nth-child(6){grid-column:2/3;justify-self:end}.listtable tbody tr:hover{background:#fff}.rowactions{gap:10px}.jobtitle{font-size:14px}.more{border:1px solid #e5ebe5;border-radius:10px}.sourcegrid{grid-template-columns:repeat(2,1fr)}.bottom{display:block;line-height:1.8}}
    @media(max-width:390px){.sidebar{grid-template-columns:1fr}.sourcegrid{grid-template-columns:1fr}.brand{font-size:19px}}
    /* Bolj berljivi filtri in pojasnila pri testnem lokalnem paketu. */
    .filtergroup label,.field,.checkrow,.sourceitem,.clear{font-size:14px}
    .field{min-height:43px;appearance:none;background-image:linear-gradient(45deg,transparent 50%,#6f867b 50%),linear-gradient(135deg,#6f867b 50%,transparent 50%);background-position:calc(100% - 18px) 19px,calc(100% - 13px) 19px;background-size:5px 5px,5px 5px;background-repeat:no-repeat;padding-right:33px}
    input.field{appearance:auto;background-image:none;padding-right:11px}
    .filtergroup small{display:block;color:#89978e;font-size:12px;line-height:1.55;margin-top:6px}
    .filterheading{font-weight:850;font-size:12px;color:#1e8064;margin:19px 0 15px;border-top:1px solid #e6eee7;padding-top:17px;letter-spacing:.3px}
    .previewflag{font-size:12px;font-weight:800;background:#fff1d5;color:#936229;border-radius:7px;padding:8px 11px;margin-left:8px}
    .filtergroup select:disabled{background:#f1f3ef;color:#9aa69f}
    .explain{margin:0 0 13px;padding:11px 13px;border:1px solid #dce6da;background:#f1f7ed;color:#557363;font-size:13px;line-height:1.5;border-radius:9px}
    .multi{position:relative;margin:0}.multi-trigger{width:100%;min-height:43px;border:1px solid #dfe8e0;border-radius:9px;background:#fbfcfa;color:#25493b;padding:10px 12px;text-align:left;display:flex;justify-content:space-between;align-items:center;font-size:14px;font-weight:680}.multi-trigger .count{font-size:12px;color:#4d876f;margin-left:6px}.multi-menu{position:absolute;left:0;top:calc(100% + 4px);z-index:20;background:white;border:1px solid #cde0d2;border-radius:11px;box-shadow:0 12px 30px #133e3020;padding:10px;min-width:100%;max-width:320px}.multi-menu[hidden]{display:none}.multi-menu .multi-search{width:100%;padding:9px 10px;border:1px solid #d9e7dd;border-radius:7px;margin-bottom:8px;font-size:14px}.multi-options{max-height:215px;overflow-y:auto}.multi-option{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px;padding:7px 4px;color:#2e4b3f;cursor:pointer}.multi-option input{accent-color:#147b61;margin:0 7px 0 0}.multi-option small{margin:0;color:#98a99e;font-size:11px}.multi-chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}.multi-chip{display:inline-flex;gap:5px;align-items:center;border:1px solid #c6e5d6;background:#e8f6ed;border-radius:6px;padding:4px 7px;color:#197357;font-size:11px}.multi-chip button{background:transparent;border:0;color:#197357;font-weight:800;padding:0;font-size:13px}.multi-actions{display:flex;justify-content:flex-end;padding-top:7px;border-top:1px solid #edf2eb;margin-top:5px}.multi-actions button{font-size:12px;color:#127d64;border:0;background:transparent;font-weight:750}
    .mobilefilters{display:none}
    @media(max-width:770px){
      .sidebar{display:flex;flex-direction:column;gap:10px;width:100%}
      .mobilefilters{display:flex;justify-content:space-between;align-items:center;border:1px solid #cadbd0;background:#eaf5ed;color:#155e49;border-radius:10px;padding:14px 17px;width:100%;font-weight:800;font-size:14px}
      .sidebar>.panel:first-of-type{display:none}
      .sidebar.filters-open>.panel:first-of-type{display:block}
      .sidebar>.sourcespanel{display:block}
      .asidecallout{display:none}
      .mainpanel{width:100%}
      .multi-menu{width:100%;max-width:none}
    }
    /* Temna različica, navdihnjena z nevtralno grafitno paleto. */
    :root{color-scheme:dark;color:#eeeeee;background:#212121;--base:#212121;--panel:#2f2f2f;--field:#383838;--line:#484848;--muted:#b2b2b2;--accent:#c4b5fd}
    body{background:var(--base)}
    button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible{outline-color:#b3a4ff}
    .topbar,.bottom{border-color:var(--line)}
    .brand span:last-child,.eyebrow,.clear,.sourcecard a,.smalllink,.jobtitle:hover,.openjob,.asidecallout button{color:var(--accent)}
    .mark{background:#51467b;color:#fff;box-shadow:0 3px 0 #272237}
    .priv{background:#373442;color:#d4caff;border-color:#534b68}
    .intro p,.countsub,.stat .kicker,.stat .foot,.filtergroup label,.checkrow,.sourceitem,.sourceitem .name,.srcfooter,.muted,.dead,.refreshinfo,.bottom,.sourcecatalog>p,.sourcecard p,.filtergroup small,.filterheading,.sectionlabel,.more,.sourceitem .name{color:var(--muted)}
    .refresh,.outline,.sortselect,.panel,.stat,.tablewrap,.sourcecard,.field,.multi-trigger,.multi-menu,.multi-menu .multi-search,.state{background:var(--panel);color:#ededed;border-color:var(--line);box-shadow:none}
    .refresh:hover,.outline:hover,.multi-trigger:hover,.state:hover{background:#3b3b3b;color:#fff;border-color:#777087}
    .stat.highlight{background:#48405d;border-color:#635577}
    .stat.highlight .kicker,.stat.highlight .foot{color:#d2c9e7}
    .stat .lightdot{background:#c7b5ff;box-shadow:0 0 0 5px #c4b5fd1c}
    .field:focus,.multi-menu .multi-search:focus{border-color:#b6a6ff;box-shadow:0 0 0 3px #7a69b74d}
    input.field::placeholder,.multi-menu .multi-search::placeholder{color:#a9a9a9}
    .field,.multi-trigger,.multi-menu .multi-search{background-color:var(--field)}
    .filterheading{color:#b8a7f2;border-color:var(--line)}
    .filtergroup select:disabled{background:#292929;color:#929292}
    .checkrow input,.multi-option input{accent-color:#a995ee}
    .multi-menu{background:#303030;box-shadow:0 16px 40px #0008}
    .multi-option{color:#e4e4e4}.multi-option small{color:#a9a9a9}
    .multi-actions{border-color:var(--line)}.multi-actions button{color:var(--accent)}
    .multi-chip{background:#454053;color:#e7dcff;border-color:#645a7e}
    .multi-chip button{color:#e7dcff}
    .tablewrap{background:var(--panel)}
    .listtable th{background:#303030;color:#bcbcbc;border-color:var(--line)}
    .listtable td{border-color:#434343}.listtable tbody tr:hover{background:#393939}
    .jobtitle{color:#f5f5f5}.jobcompany{color:#b4b4b4}
    .srcbadge{background:#414052;color:#dcd3fc}.srcbadge.kariera{background:#423b54;color:#dbc6fd}
    .state.applied{background:#393f53;color:#c9d8ff;border-color:#5c6690}
    .state.saved{background:#4a4039;color:#ffe0b6;border-color:#7a6556}
    .star{color:#a7a7a7}.star.active{color:#f9c977}
    .more{background:#292929;border-color:var(--line)}
    .empty,.empty h3{color:#c9c9c9}
    .notice{background:#494030;border-color:#6b5c3d;color:#ffe3a6}
    .sourceitem .pill{background:#434057;color:#d9caff}
    .sourceitem .pill.err{background:#594038;color:#ffd6c3}
    .srcfooter{border-color:var(--line)}
    .jobalternatives{font-size:11px;line-height:1.6;color:var(--muted);margin-top:6px}
    .jobalternatives a{color:var(--accent);font-weight:700;text-decoration:none}
    .jobalternatives a:hover{text-decoration:underline}
    .sourcesummary{color:var(--muted);font-size:14px;line-height:1.4;margin:0;font-weight:700}
    .sourceslist{border-top:1px solid var(--line);margin-top:10px;padding:7px 0 0;max-height:none;overflow:visible}
    .sourceshead,.sourceitem{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:10px}
    .sourceshead{padding:5px 0 9px;color:var(--muted);font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.6px}
    .sourceshead span:last-child{text-align:right}
    .sourceslist .sourceitem{margin:0;padding:3px 0}
    .sourceitem .name{min-width:0;font-size:12px;line-height:1.4;overflow-wrap:anywhere}
    .sourceitem .pill{justify-self:end;min-width:47px;text-align:center;white-space:nowrap;padding:3px 7px;font-size:11px;font-variant-numeric:tabular-nums}
    .sourceinsights{margin-top:13px;border-top:1px solid var(--line);padding-top:11px;color:var(--muted)}
    .sourceinsights>summary{cursor:pointer;font-size:12px;font-weight:750;line-height:1.5;list-style:revert}
    .sourceinsights-body{font-size:11px;line-height:1.55;padding-top:9px;overflow-wrap:anywhere}
    .sourceinsights-body p{margin:0 0 9px}.sourceinsights-body p:last-child{margin-bottom:0}
    .sourceinsights-body ul{margin:4px 0 10px;padding-left:17px}
    .sourcespanel .sectionlabel{margin-bottom:11px}
    .sourcedetails{margin:0;padding:0;min-width:0}
    .sourcedetails>summary{display:inline-flex;align-items:center;gap:8px;cursor:pointer;list-style:none;padding:4px 1px;border:0;background:transparent;color:var(--muted);font-size:14px;font-weight:750}
    .sourcedetails>summary::-webkit-details-marker{display:none}
    .combo-chevron{display:inline-block;flex:0 0 14px;width:14px;height:14px;background:var(--select-chevron) center / 14px 14px no-repeat;transform:none}
    .sourcedetails[open]>summary .combo-chevron,.multi-trigger[aria-expanded="true"] .combo-chevron{transform:rotate(180deg)}
    .sourcedetails>summary:focus-visible{outline:3px solid #b3a4ff;outline-offset:2px}
    .sourcedetails .srcfooter{margin-top:10px}
    .asidecallout,.explain{background:#35313d;border-color:#504858;color:#e5deed}
    .asidecallout h3,.asidecallout p,.explain{color:#ddd5e6}
    .sourcecard{background:var(--panel)}
    .sourcecard .tag{background:#4b4140;color:#ffe0ba}
    .mobilefilters{background:#373343;border-color:#514861;color:#e4d9ff}
    .sourcegrid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
    .sourcecard{padding:13px 15px}
    .sourcecard p{margin:5px 0 0;font-size:12px}
    @media(max-width:770px){.sourcegrid{grid-template-columns:1fr}}
    .bottom a{color:var(--accent)}
    .multi-option[hidden]{display:none!important}
    .multi-option small{margin-left:7px;font-variant-numeric:tabular-nums}
    .multi-empty{padding:12px 5px;font-size:13px;color:#aaa}
    .refreshbox{display:flex;flex-direction:row;align-items:center;gap:15px;flex:none}
    .refreshbox .refresh{justify-content:center;text-decoration:none}
    .refreshmeta{display:flex;flex-direction:column;gap:3px;align-items:flex-end;min-width:0}
    .refreshbox .refreshinfo{font-size:12px;text-align:right;line-height:1.4;margin:0;max-width:330px}
    .topbar{height:auto;min-height:76px;padding:12px 0;gap:16px}
    .intro{padding:36px 0 28px}
    .intro h1{margin-bottom:0}
    .more button{margin-left:10px;padding:6px 10px;border:1px solid #665b81;border-radius:7px;background:#454053;color:#e7dcff;font-weight:750}
    .filterhead{gap:8px;margin-bottom:18px}.filterhead .sectionlabel{margin:0;letter-spacing:.65px}.filterhead .clear{flex:none;white-space:nowrap;padding:5px 7px;border:1px solid #5b536d;border-radius:7px;background:#3a3644;color:var(--accent);font-size:12px}.filterhead .clear:hover{background:#4b435b;border-color:#8f7ab8}
    .pager{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:12px;margin-top:14px;color:var(--muted);font-size:13px}
    .pager .pagebuttons{grid-column:2;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:5px}
    .pager button{min-width:35px;min-height:35px;padding:7px 10px;border:1px solid var(--line);border-radius:8px;background:var(--panel);color:#eee;font-weight:700}
    .pager button[aria-current="page"]{background:#51467b;border-color:#9884d1;color:#fff}
    .pager button:disabled{opacity:.35;cursor:default}
    .pager .pagesize{grid-column:3;justify-self:end;display:flex;align-items:center;gap:8px;white-space:nowrap}
    .pager select{color:#eee;background:var(--panel);border:1px solid var(--line);padding:8px;border-radius:8px}
    .pager .gapdots{padding:0 4px;color:var(--muted)}
    .backtotop{position:fixed;right:24px;bottom:24px;z-index:50;width:46px;height:46px;border:1px solid #8173ad;border-radius:50%;background:#4a405f;color:#f6f0ff;font-size:23px;font-weight:750;box-shadow:0 7px 25px #0009;display:grid;place-items:center}.backtotop:hover{background:#62547e}.backtotop[hidden]{display:none}
    @media(max-width:770px){.pager{display:flex;flex-direction:column;align-items:center;gap:14px}.pager .pagesize{justify-self:auto}.pager .pagebuttons{justify-content:center}.backtotop{right:16px;bottom:calc(16px + env(safe-area-inset-bottom))}}
    .actions{flex-wrap:wrap}.actions .outline{white-space:nowrap}
    .activefilters{display:flex;flex-wrap:wrap;gap:7px;margin:0 0 14px;min-width:0}
    .activefilters[hidden]{display:none}
    .activefilters .multi-chip{font-size:12px;padding:6px 9px;max-width:100%;overflow-wrap:anywhere}
    .activefilters .multi-chip button{margin-left:2px;font-size:16px;line-height:1;min-width:20px;min-height:20px;cursor:pointer}
    :root{--select-chevron:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 14 14' fill='none'%3E%3Cpath d='m3.5 5 3.5 3.5L10.5 5' stroke='%23b2b2b2' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")}
    select.field,select.state,select.sortselect,.pager select{appearance:none;background-image:var(--select-chevron);background-repeat:no-repeat;background-position:right 11px center;background-size:14px 14px;padding-right:35px}
    select.state{min-width:114px;background-position:right 8px center;padding-right:28px}
    select.state:hover,select.state.applied,select.state.saved,select.field:disabled{background-image:var(--select-chevron)}
    @media(max-width:770px){.actions{justify-content:flex-start;gap:8px}.actions .sortselect{flex:1 1 100%;min-width:0}.actions .outline{flex:1 1 auto;white-space:normal}.topbar{flex-wrap:wrap}.refreshbox{width:100%;justify-content:space-between;align-items:center}.refreshbox .refresh{width:auto;margin:0;flex:none}.refreshmeta{align-items:flex-end}.refreshbox .refreshinfo{text-align:right;max-width:none;font-size:11px}}
    @media(max-width:430px){.refreshbox{flex-direction:column;gap:9px;align-items:stretch}.refreshbox .refresh{align-self:flex-end;width:auto;margin:0}.refreshmeta{align-items:flex-start}.refreshbox .refreshinfo{text-align:left}}
    /* Podrobnosti so dostopne neposredno iz seznama, brez obiska zunanjega portala. */
    button.jobtitle{padding:0;border:0;background:transparent;text-align:left;cursor:pointer;width:100%;font:inherit;font-size:13px;font-weight:800;line-height:1.5;color:#f5f5f5}
    button.jobtitle:hover{text-decoration:underline;color:var(--accent)}
    .jobdialog{width:min(940px,calc(100vw - 32px));max-width:none;max-height:calc(100dvh - 50px);padding:0;border:1px solid #625b72;border-radius:17px;background:#292929;color:#f4f4f4;box-shadow:0 28px 90px #000b;overflow:auto}
    .jobdialog::backdrop{background:#080808c9;backdrop-filter:blur(3px)}
    .detailclose{position:sticky;top:12px;float:right;z-index:2;margin:12px 13px -50px 0;width:37px;height:37px;background:#414141;color:#fff;border:1px solid #696969;border-radius:10px;font-size:23px;line-height:1}
    .detailclose:hover{background:#555}.detailheader{padding:32px 37px 26px;background:#303030;border-bottom:1px solid var(--line)}
    .detaileyebrow{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding-right:40px;color:#c0b8cf;font-size:12px}
    .detailheader h2{font-size:clamp(22px,3vw,30px);letter-spacing:-.6px;line-height:1.3;margin:16px 35px 8px 0}
    .detailcompany{color:#c4c4c4;font-size:15px;margin:0 0 18px}
    .detailactions{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
    .detailprimary{display:inline-block;padding:11px 16px;border-radius:9px;background:#655589;color:#fff;text-decoration:none;font-size:13px;font-weight:800}
    .detailprimary:hover{background:#8170a7}.detailhint{font-size:12px;line-height:1.65;color:#b8b8b8}
    .detailbody{padding:27px 37px 36px;display:grid;grid-template-columns:minmax(0,1.7fr) minmax(225px,1fr);gap:22px;align-items:start}
    .detailmain,.detailside{min-width:0;display:flex;flex-direction:column;gap:16px}
    .detailbox{min-width:0;background:#333;border:1px solid #484848;border-radius:12px;padding:20px 22px}
    .detailbox h3{font-size:15px;margin:0 0 14px;color:#eee}.detailbox h4{font-size:13px;margin:18px 0 6px;color:#d6c6ff}
    .detailtext{font-size:14px;line-height:1.7;color:#dfdfdf;overflow-wrap:anywhere;margin:0}
    .detailtext p{margin:0 0 12px}.detailtext p:last-child{margin-bottom:0}
    .detailtext strong{color:#f4efff;font-weight:750}
    .detailtext ul{margin:3px 0 16px;padding-left:21px}.detailtext li{padding-left:3px;margin:4px 0}
    .detailtext ul:last-child{margin-bottom:0}
    .detailfields{display:grid;grid-template-columns:1fr;gap:15px;margin:0}.detailfields div{min-width:0}
    .detailfields dt{font-size:11px;text-transform:uppercase;letter-spacing:.5px;font-weight:750;color:#aeaeae;margin-bottom:5px}
    .detailfields dd{margin:0;font-size:13px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere;color:#f0f0f0}
    .detailmissing{color:#bcbcbc;line-height:1.6;font-size:13px;margin:0}
    .detailother{display:flex;flex-wrap:wrap;align-items:center;gap:7px;margin-top:16px}
    .detailother button{border:1px solid #625777;background:#42394f;color:#f4ebff;border-radius:7px;padding:7px 10px;font-size:12px;font-weight:700}
    .detailother button[aria-pressed="true"]{border-color:#c4b5fd;background:#655589}
    .detailfoot{font-size:11px;color:#b1b1b1;line-height:1.6;margin:0;padding:0 37px 28px}
    @media(max-width:770px){button.jobtitle{font-size:14px}.jobdialog{width:100vw;max-height:100dvh;height:100dvh;border-radius:0;border:0}.detailheader{padding:24px 20px 22px}.detailheader h2{margin-right:28px}.detailbody{padding:19px 15px;grid-template-columns:1fr;gap:16px}.detailbox{padding:17px}.detailfoot{padding:0 17px 30px}.detailclose{top:9px;margin:9px 10px -45px 0}}
    @media(max-width:770px){
      .listtable tr,.listtable tbody tr:hover{background:var(--panel);border-color:var(--line)}
      .more{border-color:var(--line)}
      .refreshbox{width:100%;align-items:stretch}
      .refreshbox .refreshinfo{max-width:none}
    }
    .sourceitem a.name{text-decoration:none;color:inherit;font-weight:700}
    .sourceitem a.name:hover{text-decoration:underline}
    @media(max-width:430px){.refreshbox .refreshinfo{text-align:left}}

    /* Preglednejši filtri in tehnični izpisi; brez sprememb zajema podatkov. */
    @media(min-width:1101px){.content{grid-template-columns:292px minmax(0,1fr);gap:24px}}
    @media(min-width:771px) and (max-width:1100px){.content{grid-template-columns:244px minmax(0,1fr);gap:18px}}
    .sidebar>.panel:first-of-type{padding:21px 19px}
    .filtergroup{margin-bottom:17px}
    .filtergroup label{font-size:13px;line-height:1.45}
    .filterheading{font-size:12px;line-height:1.4;margin-top:22px}
    .filtergroup small{line-height:1.5}
    .multi-trigger{min-width:0;gap:12px}
    .multi-trigger span{min-width:0;overflow-wrap:anywhere}
    .tablehead{gap:16px}
    .actions{min-width:0;flex-wrap:wrap;justify-content:flex-end}
    .actions .outline{line-height:1.35;white-space:normal;text-align:center;min-height:42px}
    .actions .sortselect{min-height:42px}
    @media(min-width:771px) and (max-width:1280px){
      .tablehead{flex-direction:column;align-items:stretch}
      .actions{width:100%;display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr) minmax(0,1fr);justify-content:stretch}
      .actions>*{min-width:0;width:100%}
    }
    .capture-details{margin:18px 0 0;padding:0;border:1px solid var(--line);border-radius:13px;background:var(--panel);color:var(--muted)}
    .capture-details>summary{display:list-item;list-style-position:inside;padding:17px 19px;cursor:pointer;font-size:14px;font-weight:750;color:#e3daf8}
    .capture-details>summary:focus-visible{outline:3px solid #b3a4ff;outline-offset:-3px;border-radius:12px}
    .capture-details[open]>summary{border-bottom:1px solid var(--line)}
    .capture-details .sourceinsights-body{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding:17px;font-size:13px;line-height:1.6}
    .insightcard{min-width:0;padding:15px 16px;border:1px solid var(--line);border-radius:10px;background:var(--field);color:#dadada}
    .insightcard p{margin:0 0 10px;overflow-wrap:anywhere}
    .insightcard p:last-child{margin-bottom:0}
    .insightcard strong{color:#f0e9ff}
    .insightcard ul{margin:7px 0 0;padding-left:21px}
    .insightcard li{margin:4px 0;overflow-wrap:anywhere}
    .insightcard li:last-child{margin-bottom:0}
    .insightcard h3{margin:0 0 10px;font-size:14px;font-weight:750;color:#f0e9ff}
    .insightcard .insightmuted{color:var(--muted);font-size:12px}
    .insight-wide{grid-column:1/-1}
    .insightgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:12px 0}
    .insightmetric{min-width:0;padding:9px 10px;border:1px solid var(--line);border-radius:8px}
    .insightmetric span{display:block;color:var(--muted);font-size:11px}
    .insightmetric strong{display:block;font-size:16px;line-height:1.55;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
    .insightcard details{margin-top:8px}
    .insightcard details>summary{cursor:pointer;color:#d9d1ef;font-weight:650;font-size:12px}
    .capture-actions{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 17px 0;color:var(--muted);font-size:12px}
    .capture-actions button{border:1px solid var(--line);border-radius:8px;background:var(--field);color:#e2d9f3;padding:8px 12px;cursor:pointer;white-space:nowrap;font:inherit}
    .capture-actions button:disabled{opacity:.55;cursor:default}
    .capture-actions button:focus-visible{outline:2px solid #b3a4ff;outline-offset:2px}
    @media(max-width:1000px){.insightgrid{grid-template-columns:repeat(2,minmax(0,1fr))}}

    @media(max-width:770px){
      .sidebar>.panel:first-of-type{padding:18px}
      .filtergroup{margin-bottom:18px}
      .actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%;gap:9px}
      .actions>*{min-width:0;width:100%}
      .actions .sortselect{grid-column:1/-1;flex:none}
      .capture-details .sourceinsights-body{grid-template-columns:1fr;padding:12px}
      .capture-details>summary{padding:15px;font-size:13px}
      .capture-actions{align-items:flex-start;flex-direction:column;padding:12px 12px 0}
      .capture-actions button{width:100%;text-align:center}
      .insightgrid{grid-template-columns:repeat(2,minmax(0,1fr))}

      .insightcard{padding:14px}
    }
  </style>
</head>
<body>
  <div class="shell">
    <header class="topbar"><a class="brand" href="./"><span class="mark">⌁</span><span>Delo<span>Radar</span></span></a><div class="refreshbox"><div class="refreshmeta"><p class="refreshinfo" id="updated">Zadnji celotni zajem: —</p><p class="refreshinfo" id="nextUpdate">Naslednji celotni zajem: —</p></div><button id="refresh" class="refresh" type="button">↻ &nbsp; Osveži oglase</button></div></header>
    <section class="intro"><div><div class="eyebrow">Tvoj pregled slovenskega trga dela</div><h1>Vsa zanimiva dela.<br>Na enem mestu.</h1></div></section>
    <section class="stats" aria-label="Statistika"><div class="stat highlight"><span class="kicker">Zajeti oglasi</span><span class="n" id="total">—</span><span class="lightdot"></span><span class="foot">v povezanih virih</span></div><div class="stat"><span class="kicker">Povezani viri</span><span class="n" id="sourcesNum">—</span><span class="foot">od 2 začetnih</span></div><div class="stat"><span class="kicker">Shranjeni</span><span class="n" id="savedNum">0</span><span class="foot">v tem brskalniku</span></div><div class="stat"><span class="kicker">Kontaktirani</span><span class="n" id="appliedNum">0</span><span class="foot">označeno ročno</span></div></section>
    <div class="content"><aside class="sidebar"><div class="panel"><div class="filterhead"><div class="sectionlabel">Filtriraj oglase</div><button class="clear" id="clear" type="button">Počisti</button></div><div class="filtergroup"><label for="search">Naziv, podjetje ali kraj</label><input class="field" type="search" id="search" placeholder="npr. električar, Maribor" autocomplete="off"></div><div class="filtergroup"><label for="sourceFilter">Zaposlitveni portal</label><select class="field" id="sourceFilter"><option value="">Vsi povezani</option><option>Optius</option><option>Kariera.si</option></select></div><div class="filtergroup"><label for="place">Lokacija</label><input class="field" id="place" placeholder="Cela Slovenija"></div><div class="filtergroup"><label>Moje oznake</label><label class="checkrow"><input type="checkbox" id="onlySaved"> Samo shranjeni</label><label class="checkrow"><input type="checkbox" id="hideApplied"> Skrij kontaktirane</label></div></div>
      <div class="panel sourcespanel"><div class="sectionlabel">Stanje povezav</div><details class="sourcedetails" id="sourceDetails"><summary id="sourcesToggle"><span id="sourceSummary" class="sourcesummary" role="status">Preverjam povezave …</span><span class="combo-chevron" aria-hidden="true"></span></summary><div class="sourceslist" id="sourceStatus"><div class="sourceitem"><span class="name">Preverjam vire …</span></div></div><div class="srcfooter">Samodejni celotni zajem vsakih 12 ur.</div></details></div></aside>
    <button class="backtotop" id="backToTop" type="button" aria-label="Na vrh strani" title="Na vrh strani" hidden>↑</button>
    <main class="mainpanel"><div class="tablehead"><h2>Aktualna delovna mesta <span class="countsub" id="found">Pridobivam oglase …</span></h2><div class="actions"><select id="sort" class="sortselect" aria-label="Razvrščanje"><option value="new">Najnovejši najprej</option><option value="title">Po nazivu A–Ž</option><option value="source">Po viru</option></select><button class="outline" id="exportFiltered" type="button" title="Prenesi vse zadetke trenutnih filtrov in izbranega združevanja dvojnikov">↓ Izvozi filtrirane (JSON)</button><button class="outline" id="exportAll" type="button" title="Prenesi vse izvorne oglase iz trenutnega posnetka, ne glede na filtre">↓ Izvozi vse (JSON)</button></div></div><div id="activeFilters" class="activefilters" aria-label="Aktivni filtri" hidden></div><div id="notice" role="status" aria-live="polite"></div><div class="tablewrap"><div id="progress" class="loader"></div><table class="listtable"><thead><tr><th style="width:35%">Delovno mesto</th><th style="width:15%">Lokacija</th><th style="width:14%">Portal</th><th style="width:12%">Objava</th><th style="width:12%">Status</th><th style="width:12%">Oglas</th></tr></thead><tbody id="jobRows"><tr><td colspan="6" class="empty">Nalaganje oglasov …</td></tr></tbody></table><div class="more" id="summary">Klikni naziv za podrobnosti ali ↗ za izvorno objavo.</div></div><details class="sourceinsights capture-details" id="sourceInsights"><summary>Podrobnosti zajema, stanje virov in dvojniki</summary><div class="capture-actions"><span id="snapshotHint">Prikaz temelji na zadnjem objavljenem posnetku, ne na času objave kode.</span><button id="reloadSnapshot" type="button">Preberi najnovejši posnetek</button></div><div id="sourceInsightsBody" class="sourceinsights-body"></div></details></main></div>
    <dialog id="jobDialog" class="jobdialog" aria-labelledby="detailTitle"><button id="closeJobDialog" class="detailclose" type="button" aria-label="Zapri podrobnosti">×</button><div id="jobDetailBody"></div></dialog>
  </div>
  <script>
    (function(){
      'use strict';
      var jobs=[], sources=[], planned=[], checkedAt='', captureMode='', lastFullCheckedAt='', captureSummary=null, lastFullCaptureSummary=null, lastUpdatedSources=[], state={};
      var key='deloradar-status-v1';
      try {state=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch(e){state={}}
      var $=function(id){return document.getElementById(id)};
      var safe=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
      // Lokalni preizkus lahko uporabi vgrajen posnetek; GitHub Pages bere jobs.json.
      var offline=!!window.__DELORADAR_OFFLINE_DATA__;
      var regionPlaces={
        'Pomurska':['murska sobota','lendava','gornja radgona','ljutomer','beltinci','moravske toplice'],
        'Podravska':['maribor','ptuj','slovenska bistrica','lenart','ormož','ruše','hoče','pesnica','kidričevo'],
        'Koroška':['slovenj gradec','dravograd','ravne na koroškem','prevalje','mežica','radlje ob dravi'],
        'Savinjska':['celje','velenje','žalec','slovenske konjice','šentjur','nazarje','laško','rogaška slatina','šoštanj','zreče'],
        'Zasavska':['trbovlje','zagorje ob savi','hrastnik','litija'],
        'Posavska':['krško','brežice','sevnica','radeče'],
        'Jugovzhodna Slovenija':['novo mesto','trebnje','kočevje','ribnica','črnomelj','metlika','šentjernej','mirna peč'],
        'Osrednjeslovenska':['ljubljana','domžale','kamnik','vrhnika','grosuplje','medvode','logatec','ig','vodice'],
        'Gorenjska':['kranj','škofja loka','jesenice','bled','radovljica','tržič','železniki','bohinj'],
        'Goriška':['nova gorica','ajdovščina','tolmin','idrija','šempeter pri gorici','kobarid'],
        'Obalno-kraška':['koper','izola','piran','sežana','ankaran','portorož','divača'],
        'Primorsko-notranjska':['postojna','ilirska bistrica','cerknica','pivka']
      };
      var sectors=[
        ['Elektrotehnika in energetika',/elektr|elektro|energet|mehatron|avtomatiz|serviser|vzdrževalec elektro|inštalater elektr/i],
        ['IT in telekomunikacije',/programer|razvijal|developer|informat|sistemsk|omrež|podatkov|it podpor|računalniš|software|telekomunik/i],
        ['Proizvodnja in industrija',/proizvod|operater|strojnik|kovinar|varilec|tehnolog|kontrolor kakovosti|cnc|montaž|industrij/i],
        ['Gradbeništvo in obrt',/gradben|zidar|tesar|klepar|mizar|pleskar|vodovodar|gradbišč|hišnik/i],
        ['Logistika in prevoz',/voznik|transport|skladišč|logistik|dostavlj|viličar|kurir|špediter/i],
        ['Trgovina in prodaja',/prodajal|prodajn|trgovin|komercial|blagajni|nabavn|tržnik|pospeševalec prodaje/i],
        ['Gostinstvo in turizem',/kuhar|natakar|gostin|hotelsk|receptor|slaščičar|turistič|strežb|delilec hrane/i],
        ['Zdravstvo in oskrba',/medicinsk|zdravstven|negoval|farmacevt|oskrboval|socialni delavec|fizioterapevt/i],
        ['Pisarna, finance in pravo',/računovod|knjigovod|administr|referent|tajnic|finanč|pravnik|pravna služba|poslovn|kadrovs/i],
        ['Izobraževanje in raziskave',/učitelj|vzgojitelj|profesor|pedagog|raziskoval|predavatelj|inštruktor/i]
      ];
      function regionOf(j){
        var s=(j.location||'').toLocaleLowerCase('sl');
        if(!s)s=(j.title||'').toLocaleLowerCase('sl');
        var names=Object.keys(regionPlaces);
        for(var n=0;n<names.length;n++){
          var region=names[n];
          if(s.includes(region.toLocaleLowerCase('sl'))||regionPlaces[region].some(function(t){return s.includes(t)}))return region;
        }
        return 'Neznana regija';
      }
      function sectorOf(j){
        var t=j.title||'';
        for(var n=0;n<sectors.length;n++)if(sectors[n][1].test(t))return sectors[n][0];
        return 'Drugo / nerazvrščeno';
      }
      function dateValue(s){
        if(!s)return NaN;
        var m=String(s).match(/(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/);
        var d=m?new Date(+m[3],+m[2]-1,+m[1]):new Date(s);
        return d.getTime();
      }
      function makeOptions(id,values,empty){
        var el=$(id),selected=el.value;
        el.innerHTML='<option value="">'+safe(empty)+'</option>'+values.map(function(v){return '<option value="'+safe(v)+'">'+safe(v)+'</option>'}).join('');
        if(values.includes(selected))el.value=selected;
      }
      var filterKey='deloradar-filters-v1',savedFilters={};
      try{savedFilters=JSON.parse(localStorage.getItem(filterKey)||'{}')||{}}catch(e){savedFilters={}}
      var pageSize=[10,25,50,100].includes(Number(savedFilters.values&&savedFilters.values.pageSize))?Number(savedFilters.values.pageSize):50,currentPage=1;
      var multiSelected=savedFilters.multi||{},multiLists={};
      function selectedValues(id){return Array.isArray(multiSelected[id])?multiSelected[id]:[]}
      function persistFilters(){
        var values={};['search','published','deadline','myStatus','sort'].forEach(function(id){values[id]=$(id).value});
        values.pageSize=pageSize;
        values.onlySaved=$('onlySaved').checked;values.hideApplied=$('hideApplied').checked;
        values.groupDuplicates=$('groupDuplicates').checked;
        try{localStorage.setItem(filterKey,JSON.stringify({multi:multiSelected,values:values}))}catch(e){}
      }
      var multiIds=['sourceFilter','region','city','sector','company'];
      function normalizeTerm(value){
        return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('sl').trim();
      }
      function facetValue(j,id){
        if(id==='sourceFilter')return j.source||'';
        if(id==='region')return regionOf(j);
        if(id==='city')return j.location||'';
        if(id==='sector')return sectorOf(j);
        if(id==='company')return j.company||'';
        return '';
      }
      function facetValues(j,id){
        if(id==='city'&&Array.isArray(j.locations)&&j.locations.length)return j.locations;
        if(id==='region'){
          if(Array.isArray(j.regions)&&j.regions.length)return j.regions;
          if(Array.isArray(j.locations)&&j.locations.length){
            var regions=Array.from(new Set(j.locations.map(function(location){return regionOf({location:location})})));
            return regions.some(function(region){return region!=='Neznana regija'})
              ? regions.filter(function(region){return region!=='Neznana regija'}):regions;
          }
        }
        return [facetValue(j,id)];
      }
      function facetCounts(id){
        var counts=new Map(),seen=new Set();
        jobs.forEach(function(j){
          if(!matchesJob(j,id))return;
          facetValues(j,id).forEach(function(value){
            var group=groupEnabled()&&groupById.has(j.id)?j.duplicateGroup:j.id;
            var identity=group+'|'+id+'|'+value;
            if(value&&!seen.has(identity)){seen.add(identity);counts.set(value,(counts.get(value)||0)+1)}
          });
        });
        return counts;
      }
      function clearMultiSearch(host){
        var input=host.querySelector('.multi-search');
        if(!input||!input.value)return;
        input.value='';
        host.querySelectorAll('.multi-option').forEach(function(row){row.hidden=false});
      }
      function closeMulti(host){
        host.querySelector('.multi-menu').hidden=true;
        host.querySelector('.multi-trigger').setAttribute('aria-expanded','false');
        clearMultiSearch(host);
      }
      function configureMulti(id,options,emptyText){
        var original=$(id),host=document.getElementById('multi-'+id);
        multiLists[id]={options:Array.from(new Set(options.concat(selectedValues(id)))),empty:emptyText};
        if(!host){
          host=document.createElement('div');host.className='multi';host.id='multi-'+id;
          host.innerHTML='<button type="button" class="multi-trigger" aria-expanded="false"><span></span><span class="combo-chevron" aria-hidden="true"></span></button><div class="multi-menu" hidden><input class="multi-search" type="search" placeholder="Išči možnost…" aria-label="Išči možnost"><div class="multi-options"></div><div class="multi-actions"><button type="button" data-clear="1">Počisti izbor</button></div></div><div class="multi-chips"></div>';
          original.style.display='none';original.setAttribute('aria-hidden','true');original.after(host);
          host.querySelector('.multi-trigger').addEventListener('click',function(){
            document.querySelectorAll('.multi').forEach(function(other){if(other!==host)closeMulti(other)});
            var menu=host.querySelector('.multi-menu');
            if(menu.hidden){menu.hidden=false;host.querySelector('.multi-trigger').setAttribute('aria-expanded','true');host.querySelector('.multi-search').focus()}
            else closeMulti(host);
          });
          host.querySelector('.multi-search').addEventListener('input',function(){
            var q=normalizeTerm(this.value);
            host.querySelectorAll('.multi-option').forEach(function(row){row.hidden=!normalizeTerm(row.dataset.label).includes(q)});
          });
          host.addEventListener('change',function(e){
            if(!e.target.matches('input[type=checkbox][data-value]'))return;
            var val=e.target.dataset.value,arr=selectedValues(id);
            multiSelected[id]=e.target.checked?Array.from(new Set(arr.concat([val]))):arr.filter(function(x){return x!==val});
            clearMultiSearch(host);persistFilters();render();host.querySelector('.multi-search').focus();
          });
          host.addEventListener('click',function(e){
            var remove=e.target.closest('[data-remove]'),clear=e.target.closest('[data-clear]');
            if(remove){multiSelected[id]=selectedValues(id).filter(function(x){return x!==remove.dataset.remove});persistFilters();render()}
            if(clear){multiSelected[id]=[];closeMulti(host);persistFilters();render()}
          });
          host.addEventListener('keydown',function(e){if(e.key==='Escape'){closeMulti(host);host.querySelector('.multi-trigger').focus()}});
        }
        drawMulti(id);
      }
      function drawMulti(id){
        var host=$('multi-'+id);if(!host)return;
        var counts=facetCounts(id),options=Array.from(counts.keys()).sort(function(a,b){return a.localeCompare(b,'sl')});
        var selected=selectedValues(id);
        host.querySelector('.multi-trigger span:first-child').textContent=selected.length?selected.length+' izbranih':multiLists[id].empty;
        host.querySelector('.multi-options').innerHTML=options.length?options.map(function(v){
          return '<label class="multi-option" data-label="'+safe(v)+'"><span><input type="checkbox" data-value="'+safe(v)+'" '+(selected.includes(v)?'checked':'')+'>'+safe(v)+' <small>('+counts.get(v)+')</small></span></label>';
        }).join(''):'<div class="multi-empty">Za trenutne filtre ni možnosti.</div>';
        host.querySelector('.multi-chips').innerHTML=selected.map(function(v){
          return '<span class="multi-chip">'+safe(v)+'<button type="button" data-remove="'+safe(v)+'" aria-label="Odstrani '+safe(v)+'">×</button></span>';
        }).join('');
        var q=normalizeTerm(host.querySelector('.multi-search').value);
        host.querySelectorAll('.multi-option').forEach(function(row){row.hidden=!normalizeTerm(row.dataset.label).includes(q)});
      }
      function drawAllMultis(){multiIds.forEach(drawMulti)}
      function drawActiveFilters(){
        var chips=[];
        function addChip(id,label,value){
          chips.push('<span class="multi-chip">'+safe(label)+'<button type="button" data-remove-filter="'+id+'" data-remove-value="'+safe(value||'')+'" aria-label="Odstrani filter: '+safe(label)+'">×</button></span>');
        }
        var names={sourceFilter:'Portal',region:'Regija',city:'Kraj',sector:'Področje',company:'Delodajalec'};
        multiIds.forEach(function(id){selectedValues(id).forEach(function(value){addChip(id,names[id]+': '+value,value)})});
        var search=$('search').value.trim();if(search)addChip('search','Iskanje: '+search,'');
        [['published','Objava'],['deadline','Rok'],['myStatus','Status']].forEach(function(item){
          var select=$(item[0]);if(select.value)addChip(item[0],item[1]+': '+select.selectedOptions[0].textContent,'');
        });
        if($('onlySaved').checked)addChip('onlySaved','Samo shranjeni','');
        if($('hideApplied').checked)addChip('hideApplied','Skrij kontaktirane','');
        var target=$('activeFilters');target.innerHTML=chips.join('');target.hidden=!chips.length;
      }
      // Filtre zgradimo ločeno, da je obstoječi spletni prikaz še vedno uporaben.
      $('sourceFilter').closest('.filtergroup').insertAdjacentHTML('afterend',[
        '<div class="filterheading">PODROČJE IN LOKACIJA</div>',
        '<div class="filtergroup"><label for="region">Regija Slovenije</label><select class="field" id="region"><option value="">Vse regije</option></select><small>Pri nekaterih oglasih je znana regija, ne pa natančen kraj.</small></div>',
        '<div class="filtergroup"><label for="city">Kraj dela</label><select class="field" id="city"><option value="">Vsi kraji</option></select></div>',
        '<div class="filtergroup"><label for="sector">Poklicno področje</label><select class="field" id="sector"><option value="">Vsa področja</option></select><small>Približna razvrstitev na podlagi naziva oglasa.</small></div>',
        '<div class="filterheading">PODJETJE IN ČAS</div>',
        '<div class="filtergroup"><label for="company">Delodajalec</label><select class="field" id="company"><option value="">Vsi delodajalci</option></select></div>',
        '<div class="filtergroup"><label for="published">Datum objave</label><select class="field" id="published"><option value="">Kadar koli</option><option value="3">Zadnje 3 dni</option><option value="7">Zadnjih 7 dni</option><option value="30">Zadnjih 30 dni</option><option value="unknown">Datum ni naveden</option></select></div>',
        '<div class="filtergroup"><label for="deadline">Rok prijave</label><select class="field" id="deadline"><option value="">Kateri koli</option><option value="7">V naslednjih 7 dneh</option><option value="14">V naslednjih 14 dneh</option><option value="unknown">Rok ni naveden</option></select></div>',
        '<div class="filtergroup"><label for="myStatus">Moj status</label><select class="field" id="myStatus"><option value="">Vsi statusi</option><option value="none">Neoznačeni</option><option value="interested">Zanimivo</option><option value="contacted">Kontaktirano</option></select></div>'
      ].join(''));
      $('place').closest('.filtergroup').remove();
      $('onlySaved').closest('.filtergroup').insertAdjacentHTML('afterend','<div class="filtergroup"><label>Prikaz</label><label class="checkrow"><input type="checkbox" id="groupDuplicates" checked> Združi verjetne dvojnike</label><small>Izvorni oglasi in njihove povezave ostanejo na voljo.</small></div>');
      configureMulti('sourceFilter',['Optius','Kariera.si'],'Vsi portali');
      configureMulti('region',Object.keys(regionPlaces).concat(['Neznana regija']),'Vse regije');
      configureMulti('sector',sectors.map(function(x){return x[0]}).concat(['Drugo / nerazvrščeno']),'Vsa področja');
      configureMulti('city',[],'Vsi kraji');
      configureMulti('company',[],'Vsi delodajalci');
      var restored=savedFilters.values||{};
      ['search','published','deadline','myStatus','sort'].forEach(function(id){if(restored[id]!==undefined)$(id).value=restored[id]});
      if(restored.onlySaved!==undefined)$('onlySaved').checked=!!restored.onlySaved;
      if(restored.hideApplied!==undefined)$('hideApplied').checked=!!restored.hideApplied;
      if(restored.groupDuplicates!==undefined)$('groupDuplicates').checked=!!restored.groupDuplicates;
      document.addEventListener('click',function(e){
        if(!e.target.closest('.multi'))document.querySelectorAll('.multi').forEach(closeMulti);
      });
      if(offline){
        document.querySelector('.eyebrow').textContent='Lokalni test · verzija pred objavo';
        document.querySelector('.intro h1').textContent='Preglej. Filtriraj. Izberi.';
        document.querySelector('.srcfooter').textContent='To je lokalni preizkus z vgrajenim posnetkom oglasov. Pridobivanje novih oglasov še ni omogočeno.';
        $('refresh').textContent='↻ Preberi testni posnetek';
        $('refresh').title='Lokalni ZIP se brez novega paketa ne osvežuje';
      }else{
        document.querySelector('.srcfooter').textContent='Samodejni celotni zajem vsakih 12 ur.';
        var manualLink=document.createElement('a');manualLink.className='refresh';
        manualLink.href='https://github.com/machinefhead/deloradar-si/actions/workflows/pages.yml';
        manualLink.target='_blank';manualLink.rel='noopener noreferrer';manualLink.textContent='↻ Osveži';
        manualLink.title='Odpri GitHub Actions in izberi Run workflow za nov zajem oglasov.';
        $('refresh').replaceWith(manualLink);
      }
      function localDateTime(date){return new Intl.DateTimeFormat('sl-SI',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Ljubljana'}).format(date)}
      function nextPlannedCapture(now,fullCheckedAt){
        // Osnovna in rezervna termina GitHub Actions (UTC).
        // Deveturna zaščita pred dvojnikom lahko izpusti osnovni termin,
        // takrat je naslednji možen termin rezervni, ne izpuščeni.
        var last=Date.parse(fullCheckedAt||'');
        if(!Number.isFinite(last)||last>now.getTime())last=NaN;
        var day=new Date(now.getTime());day.setUTCHours(0,0,0,0);
        for(var d=0;d<5;d++){
          var midnight=new Date(day.getTime());midnight.setUTCDate(midnight.getUTCDate()+d);
          var minutes=Number.isFinite(last)?[5*60+23,5*60+47,17*60+23,17*60+47]:[5*60+23,17*60+23];
          for(var candidateMin of minutes){
            var candidate=new Date(midnight.getTime()+candidateMin*60000);
            if(candidate.getTime()>now.getTime()&&
              (!Number.isFinite(last)||candidate.getTime()-last>=9*3600000))return candidate;
          }
        }
        // Varovalka: tudi pri nepričakovani prihodnji uri ne trdimo,
        // da je neuspešen oz. neznan termin potrjen zajem.
        return new Date(now.getTime()+12*3600000);
      }
      function updateNextCapture(){
        var fullAt=captureMode==='incremental'?lastFullCheckedAt:checkedAt;
        $('nextUpdate').textContent=offline?'Naslednji zajem: samo z novim lokalnim paketom':
          'Naslednji celotni zajem (predviden): '+localDateTime(nextPlannedCapture(new Date(),fullAt));
      }
      updateNextCapture();
      if(!offline)setInterval(updateNextCapture,60000);
      function getState(id){return state[id]||{}}
      var duplicateGroups=new Map(),groupById=new Map();
      function groupEnabled(){return $('groupDuplicates').checked}
      function indexDuplicateGroups(){
        duplicateGroups=new Map();groupById=new Map();
        jobs.forEach(function(j){if(!j.duplicateGroup)return;var members=duplicateGroups.get(j.duplicateGroup)||[];members.push(j);duplicateGroups.set(j.duplicateGroup,members)});
        duplicateGroups.forEach(function(members){if(members.length===2)members.forEach(function(j){groupById.set(j.id,members)})});
      }
      function memberIds(j){
        var group=groupEnabled()&&groupById.get(j.id);
        return group?group.map(function(x){return x.id}):[j.id];
      }
      function mergedState(j){
        var states=memberIds(j).map(getState);
        return {saved:states.some(function(s){return !!s.saved}),status:states.some(function(s){return s.status==='contacted'})?'contacted':states.some(function(s){return s.status==='interested'})?'interested':''};
      }
      function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch(e){} updateStats()}
      function updateStats(){
        var seen=new Set(),saved=0,contacted=0;
        Object.keys(state).forEach(function(id){
          var group=groupEnabled()&&groupById.get(id),identity=group?group[0].duplicateGroup:id;
          if(seen.has(identity))return;seen.add(identity);
          var entries=group?group.map(function(j){return getState(j.id)}):[getState(id)];
          if(entries.some(function(s){return !!s.saved}))saved++;
          if(entries.some(function(s){return s.status==='contacted'}))contacted++;
        });
        $('savedNum').textContent=saved;$('appliedNum').textContent=contacted;
      }
      function dateLabel(s){if(!s)return '—';var d=new Date(s);return isNaN(d.getTime())?'—':new Intl.DateTimeFormat('sl-SI',{day:'numeric',month:'short',year:'numeric'}).format(d)}
      function sourceRender(){
        var zrszJobs=jobs.filter(function(j){return j.source==='ZRSZ / PoiščiDelo'});
        var zrszDirect=zrszJobs.filter(function(j){return /^https:\/\/www\.ess\.gov\.si\//.test(String(j.url||''))&&/[?&]idp=\d{6,10}(?:\/|&|#|$)/.test(String(j.url||''))}).length;
        $('sourceStatus').innerHTML='<div class="sourceshead"><span>Vir</span><span>Oglasi</span></div>'+sources.filter(function(s){return s.status!=='live'||s.count>0}).sort(function(a,b){return b.count-a.count||a.name.localeCompare(b.name,'sl')}).map(function(s){
          var statusText=s.status==='live'?s.count+' oglasov':s.status==='stale'?s.count+' ohranjenih oglasov – zadnji zajem ni uspel':'Ni odziva';
          return '<div class="sourceitem"><a class="name" target="_blank" rel="noopener noreferrer" href="'+safe(s.url)+'">'+safe(s.name)+' ↗</a><span class="pill '+(s.status!=='live'?'err':'')+'" aria-label="'+safe(statusText)+'" title="'+safe(statusText)+'">'+(s.status==='live'||s.status==='stale'?s.count.toLocaleString('sl-SI'):'—')+'</span></div>'; }).join('');
        var insights=[];
        var mode=typeof captureMode==='string'?captureMode:'full';
        var snapshotAt=typeof checkedAt==='string'?checkedAt:'';
        var fullAt=mode==='incremental'?(typeof lastFullCheckedAt==='string'?lastFullCheckedAt:''):snapshotAt;
        var report=typeof captureSummary!=='undefined'&&captureSummary?captureSummary:null;
        var fullReport=mode==='incremental'
          ?(typeof lastFullCaptureSummary!=='undefined'?lastFullCaptureSummary:null):report;
        var targetIds=typeof lastUpdatedSources!=='undefined'&&Array.isArray(lastUpdatedSources)?lastUpdatedSources:[];
        var formatTime=function(value){
          var time=Date.parse(value||'');
          return Number.isFinite(time)?new Intl.DateTimeFormat('sl-SI',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Ljubljana'}).format(new Date(time)):'ni podatka';
        };
        var showCount=function(value){return Number(value||0).toLocaleString('sl-SI')};
        var freshSources=sources.filter(function(src){return src.status==='live'}).length;
        var staleSources=sources.filter(function(src){return src.status==='stale'}).length;
        var errorSources=sources.filter(function(src){return src.status==='error'}).length;
        var groupCounts=new Map();
        jobs.forEach(function(job){if(job.duplicateGroup)groupCounts.set(job.duplicateGroup,(groupCounts.get(job.duplicateGroup)||0)+1)});
        var validGroups=Array.from(groupCounts.values()).filter(function(size){return size>=2});
        var groupedRecords=validGroups.reduce(function(sum,size){return sum+size},0);
        var partialDescriptions=jobs.filter(function(job){return job.descriptionIsPartial===true}).length;
        var targetNames=targetIds.map(function(id){if(id==='zrsz-links')return 'ZRSZ neposredne povezave';var found=sources.find(function(src){return src.id===id});return found?found.name:id});
        var firstSummary=mode==='incremental'
          ?'Ciljni zajem: '+(targetNames.length?targetNames.map(safe).join(', '):'vir ni zabeležen')
          :'Celotni zajem';
        var ageHours=Date.parse(fullAt||'');
        ageHours=Number.isFinite(ageHours)?(Date.now()-ageHours)/3600000:NaN;
        var oldFull=Number.isFinite(ageHours)&&ageHours>14;
        var tile=function(name,value){return '<div class="insightmetric"><span>'+name+'</span><strong>'+showCount(value)+'</strong></div>'};
        var overview='<h3>Posnetek in čas zajema</h3><p><strong>Vrsta zadnje spremembe:</strong> '+firstSummary+'</p>'+
          '<p><strong>Zadnji celotni zajem:</strong> '+safe(formatTime(fullAt))+
          ' · <strong>Podatki posnetka:</strong> '+safe(formatTime(snapshotAt))+'</p>'+
          (mode==='incremental'
            ?'<p><strong>Rezultat ciljnega zajema:</strong> '+(report?showCount(report.successful)+' / '+showCount(report.total)+' uspešnih virov · '+showCount(report.freshJobs)+' na novo osveženih oglasov':'povzetek ni na voljo')+'</p>'
            :'')+
          (fullReport&&Number.isInteger(fullReport.total)
            ?'<p><strong>Zadnji celotni zajem po virih:</strong> '+showCount(fullReport.successful)+' / '+showCount(fullReport.total)+
              ' uspešnih · '+showCount(fullReport.failed)+' neuspešnih · '+showCount(fullReport.retainedJobs)+' ohranjenih oglasov iz neuspešnih virov.</p>'
            :'')+
          '<div class="insightgrid">'+tile('Uspešni viri',freshSources)+tile('Ohranjeni viri',staleSources)+
            tile('Neuspešni viri',errorSources)+tile('Oglasi v posnetku',jobs.length)+'</div>'+
          (oldFull?'<p><strong>Zadnji celotni zajem je starejši od 14 ur.</strong> Preveri urnik v GitHub Actions; nove objave kode same po sebi ne pomenijo novega zajema.</p>':'')+
          '<p class="insightmuted">Števci opisujejo zadnji objavljeni posnetek jobs.json. Objava popravka kode ne spremeni statistik, dokler ne steče nov zajem.</p>';
        insights.push(overview);
        var described=jobs.filter(function(job){return !!String(job.description||'').trim()}).length;
        var located=jobs.filter(function(job){return !!String(job.location||'').trim()}).length;
        var companies=jobs.filter(function(job){return !!String(job.company||'').trim()}).length;
        var deadlines=jobs.filter(function(job){return !!String(job.deadline||'').trim()}).length;
        insights.push('<h3>Popolnost objavljenih podatkov</h3>'+
          '<p><strong>Opisi:</strong> '+showCount(described)+' / '+showCount(jobs.length)+
          ' · <strong>kraji:</strong> '+showCount(located)+' / '+showCount(jobs.length)+
          ' · <strong>delodajalci:</strong> '+showCount(companies)+' / '+showCount(jobs.length)+
          ' · <strong>roki:</strong> '+showCount(deadlines)+' / '+showCount(jobs.length)+'.</p>'+
          (partialDescriptions?'<p>Od opisov je '+showCount(partialDescriptions)+' izrecno označenih kot delnih (npr. RSS), ne kot potrjen celoten opis.</p>':'')+
          '<p class="insightmuted">Manjkajoč podatek pomeni, da ni bil potrjen v objavljenem posnetku; ne izmišljamo si ga.</p>');
        insights.push('<h3>Dvojniki med viri</h3><p><strong>'+showCount(validGroups.length)+
          ' verjetnih skupin</strong> · '+showCount(groupedRecords)+
          ' izvornih oglasov, označenih v skupinah. Vsi ostanejo v izvozu izvornih oglasov.</p>'+
          '<p class="insightmuted">Združevanje temelji na preverljivem ujemanju; podobni oglasi niso samodejno izbrisani.</p>');
        var detailRows=sources.filter(function(src){return src.detailProgress &&
          Number.isInteger(src.detailProgress.attempted)});
        if(detailRows.length){
          detailRows.sort(function(a,b){
            return (b.detailProgress.remaining||0)-(a.detailProgress.remaining||0)||
              a.name.localeCompare(b.name,'sl');
          });
          var listDetails=detailRows.map(function(src){
            var d=src.detailProgress;
            return '<li><strong>'+safe(src.name)+'</strong>: '+showCount(d.updated)+' dopolnjenih, '+
              showCount(d.cached)+' že preverjenih, '+showCount(d.remaining)+' še čaka'+
              (d.deferred?' · '+showCount(d.deferred)+' odloženih':'')+
              (d.failed?' · '+showCount(d.failed)+' neuspešnih':'')+
              (d.accessLimited?' · <strong>dostop omejen – nadaljnji zahtevki ustavljeni</strong>':'')+
              (src.status!=='live'?' · prejšnji uspešni zajem '+safe(formatTime(src.lastSuccessAt)):'')+
              '</li>';
          });
          insights.push('<h3>Napredek dopolnjevanja po virih</h3>'+
            '<p>'+showCount(detailRows.length)+' virov poroča o pridobivanju posameznih podrobnosti. '+
            'Število preostalih pomeni čakalno vrsto, ne dokaz, da je oglas nepopoln.</p>'+
            '<ul>'+listDetails.slice(0,5).join('')+'</ul>'+
            (listDetails.length>5?'<details><summary>Prikaži vse ostale vire ('+
              showCount(listDetails.length-5)+')</summary><ul>'+listDetails.slice(5).join('')+'</ul></details>':'')+
            '<p class="insightmuted">Podatki so iz zadnjega uspešnega zajema posameznega vira; ob nedosegljivosti je ohranjen prejšnji rezultat.</p>');
        }else{
          insights.push('<h3>Napredek dopolnjevanja po virih</h3><p class="insightmuted">'+
            'Podrobna statistika dopolnjevanja bo na voljo po naslednjem celotnem zajemu. '+
            'Zgolj nova objava spletne strani teh števcev ne spremeni.</p>');
        }
        var emptyCount=sources.filter(function(s){return s.status==='live'&&s.count===0}).length;
        if(emptyCount)insights.push('<p>Uspešno preverjeni viri brez oglasov: '+emptyCount+' (skriti v seznamu).</p>');
        var unavailable=sources.filter(function(s){return s.status!=='live'});
        if(unavailable.length)insights.push('<p><strong>Neosveženi viri:</strong></p><ul>'+unavailable.map(function(s){return '<li>'+safe(s.name)+': '+s.count+' ohranjenih oglasov · '+(s.lastSuccessAt?'zadnji uspešni zajem '+safe(new Intl.DateTimeFormat('sl-SI',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Ljubljana'}).format(new Date(s.lastSuccessAt))):'brez potrjenega zajema')+' · '+(s.lastAttempts||1)+' poskus(a)</li>'}).join('')+'</ul>');
        var duplicateSources=sources.filter(function(s){return s.likelyDuplicates>0}).sort(function(a,b){return b.likelyDuplicates-a.likelyDuplicates});
        if(duplicateSources.length){
          insights.push('<h3>Prekrivanja po portalih</h3><p>V '+duplicateSources.length+
            ' virih so označeni verjetni dvojniki. Podrobnosti lahko razpreš po potrebi.</p>'+
            '<details><summary>Viri z označenimi dvojniki ('+duplicateSources.length+')</summary><ul>'+
            duplicateSources.map(function(s){return '<li>'+safe(s.name)+': '+showCount(s.likelyDuplicates)+'</li>'}).join('')+
            '</ul></details>');
        }
        var zrszSource=sources.find(function(s){return s.id==='zrsz'&&s.status==='live'});
        if(zrszSource&&zrszJobs.length)insights.push('<p><strong>ZRSZ:</strong> Neposredne povezave ZRSZ: '+zrszDirect+' / '+zrszJobs.length+
          (zrszSource.zrsz&&Number.isInteger(zrszSource.zrsz.searchCount)?' · uradni iskalnik: '+zrszSource.zrsz.searchCount+' (dnevni JSON: '+zrszSource.zrsz.dailyCount+')':'')+
          ' · ostali: opis v DeloRadarju in iskanje ZRSZ.</p>');
        if(zrszSource&&zrszSource.zrszLinks){
          var zp=zrszSource.zrszLinks;
          insights.push('<p><strong>ZRSZ preverjanje povezav:</strong> zadnji paket '+showCount(zp.attempted)+
            ' · '+showCount(zp.confirmed)+' potrjenih · '+showCount(zp.mismatched)+' neskladnih · '+
            showCount(zp.pendingAfter)+' kandidatov še čaka · '+showCount(zp.noCandidate)+' brez kandidata · '+
            safe(formatTime(zp.lastCheckedAt))+'.</p>');
        }
        var novartisSource=sources.find(function(src){return src.id==='novartis'});
        if(novartisSource&&novartisSource.novartis){
          var np=novartisSource.novartis;
          insights.push('<p><strong>Novartis:</strong> '+showCount(np.listed)+' unikalnih od '+showCount(np.total)+
            ' prijavljenih vrstic · '+showCount(np.duplicates)+' podvojenih · '+showCount(np.unparsedRows)+
            ' neprepoznanih · '+showCount(np.pages)+'/'+showCount(np.pagesTotal)+' strani · '+
            (np.pending?'še v obdelavi':'vse vrstice in podrobnosti obdelane')+'.</p>');
        }
        var linkedinSource=sources.find(function(s){return s.id==='linkedin'&&s.status==='live'&&s.scanProgress});
        if(linkedinSource)insights.push('<p><strong>LinkedIn:</strong> '+linkedinSource.count+' preverjenih oglasov · pregledanih '+linkedinSource.scanProgress.checked+' od '+linkedinSource.scanProgress.total+' javnih kandidatov · '+(linkedinSource.scanProgress.pending?'pregled se nadaljuje postopno':'trenutno objavljeni kandidati so pregledani')+' · brez zahtevkov na LinkedIn.</p>');
        var mjobSource=sources.find(function(s){return s.id==='mjob'&&s.status==='live'&&s.mjob});
        if(mjobSource)insights.push('<p><strong>Mjob:</strong> '+mjobSource.count+' zajetih študentskih del · pregledanih '+mjobSource.mjob.checked+' od '+mjobSource.mjob.total+' javnih povezav · '+(mjobSource.mjob.pending?'zajem je še nepopoln in se nadaljuje postopno':'vsi kandidati preverjeni')+'.</p>');
        var krkaSource=sources.find(function(s){return s.id==='krka'&&s.status==='live'&&s.krka});
        if(krkaSource)insights.push('<p><strong>Krka:</strong> '+krkaSource.count+' aktualnih razpisov · pregledanih '+krkaSource.krka.checked+' od '+krkaSource.krka.total+' javnih objav · '+krkaSource.krka.general+' splošnih prijav izločenih · brez dodatnega obiskovanja posameznih oglasov.</p>');
        var telekomSource=sources.find(function(s){return s.id==='telekom'&&s.status==='live'&&s.telekom});
        if(telekomSource)insights.push('<p><strong>Telekom Slovenije:</strong> '+telekomSource.count+' aktualnih razpisov · pregledanih '+telekomSource.telekom.checked+' od '+telekomSource.telekom.total+' uradnih objav.</p>');
        var a1Source=sources.find(function(s){return s.id==='a1'&&s.status==='live'&&s.a1});
        if(a1Source)insights.push('<p><strong>A1 Slovenija:</strong> '+a1Source.count+' aktualnih razpisov · '+a1Source.a1.foreign+' razpisov tujih družb skupine in '+a1Source.a1.general+' splošnih prijav izločenih.</p>');
        $('sourceInsightsBody').innerHTML=insights.map(function(item){
          return '<section class="insightcard'+(item===insights[0]?' insight-wide':'')+'">'+item+'</section>';
        }).join('');
        $('sourceInsights').hidden=!insights.length;
        var active=sources.filter(function(s){return s.status==='live'}).length;
        $('sourceSummary').textContent=active===sources.length?active+' virov dosegljivih':active+' od '+sources.length+' virov dosegljivih';
        $('sourcesNum').textContent=sources.length;
        document.querySelector('.stats .stat:nth-child(2) .foot').textContent=active+' dosegljivih';
        // Neosveženi viri ostanejo na voljo v Stanju povezav in v
        // razširljivih podrobnostih, ne kot stalen opozorilni pas.
      }
      function matchesJob(j,exceptFacet){
        var q=normalizeTerm($('search').value);
        var only=$('onlySaved').checked,hide=$('hideApplied').checked;
        var pub=$('published').value,deadline=$('deadline').value,myStatus=$('myStatus').value;
        var current=Date.now(),day=86400000;
        var st=mergedState(j),published=dateValue(j.date),due=dateValue(j.deadline);
        var statusMatch=!myStatus||(myStatus==='none'?!st.status:st.status===myStatus);
        var pubMatch=!pub||(pub==='unknown'?!Number.isFinite(published):(Number.isFinite(published)&&published>=current-(+pub)*day));
        var deadlineMatch=!deadline||(deadline==='unknown'?!Number.isFinite(due):(Number.isFinite(due)&&due>=current-day&&due<=current+(+deadline)*day));
        return (!q||normalizeTerm([j.title,j.company,j.location].join(' ')).includes(q))&&
          (!only||st.saved)&&(!hide||st.status!=='contacted')&&
          multiIds.every(function(id){var values=selectedValues(id);return id===exceptFacet||!values.length||facetValues(j,id).some(function(v){return values.includes(v)})})&&
          statusMatch&&pubMatch&&deadlineMatch;
      }
      function filtered(){
        var result=jobs.filter(function(j){return matchesJob(j)});
        var sort=$('sort').value;result.sort(function(a,b){if(sort==='title')return a.title.localeCompare(b.title,'sl');if(sort==='source')return a.source.localeCompare(b.source,'sl');return (b.date||'').localeCompare(a.date||'')||a.title.localeCompare(b.title,'sl')});return result;
      }
      function displayed(raw){
        raw=raw||filtered();if(!groupEnabled())return raw;
        var selected=new Map();
        raw.forEach(function(j){
          var key=groupById.has(j.id)?j.duplicateGroup:j.id,previous=selected.get(key);
          if(!previous){selected.set(key,j);return}
          // Če je na voljo neposredna stran oglasa, ima prednost pred iskalno povezavo.
          if(/\/iskanje-zaposlitve\?/.test(previous.url)&&!/\/iskanje-zaposlitve\?/.test(j.url))selected.set(key,j);
        });
        return Array.from(selected.values()).map(function(j){
          var members=groupById.get(j.id);
          return members?Object.assign({},j,{alternatives:members.filter(function(x){return x.id!==j.id})}):j;
        });
      }
      var pager=document.createElement('nav');pager.id='pager';pager.className='pager';pager.setAttribute('aria-label','Strani oglasov');$('summary').after(pager);
      function pageButton(number,label,totalPages,active){
        var disabled=number<1||number>totalPages;
        var aria=label==='‹'?'Prejšnja stran':label==='›'?'Naslednja stran':(active?'Trenutna stran ':'Stran ')+number;
        return '<button type="button" data-page="'+number+'" '+(disabled?'disabled ':'')+(active?'aria-current="page" ':'')+'aria-label="'+aria+'">'+label+'</button>';
      }
      function pageNavigation(totalPages){
        var shown=new Set([1,totalPages]);
        for(var n=currentPage-2;n<=currentPage+2;n++)if(n>=1&&n<=totalPages)shown.add(n);
        var numbers=Array.from(shown).sort(function(a,b){return a-b}),last=0;
        var buttons=pageButton(currentPage-1,'‹',totalPages,false);
        numbers.forEach(function(n){
          if(n-last>1)buttons+='<span class="gapdots" aria-hidden="true">…</span>';
          buttons+=pageButton(n,String(n),totalPages,n===currentPage);last=n;
        });
        buttons+=pageButton(currentPage+1,'›',totalPages,false);
        pager.innerHTML='<div class="pagebuttons">'+buttons+'</div><label class="pagesize" for="pageSize">Oglasov na stran <select id="pageSize" aria-label="Oglasov na stran"><option value="10" '+(pageSize===10?'selected':'')+'>10</option><option value="25" '+(pageSize===25?'selected':'')+'>25</option><option value="50" '+(pageSize===50?'selected':'')+'>50</option><option value="100" '+(pageSize===100?'selected':'')+'>100</option></select></label>';
      }
      function jobPermalink(id){
        var link=new URL(window.location.href);
        link.searchParams.set('oglas',id);
        link.hash='';
        return link.href;
      }
      function detailValue(value){
        if(value===null||value===undefined)return '';
        if(Array.isArray(value))return value.map(detailValue).filter(Boolean).join('\n');
        if(typeof value==='object')return '';
        return String(value).trim();
      }
      function detailReadable(value){
        var raw=detailValue(value);
        // Starejši posnetki lahko vsebujejo surovi ali HTML-kodirani opis.
        // Oznak nikoli ne prikažemo kot HTML, temveč samo kot varno besedilo.
        if(!/<\/?[a-z][^>]*>|&(?:amp;)?(?:lt|gt|#(?:x[0-9a-f]+|\d+));/i.test(raw))return raw;
        for(var i=0;i<2;i++){
          var next=raw.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,function(match,key){
            if(key[0]==='#'){
              var hex=key[1]&&key[1].toLowerCase()==='x';
              var number=parseInt(key.slice(hex?2:1),hex?16:10);
              return number>0&&number<=0x10ffff&&!(number>=0xd800&&number<=0xdfff)?String.fromCodePoint(number):match;
            }
            var named={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',bull:'•',ndash:'–',mdash:'—'};
            return named[key.toLowerCase()]||match;
          });
          if(next===raw)break;raw=next;
        }
        return raw.replace(/<\s*(?:script|style|template)\b[^>]*>[\s\S]*?<\s*\/\s*(?:script|style|template)\s*>/gi,'')
          .replace(/<\s*br\b[^>]*\/?>/gi,'\n')
          .replace(/<\s*\/\s*(?:p|div|li|ul|ol|h[1-6]|section)\s*>/gi,'\n')
          .replace(/<\s*li\b[^>]*>/gi,'\n• ')
          .replace(/<\/?[a-z][a-z0-9:-]*\b[^>]*>/gi,'')
          .replace(/\u00a0/g,' ').replace(/[ \t]+/g,' ').replace(/ *\n */g,'\n')
          .replace(/\n{3,}/g,'\n\n').replace(/\n{2,}(?=• )/g,'\n').trim();
      }
      function detailSalary(value){
        if(!value||typeof value!=='object')return detailValue(value);
        var money=function(amount){
          return Number.isFinite(Number(amount))&&amount!==null&&amount!==''
            ?Number(amount).toLocaleString('sl-SI',{maximumFractionDigits:2})+' '+(value.currency||'').trim():'';
        };
        var range=[money(value.minValue),money(value.maxValue)].filter(Boolean);
        var amount=range.length?range.join('–'):money(value.value);
        var unit={MONTH:'na mesec',YEAR:'na leto',HOUR:'na uro',WEEK:'na teden',DAY:'na dan'};
        return amount+(amount&&value.unit?' · '+(unit[String(value.unit).toUpperCase()]||value.unit):'');
      }
      function detailEmployment(value){
        var names={FULL_TIME:'Polni delovni čas',PART_TIME:'Skrajšani delovni čas',CONTRACTOR:'Pogodbeno delo',TEMPORARY:'Začasno delo',INTERN:'Pripravništvo',VOLUNTEER:'Prostovoljno delo',PER_DIEM:'Delo po potrebi'};
        return detailValue(value).split('\n').map(function(type){return names[type.trim()]||type.trim()}).filter(Boolean).join(', ');
      }
      function detailDate(value){return value?dateLabel(value)!=='—'?dateLabel(value):detailValue(value):''}
      function detailRows(rows){
        return rows.filter(function(row){return detailValue(row[1])}).map(function(row){
          return '<div><dt>'+safe(row[0])+'</dt><dd>'+safe(detailValue(row[1]))+'</dd></div>';
        }).join('');
      }
      function detailSection(title,rows){
        var content=detailRows(rows);return content?'<section class="detailbox"><h3>'+safe(title)+'</h3><dl class="detailfields">'+content+'</dl></section>':'';
      }
      function detailFormatted(value){
        var paragraphs=[],parts=[],list=[];
        function flushParagraph(){if(paragraphs.length){parts.push('<p>'+paragraphs.map(safe).join('<br>')+'</p>');paragraphs=[]}}
        function flushList(){if(list.length){parts.push('<ul>'+list.map(function(line){return '<li>'+safe(line)+'</li>'}).join('')+'</ul>');list=[]}}
        detailReadable(value).split('\n').forEach(function(line){
          line=line.trim();
          if(line.indexOf('• ')===0){flushParagraph();list.push(line.slice(2));return}
          flushList();
          if(!line){flushParagraph();return}
          if(line.length<=110&&/:$/.test(line)){
            flushParagraph();parts.push('<p><strong>'+safe(line)+'</strong></p>');return;
          }
          paragraphs.push(line);
        });
        flushParagraph();flushList();return parts.join('');
      }
      function detailDescription(title,value){
        return detailReadable(value)?'<section class="detailbox"><h3>'+safe(title)+'</h3><div class="detailtext">'+detailFormatted(value)+'</div></section>':'';
      }
      function detailMarkup(j,members){
        var fullText=detailReadable(j.description),summary=detailReadable(j.summary);
        var sections=[detailDescription('Opis delovnega mesta',fullText)];
        if(summary&&summary!==fullText)sections.push(detailDescription('Povzetek oglasa',summary));
        var conditions=detailSection('Naloge, pogoji in ugodnosti',[
          ['Delovne naloge',detailReadable(j.responsibilities)],['Zahteve in pogoji',detailReadable(j.requirements)],
          ['Zahtevana izobrazba',j.education],['Delovne izkušnje',j.experience],
          ['Znanja in veščine',detailReadable(j.skills)],['Nudimo',detailReadable(j.benefits)],
          ['Dodatne informacije',detailReadable(j.additionalInformation)],
          ['Dodatna plačila in ugodnosti',detailReadable(j.incentives)]
        ]);
        if(conditions)sections.push(conditions);
        if(!sections.filter(Boolean).length)sections.push('<section class="detailbox"><h3>Opis dela</h3><p class="detailmissing">Ta vir v trenutnem zajemu še ne ponuja celotnega opisa. Spodaj so prikazani vsi drugi razpoložljivi podatki; za preostale podrobnosti odpri izvorni oglas.</p></section>');
        var employment=detailSection('Zaposlitev in plačilo',[
          ['Vrsta zaposlitve',detailEmployment(j.employmentType)],['Vrsta pogodbe',j.contractType],
          ['Trajanje zaposlitve',j.contractDuration],['Delovni čas',j.workHours],
          ['Način opravljanja dela',j.workplaceType],['Način prijave',j.applicationMethod],
          ['Plača',detailSalary(j.salary)],
          ['Podatki o plačilu',j.salaryNote],
          ['Področje dela',j.jobCategory]
        ]);
        var whereAndWhen=detailSection('Kje, kdaj in pri kom',[
          ['Naziv v slovenščini',j.localTitle],['Kraj dela',j.location],
          ['Dodatne lokacije',j.locations&&j.locations.length?j.locations.join(', '):''],
          ['Natančnost lokacije',j.source==='EURES'&&j.locationConfidence==='country-only'?'EURES navaja Slovenijo, vendar ne določi kraja dela.':'' ],
          ['Regije',Array.isArray(j.regions)?j.regions.join(', '):''],
          ['Naslov dela',j.workplaceAddress],['Datum objave',detailDate(j.date)],
          ['Rok za prijavo',detailDate(j.deadline)],['Opis preverjen',detailDate(j.detailsFetchedAt)],
          ['Oznaka razpisa',j.reference],['ID oglasa',j.id]
        ]);
        var zrszSearch=j.source==='ZRSZ / PoiščiDelo'&&j.reference&&String(j.url||'').startsWith('https://www.ess.gov.si/')&&String(j.url||'').indexOf('?idp=')<0;
        var zrszDailyOnly=zrszSearch&&/^IE\d+/.test(String(j.reference||''));
        if(zrszDailyOnly)sections.push('<section class="detailbox"><h3>Uradni vir ZRSZ</h3><p class="detailmissing">Ta razpis je v dnevnem JSON-u ZRSZ, številčni ID za neposredno povezavo v iskalniku pa ni potrjen. Iskanje na uradni strani lahko zato pokaže druge oglase. Besedilo iz dnevnega izvoza je prikazano zgoraj.</p></section>');
        var url=String(j.url||'');var external=/^https:\/\/[^\s<>"']+$/i.test(url)?'<a class="detailprimary" href="'+safe(url)+'" target="_blank" rel="noopener noreferrer">'+(zrszSearch?'Preveri v iskalniku ZRSZ':'Odpri izvorni oglas')+' ↗</a>':'';
        var euresCandidate=String(j.euresDetailUrlCandidate||'');
        if(/^https:\/\/europa\.eu\/eures\/portal\/jv-se\/jv-details\/[A-Za-z0-9_-]+\?lang=sl$/.test(euresCandidate)){
          external+=' <a href="'+safe(euresCandidate)+'" target="_blank" rel="noopener noreferrer" title="EURES hrani povezano objavo, vendar njen rok prijave morda ni več aktualen">Povezana objava EURES (preveri rok) ↗</a>';
        }
        var variations=members.length>1?'<div class="detailother"><span class="detailhint">Isti razpis je objavljen tudi drugje. Podrobnosti po virih:</span>'+members.map(function(other){
          return '<button type="button" data-detail-source="'+safe(other.id)+'" aria-pressed="'+(other.id===j.id?'true':'false')+'">'+safe(other.source)+'</button>';
        }).join('')+'</div>':'';
        return '<header class="detailheader"><div class="detaileyebrow"><span class="srcbadge">'+safe(j.source)+'</span><span>Podrobnosti razpisa · Zajeti podatki</span></div>'+
          '<h2 id="detailTitle">'+safe(j.title||'Delovno mesto')+'</h2><p class="detailcompany">'+safe(j.company||'Delodajalec ni naveden')+'</p><div class="detailactions">'+external+'</div>'+variations+'</header>'+
          '<div class="detailbody"><div class="detailmain">'+sections.filter(Boolean).join('')+'</div><aside class="detailside">'+employment+whereAndWhen+'</aside></div>'+
          '<p class="detailfoot">Podatki so iz zajema '+safe(checkedAt?new Intl.DateTimeFormat('sl-SI',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Ljubljana'}).format(new Date(checkedAt)):'brez znanega datuma')+'. Datum zajema ni datum zaprtja razpisa. Manjkajoča polja niso bila objavljena v podatkih, ki jih trenutno zajemamo.</p>';
      }
      var jobDialog=$('jobDialog'),detailReturnFocus=null,activeDetailMembers=[];
      function showJobDetail(id){
        var job=jobs.find(function(item){return item.id===id});if(!job)return false;
        var group=groupEnabled()&&groupById.get(id);
        activeDetailMembers=group||[job];
        $('jobDetailBody').innerHTML=detailMarkup(job,activeDetailMembers);
        jobDialog.scrollTop=0;
        return true;
      }
      function openJobDetail(id){
        if(!showJobDetail(id))return false;
        detailReturnFocus=document.activeElement;
        if(!jobDialog.open)jobDialog.showModal();
        return true;
      }
      $('closeJobDialog').addEventListener('click',function(){jobDialog.close()});
      jobDialog.addEventListener('click',function(e){
        if(e.target===jobDialog)jobDialog.close();
        var b=e.target.closest('[data-detail-source]');if(b)showJobDetail(b.dataset.detailSource);
      });
      jobDialog.addEventListener('close',function(){if(detailReturnFocus&&detailReturnFocus.isConnected)detailReturnFocus.focus()});
      function render(keepPage){
        var raw=filtered(),items=displayed(raw),joined=raw.length-items.length;
        $('found').textContent='· '+items.length+' razpisov'+(joined?' · '+joined+' združenih objav':'');
        $('total').textContent=jobs.length.toLocaleString('sl-SI');
        drawAllMultis();
        drawActiveFilters();
        if(!keepPage)currentPage=1;
        var totalPages=Math.max(1,Math.ceil(items.length/pageSize));currentPage=Math.min(currentPage,totalPages);
        var start=(currentPage-1)*pageSize,end=Math.min(start+pageSize,items.length);
        if(!items.length){$('summary').textContent='Ni zadetkov za izbrane filtre.';pager.innerHTML='';$('jobRows').innerHTML='<tr><td colspan="6"><div class="empty"><div class="big">⌕</div><h3>Ni zadetkov</h3><p>'+(jobs.length?'Poskusi drug naziv ali počisti filtre.':'Trenutno ni mogoče prikazati oglasov. Poskusi osvežiti stran pozneje.')+'</p></div></td></tr>';return}
        $('jobRows').innerHTML=items.slice(start,end).map(function(j){
          var s=mergedState(j);
          var location=j.location||(Array.isArray(j.regions)&&j.regions.length?(j.regions.length===1?j.regions[0]+' (regija)':'Več regij ('+j.regions.length+')'):'Ni navedeno');
          var alternatives=j.alternatives&&j.alternatives.length?'<div class="jobalternatives">Objavljeno tudi na: '+j.alternatives.map(function(other){return '<a href="'+safe(other.url)+'" target="_blank" rel="noopener noreferrer" aria-label="Odpri isti razpis na '+safe(other.source)+'">'+safe(other.source)+' ↗</a>'}).join(' · ')+'</div>':'';
          var zrszDirect=j.source==='ZRSZ / PoiščiDelo'&&String(j.url||'').startsWith('https://www.ess.gov.si/')&&String(j.url).indexOf('?idp=')>=0;
          var localDetail=j.source==='ZRSZ / PoiščiDelo'&&!zrszDirect?'<a class="openjob" href="'+safe(jobPermalink(j.id))+'" target="_blank" rel="noopener noreferrer" title="Celoten opis v DeloRadarju" aria-label="Odpri natančen opis oglasa v DeloRadarju">▣</a>':'';
          return '<tr><td><button class="jobtitle" type="button" data-detail-id="'+safe(j.id)+'" aria-haspopup="dialog" aria-label="Podrobnosti: '+safe(j.title)+'">'+safe(j.title)+'</button><div class="jobcompany">'+safe(j.company||'Oglej si delodajalca na portalu')+'</div>'+(j.reference?'<div class="jobcompany">ZRSZ oznaka: '+safe(j.reference)+' · '+(zrszDirect?'Neposreden oglas':'Opis v DeloRadarju · Iskanje po delodajalcu')+'</div>':'')+alternatives+'</td><td class="muted">'+safe(location)+'</td><td><span class="srcbadge '+(j.source==='Kariera.si'?'kariera':'')+'">'+safe(j.source)+'</span></td><td class="dead">'+dateLabel(j.date)+'</td><td><select class="state '+(s.status==='contacted'?'applied':s.status==='interested'?'saved':'')+'" data-status="'+safe(j.id)+'" aria-label="Status: '+safe(j.title)+'"><option value="" '+(!s.status?'selected':'')+'>Ni označeno</option><option value="interested" '+(s.status==='interested'?'selected':'')+'>Zanimivo</option><option value="contacted" '+(s.status==='contacted'?'selected':'')+'>Kontaktirano</option></select></td><td><div class="rowactions"><button class="star '+(s.saved?'active':'')+'" data-star="'+safe(j.id)+'" title="Shrani oglas" aria-label="Shrani oglas" type="button">'+(s.saved?'★':'☆')+'</button>'+localDetail+'<a class="openjob" href="'+safe(j.url)+'" target="_blank" rel="noopener noreferrer" aria-label="'+(j.reference&&!zrszDirect?'Odpri iskanje ZRSZ po delodajalcu':'Odpri oglas')+'">↗</a></div></td></tr>';
        }).join('');
        $('summary').textContent='Prikazanih '+(start+1)+'–'+end+' od '+items.length+' razpisov · Stran '+currentPage+' od '+totalPages+' · Rok in pogoje preveri na izvornem portalu.';
        pageNavigation(totalPages);
      }
      function noticeMessage(txt){$('notice').innerHTML='<div class="notice">'+safe(txt)+'</div>'}
      function slugForJob(title){
        return String(title||'').toLocaleLowerCase('sl').normalize('NFD')
          .replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d')
          .replace(/\b([mz])\/([mz])\b/g,'$1$2')
          .replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
      }
      function resolvedLink(j){
        // Posnetki jobs.json izpred popravka vsebujejo stare URL-je; popravimo jih
        // tudi v brskalniku, da ni treba čakati na naslednji 12-urni zajem.
        if(j.source==='MojeDelo.com'){
          var old=String(j.url||'').match(/^https:\/\/www\.mojedelo\.com\/iskanje-zaposlitve\?jobAdIds=([0-9a-f-]+)$/i);
          if(old&&slugForJob(j.title))return 'https://www.mojedelo.com/oglas/'+slugForJob(j.title)+'/'+old[1];
        }
        if(j.source==='ZRSZ / PoiščiDelo'&&j.reference&&j.url==='https://www.ess.gov.si/iskalci-zaposlitve/iskanje-zaposlitve/iskanje-dela/'){
          return j.url+'#/?drzava=SI,&iskalniTekst='+encodeURIComponent(j.company||j.title||'')+'&iskalnaLokacija=';
        }
        return j.url;
      }
      function load(){
        $('reloadSnapshot').disabled=true;
        if(offline){$('refresh').disabled=true;$('refresh').textContent='↻   Nalagam posnetek …'}
        $('progress').style.display='block';
        (offline?Promise.resolve(window.__DELORADAR_OFFLINE_DATA__):fetch((window.__DELORADAR_DATA_URL__||'./jobs.json'),{cache:'no-cache',headers:{accept:'application/json'}}).then(function(r){if(!r.ok)throw Error('Strežnik ni dosegljiv');return r.json()})).then(function(data){
          jobs=(data.jobs||[]).map(function(j){var link=resolvedLink(j);return link===j.url?j:Object.assign({},j,{url:link})});sources=data.sources||[];planned=(data.planned||[]).filter(function(s){return s.name!=='Careerjet'});checkedAt=data.checkedAt||'';captureMode=data.captureMode||'full';lastFullCheckedAt=data.lastFullCheckedAt||'';captureSummary=data.captureSummary||null;lastFullCaptureSummary=data.lastFullCaptureSummary||null;lastUpdatedSources=Array.isArray(data.lastUpdatedSources)?data.lastUpdatedSources:[];updateNextCapture();
          indexDuplicateGroups();updateStats();
          configureMulti('sourceFilter',sources.map(function(s){return s.name}),'Vsi portali');
          configureMulti('city',Array.from(new Set(jobs.map(function(j){return j.location}).filter(Boolean))).sort(function(a,b){return a.localeCompare(b,'sl')}),'Vsi kraji');
          configureMulti('company',Array.from(new Set(jobs.map(function(j){return j.company}).filter(Boolean))).sort(function(a,b){return a.localeCompare(b,'sl')}),'Vsi delodajalci');
          sourceRender();render();
          var linkedJob=new URLSearchParams(window.location.search).get('oglas');
          if(linkedJob&&!openJobDetail(linkedJob))noticeMessage('Oglas s te povezave ni več v aktualnem zajemu. Poišči ga po nazivu ali pri izvornem portalu.');
          if(offline){
            noticeMessage('LOKALNI PREIZKUS: Posnetek resničnih oglasov. Ni samodejnega osveževanja; za aktualne oglase preveri povezave pri izvornih portalih.');
            $('updated').textContent='Posnetek zbran: '+(checkedAt?new Intl.DateTimeFormat('sl-SI',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Ljubljana'}).format(new Date(checkedAt)):'—')+'. Kategorije so ocenjene iz nazivov; neznane regije so označene.';
          }else{
            var fullCapture=captureMode==='incremental'?lastFullCheckedAt:checkedAt;
            var fullState=captureMode==='incremental'?lastFullCaptureSummary:captureSummary;
            $('updated').textContent='Zadnji celotni zajem: '+(fullCapture?localDateTime(new Date(fullCapture)):'—')+(fullState&&fullState.failed?' ('+fullState.successful+'/'+fullState.total+')':'');
          }
        }).catch(function(){noticeMessage('Oglasov trenutno ni mogoče pridobiti. Preveri povezavo in poskusi znova.');$('jobRows').innerHTML='<tr><td colspan="6" class="empty">Napaka pri pridobivanju podatkov.</td></tr>'}).finally(function(){$('progress').style.display='none';$('reloadSnapshot').disabled=offline;if(offline){$('refresh').disabled=false;$('refresh').textContent='↻   Preberi testni posnetek'}});
      }
      ['search'].forEach(function(id){$(id).addEventListener('input',render)});
      ['sourceFilter','onlySaved','hideApplied','sort'].forEach(function(id){$(id).addEventListener('change',render)});
      $('groupDuplicates').addEventListener('change',function(){persistFilters();updateStats();render()});
      ['region','city','sector','company','published','deadline','myStatus'].forEach(function(id){$(id).addEventListener('change',render)});
      $('activeFilters').addEventListener('click',function(e){
        var button=e.target.closest('[data-remove-filter]');if(!button)return;
        var id=button.dataset.removeFilter;
        if(multiIds.includes(id))multiSelected[id]=selectedValues(id).filter(function(value){return value!==button.dataset.removeValue});
        else if(['search','published','deadline','myStatus'].includes(id))$(id).value='';
        else if(['onlySaved','hideApplied'].includes(id))$(id).checked=false;
        else return;
        persistFilters();render();
      });
      $('clear').addEventListener('click',function(){
        ['search','published','deadline','myStatus'].forEach(function(id){$(id).value=''});
        multiIds.forEach(function(id){multiSelected[id]=[]});
        $('onlySaved').checked=false;$('hideApplied').checked=false;persistFilters();render()
      });
      ['search'].forEach(function(id){$(id).addEventListener('input',persistFilters)});
      ['published','deadline','myStatus','sort','onlySaved','hideApplied'].forEach(function(id){$(id).addEventListener('change',persistFilters)});
      if(offline)$('refresh').addEventListener('click',load);
      $('reloadSnapshot').addEventListener('click',load);
      if(offline)$('reloadSnapshot').hidden=true;
      pager.addEventListener('click',function(e){var b=e.target.closest('[data-page]');if(!b||b.disabled)return;currentPage=Number(b.dataset.page);render(true);$('jobRows').scrollIntoView({behavior:'smooth',block:'start'})});
      pager.addEventListener('change',function(e){if(e.target.id!=='pageSize')return;pageSize=Number(e.target.value);persistFilters();render()});
      var backToTop=$('backToTop');
      function updateBackToTop(){backToTop.hidden=window.scrollY<400}
      window.addEventListener('scroll',updateBackToTop,{passive:true});
      backToTop.addEventListener('click',function(){window.scrollTo({top:0,behavior:'smooth'})});
      updateBackToTop();
      function changeMemberStates(id,field,value){
        var members=groupEnabled()&&groupById.get(id),ids=members?members.map(function(j){return j.id}):[id];
        ids.forEach(function(member){state[member]=Object.assign({},getState(member),{[field]:value})});
      }
      $('jobRows').addEventListener('click',function(e){var b=e.target.closest('[data-star]');if(!b)return;var id=b.dataset.star;changeMemberStates(id,'saved',!mergedState({id:id}).saved);save();render(true)});
      $('jobRows').addEventListener('click',function(e){var b=e.target.closest('[data-detail-id]');if(b)openJobDetail(b.dataset.detailId)});
      $('jobRows').addEventListener('change',function(e){var b=e.target.closest('[data-status]');if(!b)return;changeMemberStates(b.dataset.status,'status',b.value);save();render(true)});
      function jsonExportData(scope,items,exportedAt){
        var filteredScope=scope==='filtered',filters=null;
        if(filteredScope){
          var facets={};multiIds.forEach(function(id){facets[id]=selectedValues(id)});
          filters={text:$('search').value,facets:facets,published:$('published').value,
            deadline:$('deadline').value,myStatus:$('myStatus').value,
            onlySaved:$('onlySaved').checked,hideApplied:$('hideApplied').checked,
            sort:$('sort').value,groupDuplicates:groupEnabled()};
        }
        var optionalFields=['description','summary','responsibilities','requirements','benefits','additionalInformation','skills',
          'employmentType','contractType','contractDuration','workHours','workplaceType',
          'workplaceAddress','education','experience','salary','salaryNote','localTitle',
          'incentives','jobCategory','applicationMethod'];
        return {format:'DeloRadar-jobs',version:2,exportedAt:exportedAt,
          capturedAt:checkedAt||null,scope:scope,total:items.length,
          duplicateMode:filteredScope&&groupEnabled()?'merged':'original',
          filters:filters,sources:sources.slice(),planned:planned.slice(),jobs:items.map(function(j){
            var mark=filteredScope?mergedState(j):getState(j.id);
            var record=Object.assign({},j);
            optionalFields.forEach(function(field){if(record[field]===undefined||record[field]==='')record[field]=null});
            record.locations=Array.isArray(j.locations)?j.locations.slice():(j.location?[j.location]:[]);
            return Object.assign(record,{status:mark.status||'',saved:!!mark.saved});
          })};
      }
      function downloadJson(scope){
        if(!jobs.length){noticeMessage('Podatki se še nalagajo ali niso na voljo za izvoz.');return}
        var selected=scope==='filtered'?displayed():jobs;
        if(!selected.length){noticeMessage('Trenutni filtri nimajo zadetkov za izvoz.');return}
        var content=JSON.stringify(jsonExportData(scope,selected,new Date().toISOString()));
        var address=URL.createObjectURL(new Blob([content],{type:'application/json;charset=utf-8'}));
        var a=document.createElement('a');a.href=address;
        a.download='deloradar-'+(scope==='filtered'?'filtrirani':'vsi-oglasi')+'-'+new Date().toISOString().slice(0,10)+'.json';
        document.body.appendChild(a);a.click();a.remove();
        setTimeout(function(){URL.revokeObjectURL(address)},5000);
      }
      $('exportFiltered').addEventListener('click',function(){downloadJson('filtered')});
      $('exportAll').addEventListener('click',function(){downloadJson('all')});
      var mobileToggle=document.createElement('button');
      mobileToggle.type='button';mobileToggle.className='mobilefilters';mobileToggle.setAttribute('aria-expanded','false');
      mobileToggle.textContent='☷  Prikaži filtre';
      var sidebar=document.querySelector('.sidebar');sidebar.prepend(mobileToggle);
      mobileToggle.addEventListener('click',function(){
        var open=sidebar.classList.toggle('filters-open');
        mobileToggle.setAttribute('aria-expanded',String(open));
        mobileToggle.textContent=open?'☷  Skrij filtre':'☷  Prikaži filtre';
      });
      updateStats();load();
    })();
  </script>
</body>
</html>`;
