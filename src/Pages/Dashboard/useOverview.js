import { useQuery } from "@tanstack/react-query";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import { useAuth } from "../../context/AuthContext";

export const money = value => Number(value).toLocaleString("en-US", {
  style: "currency", currency: "USD",
});

export function useOverview(path) {
  const api = useAxiosSecure();
  const { user } = useAuth();
  return useQuery({
    queryKey: ["overview", user.uid, path],
    queryFn: async ({ signal }) => (await api.get(path, { signal })).data,
    retry: 1,
    refetchInterval: path.startsWith("/orders/") || path==="/disputes" ? 15000 : (path.startsWith("/kitchens/") || path.startsWith("/verification")) ? 30000 : false,
    gcTime: 0,
  });
}

