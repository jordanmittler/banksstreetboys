module.exports=async function(req,res){
 if(req.method!=="GET"){res.setHeader('Allow','GET');return res.status(405).json({error:'Method not allowed'})}
 const token=process.env.INSTAGRAM_ACCESS_TOKEN;
 if(!token){res.setHeader('Cache-Control','no-store');return res.status(503).json({error:'Feed not configured'})}
 try{
  const version=process.env.INSTAGRAM_API_VERSION||'v25.0';if(!/^v[0-9]+\.[0-9]+$/.test(version))throw Error('Invalid version');
  const endpoint=new URL(`https://graph.instagram.com/${version}/me/media`);endpoint.searchParams.set('fields','id,media_type,media_url,thumbnail_url,permalink,timestamp');endpoint.searchParams.set('limit','25');
  const r=await fetch(endpoint,{headers:{Authorization:`Bearer ${token}`},signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('Instagram request failed');const data=await r.json();if(!Array.isArray(data.data))throw Error('Invalid response');
  const https=value=>{try{const u=new URL(value);return u.protocol==='https:'?u:null}catch{return null}};
  const posts=data.data.sort((a,b)=>Date.parse(b.timestamp)-Date.parse(a.timestamp)).flatMap(m=>{const image=https(m.media_type==='VIDEO'?m.thumbnail_url:m.media_url),link=https(m.permalink);return image&&link&&['instagram.com','www.instagram.com'].includes(link.hostname)?[{image:image.href,permalink:link.href,type:m.media_type}]:[]}).slice(0,9);
  res.setHeader('Cache-Control','public, max-age=0, s-maxage=900, stale-while-revalidate=3600');return res.status(200).json({posts});
 }catch{res.setHeader('Cache-Control','no-store');return res.status(503).json({error:'Feed temporarily unavailable'})}
};
