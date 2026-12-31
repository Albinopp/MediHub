import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";

import {
  FiArrowLeft,
  FiPackage,
  FiSearch,
  FiRefreshCw,
  FiCheckCircle,
  FiAlertCircle,
  FiChevronLeft,
  FiChevronRight,
  FiTruck,
  FiUser,
  FiShield,
} from "react-icons/fi";

import api from "../services/api";

// ==========================================
// ORDER STATUSES
// ==========================================

const statuses = [
  "All",
  "Pending",
  "Confirmed",
  "Processing",
  "Packed",
  "Shipped",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

const statusColors = {
  Pending:
    "bg-yellow-500/10 text-yellow-300 border-yellow-500/20",

  Confirmed:
    "bg-blue-500/10 text-blue-300 border-blue-500/20",

  Processing:
    "bg-purple-500/10 text-purple-300 border-purple-500/20",

  Packed:
    "bg-indigo-500/10 text-indigo-300 border-indigo-500/20",

  Shipped:
    "bg-cyan-500/10 text-cyan-300 border-cyan-500/20",

  "Out for Delivery":
    "bg-orange-500/10 text-orange-300 border-orange-500/20",

  Delivered:
    "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",

  Cancelled:
    "bg-red-500/10 text-red-300 border-red-500/20",
};

// ==========================================
// REUSABLE STYLES
// ==========================================

const cardStyle =
  "rounded-2xl border border-teal-800/60 bg-[#0b3639] shadow-lg";

const inputStyle =
  "rounded-xl border border-teal-800 bg-[#08282d] px-4 py-3 text-teal-50 outline-none placeholder:text-teal-200/40 focus:border-teal-400 transition-colors disabled:opacity-50";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-teal-400 px-5 py-3 font-semibold text-[#042c30] hover:bg-teal-300 transition-colors disabled:opacity-40 disabled:cursor-not-allowed";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-teal-700 bg-teal-900/30 px-5 py-3 text-teal-100 hover:bg-teal-800/50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed";

// ==========================================
// ADMIN ORDERS
// ==========================================

function AdminOrders() {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");
  const [updateError, setUpdateError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const [selectedStatuses, setSelectedStatuses] = useState({});
  const [updatingId, setUpdatingId] = useState(null);

  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [totalOrders, setTotalOrders] = useState(0);

  const [refreshKey, setRefreshKey] = useState(0);

  // ==========================================
  // FETCH ORDERS
  // ==========================================

  useEffect(() => {
    let active = true;

    const fetchOrders = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("admin-orders/", {
          params: {
            search: search,
            status: filter,
            page: page,
          },
        });

        if (!active) return;

        setOrders(response.data.results || []);
        setTotalOrders(response.data.count || 0);
        setHasNext(Boolean(response.data.next));
        setSelectedStatuses({});
      } catch (err) {
        if (!active) return;

        setOrders([]);
        setTotalOrders(0);
        setHasNext(false);

        if (err.response?.status === 403) {
          setError("Administrator access required.");
        } else if (err.response?.status === 401) {
          setError("Please sign in again.");
        } else {
          setError("Unable to load orders.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchOrders();

    return () => {
      active = false;
    };
  }, [search, filter, page, refreshKey]);

  // ==========================================
  // UPDATE ORDER STATUS
  // ==========================================

  const updateStatus = async (order) => {
    const newStatus = selectedStatuses[order.id];

    if (!newStatus || updatingId !== null || loading) {
      return;
    }

    if (!order.allowed_statuses?.includes(newStatus)) {
      setUpdateError("This status change is not available.");
      return;
    }

    const confirmed = window.confirm(
      `Update order #${order.id} to ${newStatus}?`
    );

    if (!confirmed) return;

    try {
      setUpdatingId(order.id);
      setUpdateError("");
      setSuccess("");

      await api.patch(
        `admin-orders/${order.id}/status/`,
        {
          order_status: newStatus,
          expected_status: order.order_status,
        }
      );

      setSuccess(
        `Order #${order.id} updated to ${newStatus}.`
      );

      setLoading(true);
      setPage(1);

      setRefreshKey((previous) => previous + 1);
    } catch (err) {
      setUpdateError(
        err.response?.data?.error ||
          "Failed to update order status."
      );

      if (err.response?.status === 409) {
        setLoading(true);
        setRefreshKey((previous) => previous + 1);
      }
    } finally {
      setUpdatingId(null);
    }
  };

  // ==========================================
  // REFRESH ORDERS
  // ==========================================

  const refreshOrders = () => {
    setSuccess("");
    setUpdateError("");
    setLoading(true);

    setRefreshKey((previous) => previous + 1);
  };

  // ==========================================
  // MAIN UI
  // ==========================================

  return (
    <div
      className="relative min-h-screen overflow-hidden text-teal-50"
      style={{
        background:
          "radial-gradient(ellipse at top left, #105354 0%, transparent 48%), linear-gradient(145deg, #062e30, #051f25)",
      }}
    >
      {/* Animated Background */}

      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-teal-500/10 blur-3xl"
        animate={
          reduceMotion
            ? {}
            : {
                x: [0, -60, 0],
                y: [0, 40, 0],
              }
        }
        transition={{
          duration: 12,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      <div className="relative mx-auto max-w-[1600px] px-5 py-8 md:px-10">

        {/* ================================== */}
        {/* HEADER */}
        {/* ================================== */}

        <motion.header
          initial={
            reduceMotion
              ? false
              : { opacity: 0, y: -20 }
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-8 flex flex-wrap items-center justify-between gap-5"
        >
          <div className="flex items-center gap-4">

            <div className="rounded-2xl bg-teal-400 p-4 text-3xl text-[#043036] shadow-lg shadow-teal-500/20">
              <FiPackage />
            </div>

            <div>
              <h1 className="text-3xl font-bold text-white">
                Manage Orders
              </h1>

              <p className="mt-2 text-sm text-teal-200/70">
                Manage customer orders and delivery statuses
              </p>
            </div>

          </div>

          <button
            onClick={() => navigate("/dashboard")}
            className={secondaryButton}
          >
            <FiArrowLeft />
            Back to Dashboard
          </button>

        </motion.header>

        {/* ================================== */}
        {/* DEMO NOTICE */}
        {/* ================================== */}

        <motion.div
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mb-7 flex items-center gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-200"
        >
          <FiShield className="shrink-0 text-xl" />

          <p>
            Development demo — manage fictional test orders only.
          </p>
        </motion.div>

        {/* ================================== */}
        {/* STATISTICS CARDS */}
        {/* ================================== */}

        <div className="mb-8 grid grid-cols-1 gap-5 md:grid-cols-3">

          {/* Matching Orders */}

          <motion.div
            initial={
              reduceMotion
                ? false
                : { opacity: 0, y: 25 }
            }
            animate={{ opacity: 1, y: 0 }}
            whileHover={reduceMotion ? {} : { y: -4 }}
            className={`${cardStyle} p-6`}
          >
            <div className="flex items-center justify-between">

              <p className="font-medium text-teal-200/80">
                Matching Orders
              </p>

              <div className="rounded-xl bg-teal-400/10 p-3 text-teal-300">
                <FiPackage size={25} />
              </div>

            </div>

            <h2 className="mt-4 text-4xl font-bold text-white">
              {loading || error ? "—" : totalOrders}
            </h2>

            <p className="mt-3 text-sm text-teal-200/50">
              Orders matching current filters
            </p>

          </motion.div>

          {/* Current Page */}

          <motion.div
            initial={
              reduceMotion
                ? false
                : { opacity: 0, y: 25 }
            }
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: reduceMotion ? 0 : 0.1 }}
            whileHover={reduceMotion ? {} : { y: -4 }}
            className={`${cardStyle} p-6`}
          >
            <div className="flex items-center justify-between">

              <p className="font-medium text-teal-200/80">
                Orders on This Page
              </p>

              <div className="rounded-xl bg-sky-500/10 p-3 text-sky-300">
                <FiPackage size={25} />
              </div>

            </div>

            <h2 className="mt-4 text-4xl font-bold text-sky-300">
              {loading || error ? "—" : orders.length}
            </h2>

            <p className="mt-3 text-sm text-teal-200/50">
              Current page: {page}
            </p>

          </motion.div>

          {/* Status Filter */}

          <motion.div
            initial={
              reduceMotion
                ? false
                : { opacity: 0, y: 25 }
            }
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: reduceMotion ? 0 : 0.2 }}
            whileHover={reduceMotion ? {} : { y: -4 }}
            className={`${cardStyle} p-6`}
          >
            <div className="flex items-center justify-between">

              <p className="font-medium text-teal-200/80">
                Active Status Filter
              </p>

              <div className="rounded-xl bg-emerald-500/10 p-3 text-emerald-300">
                <FiTruck size={25} />
              </div>

            </div>

            <h2 className="mt-4 text-3xl font-bold text-emerald-300">
              {filter === "All" ? "All Orders" : filter}
            </h2>

            <p className="mt-3 text-sm text-teal-200/50">
              Selected delivery status
            </p>

          </motion.div>

        </div>

        {/* ================================== */}
        {/* SEARCH AND FILTER */}
        {/* ================================== */}

        <motion.div
          initial={
            reduceMotion
              ? false
              : { opacity: 0, y: 15 }
          }
          animate={{ opacity: 1, y: 0 }}
          className={`${cardStyle} mb-7 flex flex-wrap items-center gap-4 p-5`}
        >

          <div className="relative min-w-48 flex-1">

            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-teal-400" />

            <input
              type="text"
              placeholder="Search customer or order ID..."
              aria-label="Search customer or order ID"
              value={search}
              disabled={updatingId !== null}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
                setLoading(true);
                setSuccess("");
                setUpdateError("");
              }}
              className={`${inputStyle} w-full pl-11`}
            />

          </div>

          <select
            value={filter}
            aria-label="Filter order status"
            disabled={updatingId !== null}
            onChange={(e) => {
              setFilter(e.target.value);
              setPage(1);
              setLoading(true);
              setSuccess("");
              setUpdateError("");
            }}
            className={`${inputStyle} w-full sm:w-52`}
            style={{ colorScheme: "dark" }}
          >
            {statuses.map((item) => (
              <option key={item} value={item}>
                {item === "All" ? "All Statuses" : item}
              </option>
            ))}
          </select>

          <button
            onClick={refreshOrders}
            disabled={loading || updatingId !== null}
            className={primaryButton}
          >
            <FiRefreshCw
              className={
                loading ? "motion-safe:animate-spin" : ""
              }
            />

            Refresh
          </button>

        </motion.div>

        {/* ================================== */}
        {/* ERROR MESSAGE */}
        {/* ================================== */}

        {(error || updateError) && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            role="alert"
            className="mb-5 flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300"
          >
            <FiAlertCircle className="shrink-0 text-xl" />

            {error || updateError}

          </motion.div>
        )}

        {/* ================================== */}
        {/* SUCCESS MESSAGE */}
        {/* ================================== */}

        {success && (
          <motion.div
            initial={
              reduceMotion
                ? false
                : { opacity: 0, y: -8 }
            }
            animate={{ opacity: 1, y: 0 }}
            role="status"
            className="mb-5 flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-300"
          >
            <FiCheckCircle className="shrink-0 text-xl" />

            {success}

          </motion.div>
        )}

        {/* ================================== */}
        {/* ORDER TABLE */}
        {/* ================================== */}

        <motion.div
          initial={
            reduceMotion
              ? false
              : { opacity: 0, y: 15 }
          }
          animate={{ opacity: 1, y: 0 }}
          className={`${cardStyle} overflow-hidden`}
        >

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-teal-800/60 p-6">

            <h2 className="flex items-center gap-3 text-xl font-bold">
              <FiPackage className="text-teal-400" />
              Customer Orders
            </h2>

            {!loading && !error && (
              <span className="rounded-full bg-teal-400/10 px-4 py-2 text-sm text-teal-300">
                {totalOrders} Orders
              </span>
            )}

          </div>

          {/* LOADING */}

          {loading ? (
            <div className="p-16 text-center">

              <div className="mx-auto mb-5 h-10 w-10 rounded-full border-4 border-teal-800 border-t-teal-400 motion-safe:animate-spin" />

              <p className="text-teal-200/70">
                Loading orders...
              </p>

            </div>
          ) : orders.length === 0 ? (

            /* EMPTY STATE */

            <div className="p-16 text-center">

              <FiPackage className="mx-auto mb-5 text-5xl text-teal-500/50" />

              <h3 className="text-xl font-semibold text-white">
                {error ? "Orders Unavailable" : "No Orders Found"}
              </h3>

              <p className="mt-3 text-sm text-teal-200/60">
                {error
                  ? "Unable to display customer orders."
                  : "Try changing your search or selected status."}
              </p>

              {!error && (
                <button
                  onClick={() => {
                    setSearch("");
                    setFilter("All");
                    setPage(1);
                    setRefreshKey((previous) => previous + 1);
                  }}
                  className={`${secondaryButton} mt-5`}
                >
                  Clear Filters
                </button>
              )}

            </div>

          ) : (

            /* TABLE */

            <div className="overflow-x-auto">

              <table className="w-full min-w-[1250px] whitespace-nowrap text-left">

                <thead className="border-b border-teal-800 bg-[#08282d] text-sm text-teal-200/80">

                  <tr>
                    <th className="px-5 py-5">Order ID</th>
                    <th className="px-5 py-5">Customer</th>
                    <th className="px-5 py-5">Amount</th>
                    <th className="px-5 py-5">Payment Method</th>
                    <th className="px-5 py-5">Payment Status</th>
                    <th className="px-5 py-5">Order Status</th>
                    <th className="px-5 py-5">Created At</th>
                    <th className="px-5 py-5">Update Status</th>
                  </tr>

                </thead>

                <tbody>

                  {orders.map((order, index) => (

                    <motion.tr
                      key={order.id}
                      initial={
                        reduceMotion
                          ? false
                          : { opacity: 0 }
                      }
                      animate={{ opacity: 1 }}
                      transition={{
                        delay: reduceMotion
                          ? 0
                          : Math.min(index * 0.04, 0.4),
                      }}
                      className="border-b border-teal-800/40 transition-colors hover:bg-teal-800/20"
                    >

                      {/* ORDER ID */}

                      <td className="px-5 py-5 font-bold text-teal-300">
                        #{order.id}
                      </td>

                      {/* CUSTOMER */}

                      <td className="px-5 py-5">

                        <div className="flex items-center gap-3">

                          <div className="rounded-full bg-teal-400/10 p-2 text-teal-300">
                            <FiUser />
                          </div>

                          <span className="font-medium">
                            {order.username}
                          </span>

                        </div>

                      </td>

                      {/* AMOUNT */}

                      <td className="px-5 py-5 font-bold text-white">
                        ₹
                        {Number(order.total_amount).toLocaleString(
                          "en-IN",
                          {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          }
                        )}
                      </td>

                      {/* PAYMENT METHOD */}

                      <td className="px-5 py-5 text-sm text-teal-100/80">
                        {order.payment_method}
                      </td>

                      {/* PAYMENT BADGE */}

                      <td className="px-5 py-5">

                        <span
                          className={`inline-block rounded-full border px-3 py-1.5 text-xs font-semibold ${
                            order.payment_status === "Paid"
                              ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                              : "border-amber-500/20 bg-amber-500/10 text-amber-300"
                          }`}
                        >
                          {order.payment_status}
                        </span>

                      </td>

                      {/* ORDER STATUS */}

                      <td className="px-5 py-5">

                        <span
                          className={`inline-block rounded-full border px-3 py-1.5 text-xs font-semibold ${
                            statusColors[order.order_status] ||
                            "border-gray-500/20 bg-gray-500/10 text-gray-300"
                          }`}
                        >
                          {order.order_status}
                        </span>

                      </td>

                      {/* CREATED DATE */}

                      <td className="px-5 py-5 text-xs text-teal-200/60">

                        {new Date(order.created_at)
                          .toLocaleString("en-IN")}

                      </td>

                      {/* UPDATE STATUS */}

                      <td className="px-5 py-5">

                        {order.allowed_statuses?.length > 0 ? (

                          <div className="flex items-center gap-2">

                            <select
                              aria-label={`New status for order ${order.id}`}
                              value={
                                selectedStatuses[order.id] || ""
                              }
                              disabled={
                                updatingId !== null || loading
                              }
                              onChange={(e) =>
                                setSelectedStatuses((previous) => ({
                                  ...previous,
                                  [order.id]: e.target.value,
                                }))
                              }
                              className="rounded-lg border border-teal-700 bg-[#08282d] px-3 py-2.5 text-sm text-teal-100 outline-none focus:border-teal-400 disabled:opacity-50"
                              style={{ colorScheme: "dark" }}
                            >

                              <option value="">
                                Select status
                              </option>

                              {order.allowed_statuses.map((item) => (
                                <option key={item} value={item}>
                                  {item}
                                </option>
                              ))}

                            </select>

                            <motion.button
                              whileTap={
                                reduceMotion
                                  ? {}
                                  : { scale: 0.96 }
                              }
                              onClick={() => updateStatus(order)}
                              disabled={
                                !selectedStatuses[order.id] ||
                                updatingId !== null ||
                                loading
                              }
                              className="rounded-lg bg-teal-400 px-4 py-2.5 text-sm font-semibold text-teal-950 transition-colors hover:bg-teal-300 disabled:cursor-not-allowed disabled:opacity-40"
                            >

                              {updatingId === order.id
                                ? "Saving..."
                                : "Update"}

                            </motion.button>

                          </div>

                        ) : (

                          <span className="text-xs text-teal-200/50">

                            {order.payment_method === "Online Payment" &&
                            order.payment_status !== "Paid"
                              ? "Awaiting payment"
                              : "No updates available"}

                          </span>

                        )}

                      </td>

                    </motion.tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

        </motion.div>

        {/* ================================== */}
        {/* PAGINATION */}
        {/* ================================== */}

        <div className="mt-7 flex flex-wrap items-center justify-between gap-4">

          <button
            disabled={
              page === 1 ||
              loading ||
              updatingId !== null
            }
            onClick={() => {
              setLoading(true);
              setPage((previous) => previous - 1);
            }}
            className={secondaryButton}
          >
            <FiChevronLeft />

            Previous
          </button>

          <div className="rounded-xl border border-teal-800 bg-[#0b3639] px-5 py-3 text-sm text-teal-200">
            Page{" "}
            <span className="font-bold text-teal-300">
              {page}
            </span>
          </div>

          <button
            disabled={
              !hasNext ||
              loading ||
              updatingId !== null
            }
            onClick={() => {
              setLoading(true);
              setPage((previous) => previous + 1);
            }}
            className={secondaryButton}
          >
            Next

            <FiChevronRight />
          </button>

        </div>

      </div>

    </div>
  );
}

export default AdminOrders;