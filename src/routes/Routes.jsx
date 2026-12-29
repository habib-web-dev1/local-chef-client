import Notifications from "../Components/Shared/Notifications";
import { lazy } from "react";
import { createBrowserRouter } from "react-router";

import ErrorPage from "../Pages/Shared/ErrorPage";
import Home from "../Pages/Home";
import AdminRoute from "./AdminRoute";
import ChefRoute from "./ChefRoute";
import PrivateRoute from "./PrivateRoute";
import MainLayout from "../Layouts/MainLayout";

const Verification = lazy(() => import("../Pages/Dashboard/Verification"));
const Disputes = lazy(() => import("../Pages/Dashboard/Disputes"));
const Kitchens = lazy(() => import("../Pages/Dashboard/Kitchens"));
const Operations = lazy(() => import("../Pages/Dashboard/Operations"));
const Finance = lazy(() => import("../Pages/Dashboard/Finance"));
const Rewards = lazy(() => import("../Pages/Dashboard/Rewards"));
const Inbox = lazy(() => import("../Pages/Dashboard/Inbox"));
const NewsletterSection = lazy(() => import("../Components/Shared/NewsletterSection"));
const Chefs = lazy(() => import("../Pages/Chefs"));
const Cart = lazy(() => import("../Pages/Cart"));
const About = lazy(() => import("../Pages/About"));
const Contact = lazy(() => import("../Pages/Contact"));
const Help = lazy(() => import("../Pages/Help"));
const PrivacyPolicy = lazy(() => import("../Pages/PrivacyPolicy"));
const TermsOfService = lazy(() => import("../Pages/TermsOfService"));
const Login = lazy(() => import("../Pages/Auth/Login"));
const Register = lazy(() => import("../Pages/Auth/Register"));
const MealsPage = lazy(() => import("../Pages/MealsPage"));
const MealDetails = lazy(() => import("../Pages/MealDetails"));
const MyProfile = lazy(() => import("../Pages/Dashboard/User/MyProfile"));
const MyOrders = lazy(() => import("../Pages/Dashboard/User/MyOrders"));
const FavoriteMeals = lazy(() => import("../Pages/Dashboard/User/FavoriteMeals"));
const Addresses = lazy(() => import("../Pages/Dashboard/User/Addresses"));
const MyReviews = lazy(() => import("../Pages/Dashboard/User/MyReviews"));
const DashboardLayout = lazy(() => import("../Pages/Dashboard/DashboardLayout"));
const MyMeals = lazy(() => import("../Pages/Dashboard/Chef/MyMeals"));
const OrderRequests = lazy(() => import("../Pages/Dashboard/Chef/OrderRequests"));
const PlatformStatistics = lazy(() => import("../Pages/Dashboard/Admin/PlatformStatistics"));
const ManageUsers = lazy(() => import("../Pages/Dashboard/Admin/ManageUsers"));
const ManageRequests = lazy(() => import("../Pages/Dashboard/Admin/ManageRequests"));
const UpdateMeal = lazy(() => import("../Pages/Dashboard/Chef/UpdateMeal"));
const OrderPage = lazy(() => import("../Pages/OrderPage"));
const DashboardHome = lazy(() => import("../Pages/Dashboard/DashboardHome"));
const CreateMeal = lazy(() => import("../Pages/Dashboard/Chef/CreateMeal"));
const PaymentSuccess = lazy(() => import("../Pages/Shared/PaymentSuccess"));

