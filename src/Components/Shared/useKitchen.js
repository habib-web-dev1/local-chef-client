import axios from "axios";
import { useQuery } from "@tanstack/react-query";
export default function useKitchen(path) {
  return useQuery({
    queryKey:["kitchens",path], enabled:!!path, staleTime:20000, refetchInterval:30000,retry:1,
    queryFn:async({signal})=>(await axios.get(import.meta.env.VITE_SERVER_URL+"/kitchens/"+path,{signal})).data,
  });
}
