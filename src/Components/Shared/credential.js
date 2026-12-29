export function currentCredential(until,now=new Date()){
  return Boolean(until && new Date(until)>now);
}