const router = createBrowserRouter([
  {
    path: "/",
    element: <MainLayout />,
    errorElement: <ErrorPage />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/about", element: <About /> },
      { path: "/newsletter/confirm", element: <NewsletterSection confirm /> },
      { path: "/contact", element: <Contact /> },
      { path: "/help", element: <Help /> },
      { path: "/privacy", element: <PrivacyPolicy /> },
      { path: "/terms", element: <TermsOfService /> },
      { path: "/login", element: <Login /> },
      { path: "/register", element: <Register /> },
      { path: "/chefs", element: <Chefs /> },
      { path: "/chefs/:id", element: <Chefs /> },
      { path: "/cart", element: <Cart /> },
      { path: "/meals", element: <MealsPage /> },
      {
        path: "/meal/:id",
        element: <MealDetails />,
      },
      {
        path: "/order/:id",
        element: (
          <PrivateRoute>
            <OrderPage />
          </PrivateRoute>
        ),
      },
    ],
  },

  // --- DASHBOARD LAYOUT & PROTECTED ROUTES ---
  {
    path: "/dashboard",
    errorElement: <ErrorPage />,
    element: (
      <PrivateRoute>
        <DashboardLayout />
      </PrivateRoute>
    ),
    children: [
      // 🎯 HOME: No extra wrapper needed (Inherits from Parent)
      { index: true, element: <DashboardHome /> },

      // --- USER ROUTES (No extra PrivateRoute needed) ---
      { path: "notifications", element: <Notifications /> },
      { path: "addresses", element: <Addresses /> },
      { path: "profile", element: <MyProfile /> },
      { path: "my-orders", element: <MyOrders /> },
      { path: "payment-success", element: <PaymentSuccess /> },
      { path: "favorite-meals", element: <FavoriteMeals /> },
      { path: "my-reviews", element: <MyReviews /> },

      { path: "messages", element: <Inbox box="chats" /> },
      { path: "support", element: <Inbox box="tickets" /> },
      { path: "verification", element: <ChefRoute><Verification /></ChefRoute> },
      { path: "verification-review", element: <AdminRoute><Verification admin /></AdminRoute> },
      { path: "disputes", element: <AdminRoute><Disputes /></AdminRoute> },
      { path: "kitchen-activity", element: <AdminRoute><Kitchens admin /></AdminRoute> },
      { path: "schedule", element: <ChefRoute><Kitchens /></ChefRoute> },
      { path: "monitoring", element: <AdminRoute><Operations /></AdminRoute> },
      { path: "support-desk", element: <AdminRoute><Inbox box="desk" /></AdminRoute> },
      { path: "rewards", element: <Rewards /> },
      { path: "promotions", element: <AdminRoute><Rewards admin /></AdminRoute> },
      { path: "earnings", element: <ChefRoute><Finance /></ChefRoute> },
      { path: "finance", element: <AdminRoute><Finance admin /></AdminRoute> },
      { path: "kitchen-reviews", element: <ChefRoute><MyReviews mode="chef" /></ChefRoute> },
      { path: "moderation", element: <AdminRoute><MyReviews mode="admin" /></AdminRoute> },
      // --- CHEF ROUTES (Only wrap in ChefRoute) ---
      {
        path: "create-meals",
        element: (
          <ChefRoute>
            <CreateMeal />
          </ChefRoute>
        ),
      },
      {
        path: "my-meals",
        element: (
          <ChefRoute>
            <MyMeals />
          </ChefRoute>
        ),
      },
      {
        path: "order-requests",
        element: (
          <ChefRoute>
            <OrderRequests />
          </ChefRoute>
        ),
      },
      {
        path: "update-meal/:id",
        element: (
          <ChefRoute>
            <UpdateMeal />
          </ChefRoute>
        ),
      },

      // --- ADMIN ROUTES (Only wrap in AdminRoute) ---
      {
        path: "platform-stats",
        element: (
          <AdminRoute>
            <PlatformStatistics />
          </AdminRoute>
        ),
      },
      {
        path: "manage-users",
        element: (
          <AdminRoute>
            <ManageUsers />
          </AdminRoute>
        ),
      },
      {
        path: "manage-requests",
        element: (
          <AdminRoute>
            <ManageRequests />
          </AdminRoute>
        ),
      },
    ],
  },
]);

export default router;
