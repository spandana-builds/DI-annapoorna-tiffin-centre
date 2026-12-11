export async function api(path,{token,method='GET',body}={}) {
 const response=await fetch((import.meta.env.VITE_API_URL || '/api')+path,{method,cache:'no-store',headers:{...(body!==undefined?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
 const data=await response.json().catch(()=>null);
 if(!response.ok) throw new Error(data?.message || data?.error?.message || 'Request failed ('+response.status+')');
 if(!data) throw new Error('Invalid server response');
 return data;
}