/* Dynamic product SEO: unique metadata, canonical URL and Product/Breadcrumb structured data. */
(()=>{try{
 const apply=(p)=>{if(!p)return;
 const title=String(p.seo_title||p.name+" | Parts Market").slice(0,70);
 const description=String(p.seo_description||p.description||p.name+" — Sports bike parts and accessories at Parts Market.").slice(0,300);
 document.title=title;
 const set=(name,content,attr="name")=>{let e=document.head.querySelector("meta["+attr+'="'+name+'"]');if(!e){e=document.createElement("meta");e.setAttribute(attr,name);document.head.appendChild(e)}e.content=content};
 set("description",description);set("og:title",title,"property");set("og:description",description,"property");set("og:type","product","property");set("og:url",location.href,"property");set("twitter:card","summary_large_image");set("twitter:title",title);set("twitter:description",description);
 let canonical=document.querySelector('link[rel="canonical"]');if(!canonical){canonical=document.createElement("link");canonical.rel="canonical";document.head.appendChild(canonical)}canonical.href=location.href;
 const image=p.image_url||p.images?.[0]||"";if(image){set("og:image",image,"property");set("og:image:alt",String(p.image_alt||p.name),"property");set("twitter:image",image);set("twitter:image:alt",String(p.image_alt||p.name));}
 const data={"@context":"https://schema.org","@type":"Product","name":p.name,"description":description,"image":image?[image]:undefined,"sku":String(p.id),"brand":{"@type":"Brand","name":"Parts Market"},"offers":{"@type":"Offer","url":location.href,"priceCurrency":"BDT","price":String(p.price),"availability":Number(p.stock)>0?"https://schema.org/InStock":"https://schema.org/OutOfStock","itemCondition":"https://schema.org/NewCondition"}};
 const script=document.createElement("script");script.type="application/ld+json";script.textContent=JSON.stringify(data);document.head.appendChild(script);
 const crumbs=document.createElement("script");crumbs.type="application/ld+json";crumbs.textContent=JSON.stringify({"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":"https://parts-market.pages.dev/"},{"@type":"ListItem","position":2,"name":p.category||"Products","item":"https://parts-market.pages.dev/#products"},{"@type":"ListItem","position":3,"name":p.name,"item":location.href}]});document.head.appendChild(crumbs);
 };window.PMApplyProductSEO=apply;document.addEventListener("DOMContentLoaded",()=>{if(typeof product!=="undefined")apply(product)});
 }catch(e){console.warn("Product SEO enhancement skipped",e)}})();