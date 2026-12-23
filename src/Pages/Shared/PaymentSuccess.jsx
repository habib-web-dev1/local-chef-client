import ReceiptButton from "../../Components/Shared/ReceiptButton";
import { useQuery } from "@tanstack/react-query";
import useAuth from "../../Hooks/useAuth";
import { motion as Motion } from "framer-motion";
import {
  FaCheckCircle,
  FaClipboardList,
  FaHome,
  FaSpinner,
} from "react-icons/fa";
import { Link, useLocation } from "react-router";
import useTitle from "../../Hooks/useTitle";
import useAxiosSecure from "../../Hooks/useAxiosSecure";

const PaymentSuccess = () => {
  const { user } = useAuth();
  const location = useLocation();
  const axiosSecure = useAxiosSecure();

  // 1. Extract params from URL redirect
  const query = new URLSearchParams(location.search);
  const sessionId = query.get("session_id");
  const orderId = query.get("orderId"); // Make sure this matches your backend success_url

  const { data: verified, refetch, isFetching: isVerifying } = useQuery({
    queryKey: ["paymentVerification", user.uid, orderId, sessionId],
    enabled: Boolean(sessionId && orderId),
    queryFn: async () => {
      const { data } = await axiosSecure.patch("/payment/update-order", {
        orderId, transactionId: sessionId,
      });
      return data.success === true;
    },
    retry: false,
    refetchOnWindowFocus: false,
    gcTime: 0,
  });
  useTitle(verified ? "Payment Successful" : "Payment verification");

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.2 } },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1 },
  };

  // Show a loading state while we update the database
  if (isVerifying) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh]">
        <FaSpinner className="animate-spin text-orange-600 text-5xl mb-4" />
        <h2 className="text-xl font-bold">Verifying your payment...</h2>
      </div>
    );
  }

  if (!verified) {
    return (
      <div role="alert" className="text-center py-16 dark:text-white">
        <h1>Payment could not be verified</h1>
        <p>Check your orders or contact support before paying again.</p>
        {sessionId && orderId && <button className="mr-4 min-h-11 underline" onClick={()=>refetch()}>Retry verification</button>}
        <Link className="inline-flex min-h-11 items-center underline" to="/dashboard/my-orders">My orders</Link>
      </div>
    );
  }

  return (
    <Motion.div
      className="flex flex-col items-center justify-center min-h-[80vh] bg-gray-50 dark:bg-gray-900 p-6 text-center"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <Motion.div
        className="p-4 sm:p-8 bg-white dark:bg-gray-800 rounded-3xl shadow-2xl w-full max-w-lg"
        variants={itemVariants}
      >
        <Motion.div
          initial={{ scale: 0.5, rotate: -90 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 10 }}
        >
          <FaCheckCircle className="text-8xl text-green-500 mx-auto mb-6" />
        </Motion.div>

        <Motion.h1
          className="text-2xl sm:text-4xl font-extrabold text-gray-900 dark:text-white mb-3"
          variants={itemVariants}
        >
          Payment Successful!
        </Motion.h1>

        <Motion.p
          className="text-xl text-gray-600 dark:text-gray-400 mb-6"
          variants={itemVariants}
        >
          Payment received. Each chef accepts and delivers their part of your order separately.
        </Motion.p>

        <div className="mb-5"><ReceiptButton orderId={orderId}/></div>
        {/* Display Order Details */}
        <Motion.div
          className="bg-green-50 dark:bg-green-900/30 p-4 rounded-lg text-left mb-8 space-y-2 text-gray-800 dark:text-gray-200"
          variants={itemVariants}
        >
          <p className="flex flex-wrap gap-2 justify-between">
            <span>Checkout reference</span>
            <span className="break-all font-mono text-sm font-bold">{orderId}</span>
          </p>
          <p className="flex flex-wrap gap-2 justify-between text-sm">
            <span>Payment status</span>
            <strong>Paid</strong>
          </p>
        </Motion.div>

        <Motion.div
          className="flex flex-col sm:flex-row justify-center space-y-3 sm:space-y-0 sm:space-x-4"
          variants={itemVariants}
        >
          <Link to="/dashboard/my-orders" className="flex items-center justify-center px-4 py-3 bg-orange-600 text-white font-bold rounded-lg shadow-md hover:bg-orange-700 transition-colors w-full sm:w-auto">
              <FaClipboardList className="mr-2" /> Track orders
          </Link>
          <Link to="/" className="flex items-center justify-center px-4 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg font-bold hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors w-full sm:w-auto">
              <FaHome className="mr-2" /> Back to Home
          </Link>
        </Motion.div>
      </Motion.div>
    </Motion.div>
  );
};

export default PaymentSuccess;
