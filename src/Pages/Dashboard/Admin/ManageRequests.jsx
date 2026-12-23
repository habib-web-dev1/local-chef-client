import { useSearchParams } from "react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion as Motion, AnimatePresence } from "framer-motion";
import Swal from "sweetalert2";
import {
  FaClipboardCheck,
  FaUser,
  FaClock,
  FaCheckCircle,
  FaTimesCircle,
  FaCheck,
  FaTimes,
  FaSpinner,
  FaEnvelope,
  FaTags,
} from "react-icons/fa";
import useTitle from "../../../Hooks/useTitle";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import { useAuth } from "../../../context/AuthContext";

const ManageRequests = () => {
  useTitle("Manage Requests");
  const { user, loading } = useAuth();
  const axiosSecure = useAxiosSecure();
  const queryClient = useQueryClient();
  const [params] = useSearchParams();
  const [search, setSearch] = useState(params.get("focus") || "");
  const [status, setStatus] = useState("");

  const { data: requests = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-requests", user.uid],
    gcTime: 0,
    enabled: !loading && !!user,
    queryFn: async () => {
      const res = await axiosSecure.get("/admin/requests");
      return res.data;
    },
  });

  const processMutation = useMutation({
    mutationFn: async ({ requestId, status }) => {
      const payload = { status };
      const res = await axiosSecure.patch(
        `/admin/request/${requestId}/process`,
        payload
      );
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries();
      Swal.fire({
        title: "Processed!",
        text: "The request has been successfully updated.",
        icon: "success",
        timer: 1500,
        showConfirmButton: false,
      });
    },
    onError: error => {
      Swal.fire(
        "Error",
        error.response?.data?.message || "Failed to process request. Please try again.",
        "error"
      );
    },
  });

  const getStatusBadge = (status) => {
    const badges = {
      approved: "text-emerald-600 bg-emerald-100 border-emerald-200",
      rejected: "text-rose-600 bg-rose-100 border-rose-200",
      pending: "text-amber-600 bg-amber-100 border-amber-200",
    };
    return (
      <span
        className={`px-3 py-1 rounded-full text-[10px] font-black uppercase border ${
          badges[status] || badges.pending
        }`}
      >
        {status}
      </span>
    );
  };

  const handleProcess = (requestId, status, userName, requestType) => {
    const isAccepting = status === "approved";

    Swal.fire({
      title: `${isAccepting ? "Approve" : "Reject"} Request?`,
      text: `Confirming ${status} for ${userName}'s ${requestType} application.`,
      icon: isAccepting ? "question" : "warning",
      showCancelButton: true,
      confirmButtonColor: isAccepting ? "#10B981" : "#EF4444",
      confirmButtonText: `Yes, ${status}!`,
    }).then((result) => {
      if (result.isConfirmed) {
        processMutation.mutate({ requestId, status });
      }
    });
  };

  if (isError) return <p role="alert">Could not load requests. <button className="underline" onClick={() => refetch()}>Retry</button></p>;

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <FaSpinner className="animate-spin text-5xl text-red-600 mb-4" />
        <p className="text-gray-500 font-medium animate-pulse">
          Scanning pending requests...
        </p>
      </div>
    );
  }

  const visible = requests.filter(item => (!status || item.status === status) &&
    [item._id, item.userName, item.userEmail, item.requestType].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <Motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-7xl mx-auto"
    >
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-t-[2rem] border-b border-gray-100 dark:border-gray-700 flex flex-col md:flex-row justify-between items-center gap-3 shadow-sm">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white flex items-center">
            <FaClipboardCheck className="mr-4 text-red-600" /> Role Requests
          </h2>
          <p className="text-gray-500 dark:text-gray-400">
            Review and approve user role upgrade applications
          </p>
        </div>
        {requests.length > 0 && (
          <div className="flex items-center gap-2 bg-red-50 dark:bg-red-900/20 px-5 py-2 rounded-2xl border border-red-100 dark:border-red-800">
            <FaClock className="text-red-600 animate-pulse" />
            <span className="text-red-700 dark:text-red-400 font-bold">
              {requests.filter((r) => r.status === "pending").length} Pending
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 bg-white p-4 sm:px-6 dark:bg-gray-800">
        <input aria-label="Search requests" type="search" placeholder="Search name, email or role"
          className="min-h-11 flex-1 basis-56 rounded-xl border border-gray-300 bg-transparent px-3 dark:border-gray-600 dark:text-white"
          value={search} onChange={event=>setSearch(event.target.value)} />
        <select aria-label="Filter by status" value={status} onChange={event=>setStatus(event.target.value)}
          className="min-h-11 rounded-xl border border-gray-300 bg-white px-3 dark:border-gray-600 dark:bg-gray-900 dark:text-white">
          <option value="">All statuses</option>
          <option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
        </select>
        <span role="status" className="text-sm text-gray-600 dark:text-gray-300">{visible.length} of {requests.length}</span>
      </div>
      {!visible.length && !!requests.length && <p className="p-4">No matches. <button className="underline" onClick={()=>{setStatus("");setSearch("");}}>Clear filters</button></p>}

      <div className="bg-white dark:bg-gray-800 rounded-b-[2rem] shadow-2xl overflow-hidden">
        {requests.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <div className="inline-flex p-6 bg-gray-50 dark:bg-gray-700 rounded-full mb-4 text-gray-300">
              <FaClipboardCheck className="text-5xl" />
            </div>
            <h3 className="text-xl font-bold text-gray-400">
              No applications found
            </h3>
            <p className="text-gray-500">
              When users apply for Chef/Admin roles, they will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="account-table w-full text-left">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-700/50">
                  <th className="px-4 py-5 text-xs font-black text-gray-400 uppercase tracking-widest">
                    Applicant
                  </th>
                  <th className="px-4 py-5 text-xs font-black text-gray-400 uppercase tracking-widest text-center">
                    Requested Role
                  </th>
                  <th className="px-4 py-5 text-xs font-black text-gray-400 uppercase tracking-widest text-center">
                    Current Status
                  </th>
                  <th className="px-4 py-5 text-xs font-black text-gray-400 uppercase tracking-widest text-right">
                    Decision
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                <AnimatePresence>
                  {visible.map((request) => (
                    <Motion.tr
                      key={request._id}
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="hover:bg-gray-50/80 dark:hover:bg-gray-700/30 transition-colors group"
                    >
                      {/* User Info */}
                      <td className="px-4 py-6">
                        <div className="flex items-center gap-4">
                          <div className="h-12 w-12 rounded-full bg-slate-100 dark:bg-gray-700 flex items-center justify-center">
                            <FaUser className="text-gray-400" />
                          </div>
                          <div>
                            <p className="font-bold text-gray-900 dark:text-white">
                              {request.userName || "Unknown User"}
                            </p>
                            <div className="flex items-center gap-1 text-xs text-gray-500">
                              <FaEnvelope className="text-[10px]" />{" "}
                              {request.userEmail}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Type */}
                      <td className="px-4 py-6 text-center">
                        <span
                          className={`inline-flex items-center gap-1 font-bold text-sm ${
                            request.requestType?.includes("admin")
                              ? "text-red-500"
                              : "text-orange-500"
                          }`}
                        >
                          <FaTags className="text-[10px]" />
                          {request.requestType?.split("-")[0].toUpperCase()}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-6 text-center">
                        {getStatusBadge(request.status)}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-6">
                        <div className="flex flex-wrap justify-end gap-3">
                          {request.status === "pending" ? (
                            <>
                              <button
                                disabled={processMutation.isPending}
                                onClick={() =>
                                  handleProcess(
                                    request._id,
                                    "approved",
                                    request.userName,
                                    request.requestType
                                  )
                                }
                                className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl font-bold text-xs hover:bg-emerald-600 hover:text-white transition-all shadow-sm"
                              >
                                <FaCheck /> Approve
                              </button>
                              <button
                                disabled={processMutation.isPending}
                                onClick={() =>
                                  handleProcess(
                                    request._id,
                                    "rejected",
                                    request.userName,
                                    request.requestType
                                  )
                                }
                                className="flex items-center gap-2 px-4 py-2 bg-rose-50 text-rose-600 rounded-xl font-bold text-xs hover:bg-rose-600 hover:text-white transition-all shadow-sm"
                              >
                                <FaTimes /> Reject
                              </button>
                            </>
                          ) : (
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest italic">
                              {request.processedAt ? "Processed on " + new Date(request.processedAt).toLocaleDateString() : "Processed"}
                            </span>
                          )}
                        </div>
                      </td>
                    </Motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Motion.div>
  );
};

export default ManageRequests;
