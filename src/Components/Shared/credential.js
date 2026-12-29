export function currentCredential(until,now=new Date()){
  return Boolean(until && new Date(until)>now);
}

export function liveCredential(query,id,initial){
  if(query.isError || !id)return null;
  if(!query.data)return initial;
  return query.data.find(row=>row.id===id)?.verifiedUntil ?? null;
}
