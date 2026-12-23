import useAuth from "../../../Hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router";
import MealEditor from "./MealEditor";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import useTitle from "../../../Hooks/useTitle";

export default function UpdateMeal() {
  const { id } = useParams();
  const { user } = useAuth();
  const api = useAxiosSecure();
  useTitle("Update Meal");
  const { data, isPending, refetch, isError } = useQuery({
    queryKey: ["edit-meal", user.uid, id],
    queryFn: async ({ signal }) => (await api.get("/meals/" + id, { signal })).data,
    refetchOnWindowFocus: false,
    gcTime: 0,
  });
  if (isPending) return <p role="status" className="p-8">Loading meal...</p>;
  if (isError) return <p role="alert" className="p-8">Unable to load this meal. <button onClick={() => refetch()} className="underline">Retry</button></p>;
  if (data.chef?.uid && data.chef.uid !== user.uid) return <p role="alert">This meal belongs to a different kitchen.</p>;
  return <MealEditor key={id} meal={data} />;
}
