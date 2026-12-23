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
  const {user} = useAuth();
  const {data,isError,refetch} = useQuery({
    queryKey:["dashboard-reviews",mode,user?.uid],
    enabled:!!user,
    queryFn:async ({signal})=>(await api.get("/reviews/"+path,{signal})).data,
  });
  return <section className="mx-auto w-full min-w-0 max-w-4xl space-y-3 py-5 text-gray-900 dark:text-gray-100">
    <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
    <p>{description}</p>
    {isError ? <button className="underline" onClick={()=>refetch()}>Retry loading reviews</button> :
      !data ? <p role="status">Loading reviews...</p> :
      data.length ? <ReviewList key={mode+user.uid} rows={data} mode={mode}/> : <p>No reviews yet.</p>}
  </section>;
}
