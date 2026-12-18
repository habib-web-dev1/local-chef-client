import MealEditor from "./MealEditor";
import useTitle from "../../../Hooks/useTitle";

export default function CreateMeal() {
  useTitle("Create Meal");
  return <MealEditor />;
}
