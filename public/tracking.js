(function(){
  const keys=['utm_source','utm_medium','utm_campaign','utm_content','utm_term','gclid','fbclid','tblci'];
  const query=new URLSearchParams(location.search);
  let saved={};
  try{saved=JSON.parse(localStorage.getItem('ec_source')||'{}')}catch(_error){}
  keys.forEach(key=>{if(query.get(key))saved[key]=query.get(key)});
  if(!saved.landing_page)saved.landing_page=location.pathname;
  saved.last_page=location.pathname;
  localStorage.setItem('ec_source',JSON.stringify(saved));

  window.dataLayer=window.dataLayer||[];
  window.ecSource=()=>({...saved,referrer:document.referrer.slice(0,500)});
  window.ecTrack=(event,data={})=>window.dataLayer.push({event,...data,currency:'EUR'});

  // Legacy purchase flows also post through /api/orders. Enrich those requests
  // centrally so campaign attribution is never lost between product pages.
  const nativeFetch=window.fetch.bind(window);
  window.fetch=(input,init={})=>{
    const url=typeof input==='string'?input:input&&input.url;
    if(url&&url.includes('/api/orders')&&String(init.method||'GET').toUpperCase()==='POST'&&init.body){
      try{
        const body=JSON.parse(init.body);
        body.source=body.source||window.ecSource();
        init={...init,body:JSON.stringify(body)};
      }catch(_error){}
    }
    return nativeFetch(input,init);
  };

  window.ecTrack('page_view',{page_path:location.pathname});
})();
