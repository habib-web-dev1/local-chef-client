import { useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import useAuth from "../../../Hooks/useAuth";
import useTitle from "../../../Hooks/useTitle";
import { api } from "../../../Hooks/useAxiosSecure";
import ReviewList from "../../../Components/Shared/ReviewList";

const views = {
  mine: ["My reviews", "my-reviews", "Update your ratings, photos and feedback."],
  chef: ["Kitchen reviews", "kitchen", "Read customer feedback and reply as the chef."],
  admin: ["Review moderation", "moderation", "Hide or restore reviews and chef replies. Hidden reviews are excluded from public ratings."],
};

export default function MyReviews({mode="mine"}) {
  const [title,path,description] = views[mode];
  useTitle(title);
  const [params,setParams] = useSearchParams();
  const focus = params.get("focus");
  const {user} = useAuth();
  const {data,isError,refetch} = useQuery({
    queryKey:["dashboard-reviews",mode,user?.uid],
    enabled:!!user,
    queryFn:async ({signal})=>(await api.get("/reviews/"+path,{signal})).data,
  });
  const rows = focus ? data?.filter(row=>row._id===focus) : data;
  return <section className="mx-auto w-full min-w-0 max-w-4xl space-y-3 py-5 text-gray-900 dark:text-gray-100">
    <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
    <p>{description}</p>
    {focus && <button className="min-h-11 underline" onClick={()=>setParams({})}>Show all reviews</button>}
    {isError ? <button className="underline" onClick={()=>refetch()}>Retry loading reviews</button> :
      !data ? <p role="status">Loading reviews...</p> :
      rows.length ? <ReviewList key={mode+user.uid+focus} rows={rows} mode={mode}/> : <p>{focus ? "This review is no longer available." : "No reviews yet."}</p>}
  </section>;
}
