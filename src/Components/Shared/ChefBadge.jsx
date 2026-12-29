import { FaCheckCircle } from "react-icons/fa";

import { currentCredential } from "./credential";

export default function ChefBadge({until,detail=false}){
  if(!currentCredential(until))return null;
  const date=new Date(until).toLocaleDateString(undefined,{timeZone:"UTC",dateStyle:"medium"});
  return <span className="inline-flex max-w-full flex-col items-start gap-2 text-sm">
    <span title={"Kitchen credential reviewed through "+date+" UTC"} className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-950">
      <FaCheckCircle aria-hidden="true"/>Verified chef
    </span>
    {detail&&<span>Kitchen credential reviewed by LocalChef · Valid through {date} UTC</span>}
  </span>;
}
