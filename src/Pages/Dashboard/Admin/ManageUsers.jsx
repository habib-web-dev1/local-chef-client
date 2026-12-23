import { useState } from "react";
import useAuth from "../../../Hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion as Motion, AnimatePresence } from "framer-motion";
import Swal from "sweetalert2";
import {
  FaUserShield,
  FaUser,
  FaCheckCircle,
  FaTimesCircle,
  FaSpinner,
  FaUtensils,
  FaLock,
  FaUsersCog,
} from "react-icons/fa";
import useTitle from "../../../Hooks/useTitle";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";

const ManageUsers = () => {
  useTitle("Manage Users");
  const { user } = useAuth();
  const axiosSecure = useAxiosSecure();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const {
    data: users = [],
    isLoading, isError,
    refetch,
  } = useQuery({
    queryKey: ["users", user.uid],
    gcTime: 0,
    queryFn: async () => {
      const res = await axiosSecure.get("/admin/users");
      return res.data;
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ uid, updateData }) => {
      const res = await axiosSecure.patch(
        `/users/update-role/${uid}`,
        updateData
      );
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries();
      Swal.fire({
        title: "Success!",
        text: "User profile has been updated.",
        icon: "success",
        timer: 1500,
        showConfirmButton: false,
      });
    },
    onError: error => {
      Swal.fire("Error", error.response?.data?.message || "Failed to update user permissions.", "error");
    },
  });

  const getRoleBadge = (role) => {
    const roles = {
      admin: {
        color: "text-red-600 bg-red-100",
        icon: <FaUserShield />,
        label: "Admin",
      },
      chef: {
        color: "text-orange-600 bg-orange-100",
        icon: <FaUtensils />,
        label: "Chef",
      },
      user: {
        color: "text-blue-600 bg-blue-100",
        icon: <FaUser />,
        label: "User",
      },
    };
    const current = roles[role] || roles.user;
    return (
      <span
        className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${current.color}`}
      >
        {current.icon} {current.label}
      </span>
    );
  };

  const handleAction = (uid, userName, updateData, actionName) => {
    Swal.fire({
      title: `Confirm ${actionName}?`,
      text: `Are you sure you want to update ${userName}'s account?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#F97316",
      cancelButtonColor: "#6B7280",
      confirmButtonText: "Yes, Update",
    }).then((result) => {
      if (result.isConfirmed) {
        updateMutation.mutate({ uid, updateData });
      }
    });
  };

  if (isError) return <p role="alert">Could not load users. <button className="underline" onClick={() => refetch()}>Retry</button></p>;

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <FaSpinner className="animate-spin text-5xl text-orange-600 mb-4" />
        <p className="text-gray-500 font-medium animate-pulse">
          Loading secure user data...
        </p>
      </div>
    );
  }

  const visible = users.filter(item => (!status || item.status === status) &&
    [item.displayName, item.email, item.role].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <Motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-7xl mx-auto"
    >
      {/* Header Section */}
      <div className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-t-[2rem] border-b border-gray-100 dark:border-gray-700 flex flex-col md:flex-row justify-between items-center gap-4 shadow-sm">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white flex items-center">
            <FaUsersCog className="mr-4 text-orange-600" /> User Directory
          </h2>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Manage permissions, roles, and account status
          </p>
        </div>
        <div className="flex items-center gap-2 bg-orange-50 dark:bg-orange-900/20 px-4 py-2 rounded-2xl">
          <span className="text-orange-600 font-black text-2xl">
            {users.length}
          </span>
          <span className="text-orange-800 dark:text-orange-300 text-xs font-bold uppercase tracking-widest">
            Total Users
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 bg-white p-4 sm:px-6 dark:bg-gray-800">
        <input aria-label="Search users" type="search" placeholder="Search name, email or role"
          className="min-h-11 flex-1 basis-56 rounded-xl border border-gray-300 bg-transparent px-3 dark:border-gray-600 dark:text-white"
          value={search} onChange={event=>setSearch(event.target.value)} />
        <select aria-label="Filter by status" value={status} onChange={event=>setStatus(event.target.value)}
          className="min-h-11 rounded-xl border border-gray-300 bg-white px-3 dark:border-gray-600 dark:bg-gray-900 dark:text-white">
          <option value="">All statuses</option>
          <option value="active">Active</option><option value="fraud">Suspended</option>
        </select>
        <span role="status" className="text-sm text-gray-600 dark:text-gray-300">{visible.length} of {users.length}</span>
      </div>
      {!visible.length && !!users.length && <p className="p-4">No matches. <button className="underline" onClick={()=>{setStatus("");setSearch("");}}>Clear filters</button></p>}

      <div className="bg-white dark:bg-gray-800 rounded-b-[2rem] shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="account-table w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-700/50">
                <th className="px-4 py-5 text-xs font-black text-gray-400 uppercase tracking-widest">
                  User Details
                </th>
                <th className="px-4 py-5 text-xs font-black text-gray-400 uppercase tracking-widest text-center">
                  Identity
                </th>
                <th className="px-4 py-5 text-xs font-black text-gray-400 uppercase tracking-widest text-center">
                  Status
                </th>
                <th className="px-4 py-5 text-xs font-black text-gray-400 uppercase tracking-widest text-right">
                  Administrative Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              <AnimatePresence>
                {visible.map((user) => (
                  <Motion.tr
                    key={user.uid}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="hover:bg-gray-50/80 dark:hover:bg-gray-700/30 transition-colors group"
                  >
                    {/* User Info */}
                    <td className="px-4 py-6">
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-orange-100 to-orange-200 flex items-center justify-center font-black text-orange-700 text-xl border-2 border-white dark:border-gray-600 shadow-sm">
                          {user.displayName?.charAt(0) || "A"}
                        </div>
                        <div>
                          <p className="font-bold text-gray-900 dark:text-white group-hover:text-orange-600 transition-colors">
                            {user?.displayName || "Anonymous User"}
                          </p>

                          <p className="text-xs text-gray-500 font-medium">
                            {user.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Role */}
                    <td className="px-4 py-6 text-center">
                      <div className="flex justify-center">
                        {getRoleBadge(user.role)}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-6 text-center">
                      {user.status === "fraud" ? (
                        <span className="inline-flex items-center gap-1.5 text-red-500 font-bold text-xs uppercase tracking-tight">
                          <FaTimesCircle className="text-sm" /> Suspended
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-emerald-500 font-bold text-xs uppercase tracking-tight">
                          <FaCheckCircle className="text-sm" /> Active
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-6">
                      <div className="flex flex-wrap justify-end gap-2">
                        {user.role !== "admin" && (
                          <>
                            <ActionButton
                              disabled={updateMutation.isPending || user.status === "fraud"}
                              icon={<FaUserShield />}
                              label="Admin"
                              onClick={() =>
                                handleAction(
                                  user.uid,
                                  user.displayName,
                                  { role: "admin" },
                                  "Make Admin"
                                )
                              }
                              variant="red"
                            />
                            <ActionButton
                              icon={<FaUtensils />}
                              label="Chef"
                              disabled={updateMutation.isPending || user.role === "chef" || user.status === "fraud"}
                              onClick={() =>
                                handleAction(
                                  user.uid,
                                  user.displayName,
                                  { role: "chef" },
                                  "Make Chef"
                                )
                              }
                              variant="orange"
                            />
                            <ActionButton
                              icon={<FaLock />}
                              label={user.status === "fraud" ? "Restore" : "Suspend"}
                              disabled={updateMutation.isPending}
                              onClick={() =>
                                handleAction(
                                  user.uid,
                                  user.displayName,
                                  { status: user.status === "fraud" ? "active" : "fraud" },
                                  user.status === "fraud" ? "Restore Account" : "Suspend Account"
                                )
                              }
                              variant="gray"
                            />
                          </>
                        )}
                        {user.role === "admin" && (
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest italic">
                            Administrator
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
      </div>
    </Motion.div>
  );
};

const ActionButton = ({ icon, onClick, disabled, variant, label }) => {
  const variants = {
    red: "bg-red-50 text-red-600 hover:bg-red-600 hover:text-white",
    orange: "bg-orange-50 text-orange-600 hover:bg-orange-600 hover:text-white",
    gray: "bg-gray-50 text-gray-600 hover:bg-gray-800 hover:text-white",
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`p-2.5 rounded-xl transition-all duration-300 flex items-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]}`}
      aria-label={label}
      title={label}
    >
      {icon}
      <span className="font-bold text-xs uppercase">
        {label}
      </span>
    </button>
  );
};

export default ManageUsers;
