import { useQuery } from "@tanstack/react-query";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import { useAuth } from "../../Providers/AuthProvider";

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
    gcTime: 0,
  });
}

