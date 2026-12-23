import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import useAuth from "./useAuth";
import { api } from "./useAxiosSecure";

export default function useAddressBook() {
  const { user, dbUser } = useAuth();
  const cache = useQueryClient();
  const key = ["addresses", user?.uid];
  const query = useQuery({
    queryKey: key, enabled: !!user, retry: 1, gcTime: 0, refetchOnWindowFocus: false,
    queryFn: async ({ signal }) => (await api.get("/addresses", { signal })).data,
  });
  const update = useMutation({
    mutationFn: async change => (await api.patch("/addresses", { ...change, version: query.data.version })).data,
    onSuccess: async data => {
      await cache.cancelQueries({ queryKey: key });
      cache.setQueryData(key, data);
    },
  });
  return { ...query, update, entries: query.data?.entries || [], profile: dbUser?.address || "" };
}
