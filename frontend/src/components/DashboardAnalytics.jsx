import { useState, useEffect } from "react";

import {
  motion,
  animate,
  useReducedMotion,
} from "framer-motion";

import {
  FiBarChart2,
  FiCreditCard,
  FiPackage,
  FiUsers,
  FiRefreshCw,
  FiAlertTriangle,
  FiAlertCircle,
  FiCheckCircle,
  FiCalendar,
  FiClock,
} from "react-icons/fi";

import api from "../services/api";

// ==========================================
// REUSABLE STYLES
// ==========================================

const cardStyle =
  "rounded-2xl border border-teal-800/60 bg-[#0b3639] shadow-lg";

// ==========================================
// ORDER STATUS COLORS
// ==========================================

const statusColors = {
  Pending: "#fbbf24",
  Confirmed: "#60a5fa",
  Processing: "#a78bfa",
  Packed: "#818cf8",
  Shipped: "#22d3ee",
  "Out for Delivery": "#fb923c",
  Delivered: "#34d399",
  Cancelled: "#f87171",
};

// ==========================================
// ANIMATED COUNTER
// ==========================================

function AnimatedCounter({ value, currency = false }) {
  const reduceMotion = useReducedMotion();

  const target = Number(value);

  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    if (
      value === null ||
      value === undefined ||
      value === "" ||
      !Number.isFinite(target)
    ) {
      return;
    }

    if (reduceMotion) {
      setDisplayValue(target);
      return;
    }

    const controls = animate(0, target, {
      duration: 0.8,
      ease: "easeOut",

      onUpdate: (latest) => {
        setDisplayValue(latest);
      },
    });

    return () => controls.stop();

  }, [target, value, reduceMotion]);

  if (
    value === null ||
    value === undefined ||
    value === "" ||
    !Number.isFinite(target)
  ) {
    return "—";
  }

  return (
    <>
      {currency && "₹"}

      {displayValue.toLocaleString("en-IN", {
        minimumFractionDigits: currency ? 2 : 0,
        maximumFractionDigits: currency ? 2 : 0,
      })}
    </>
  );
}

// ==========================================
// SUMMARY CARD
// ==========================================

function AnalyticsCard({
  title,
  value,
  icon: Icon,
  color,
  description,
  currency = false,
  index,
}) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: 20 }
      }
      animate={{ opacity: 1, y: 0 }}
      whileHover={
        reduceMotion ? {} : { y: -4 }
      }
      transition={{
        duration: reduceMotion ? 0 : 0.4,
        delay: reduceMotion ? 0 : index * 0.1,
      }}
      className={`${cardStyle} relative overflow-hidden p-6`}
    >

      {/* Background Decoration */}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-teal-500/5 blur-2xl"
      />

      <div className="relative">

        <div className="flex items-center justify-between gap-3">

          <p className="text-sm font-medium text-teal-200/80">
            {title}
          </p>

          <div className={`rounded-xl p-3 ${color}`}>

            <Icon size={23} />

          </div>

        </div>

        <h3 className="mt-5 break-words text-3xl font-bold text-white xl:text-4xl">

          <AnimatedCounter
            value={value}
            currency={currency}
          />

        </h3>

        {description && (

          <p className="mt-3 text-xs text-teal-200/50">

            {description}

          </p>

        )}

      </div>

    </motion.div>
  );
}

// ==========================================
// EXPIRY ALERT COMPONENT
// ==========================================

function ExpiryAlert({
  title,
  count,
  medicines,
  expired = false,
}) {
  const reduceMotion = useReducedMotion();

  const Icon = expired
    ? FiAlertCircle
    : FiAlertTriangle;

  const theme = expired
    ? {
        container:
          "border-red-500/20 bg-red-500/[0.06]",

        icon:
          "bg-red-500/10 text-red-300",

        text:
          "text-red-300",

        divider:
          "border-red-500/10",
      }
    : {
        container:
          "border-amber-500/20 bg-amber-500/[0.06]",

        icon:
          "bg-amber-500/10 text-amber-300",

        text:
          "text-amber-300",

        divider:
          "border-amber-500/10",
      };

  return (
    <div
      className={`rounded-xl border p-4 ${theme.container}`}
    >

      {/* ALERT HEADER */}

      <div className="mb-4 flex items-center justify-between gap-3">

        <div className="flex items-center gap-3">

          <div className={`rounded-lg p-2.5 ${theme.icon}`}>

            <Icon size={20} />

          </div>

          <h4 className={`text-sm font-semibold ${theme.text}`}>

            {title}

          </h4>

        </div>

        <span
          className={`rounded-full px-3 py-1 text-sm font-bold ${theme.icon}`}
        >

          {count}

        </span>

      </div>

      {/* EMPTY STATE */}

      {medicines.length === 0 ? (

        <div className="flex items-center gap-2 rounded-lg bg-teal-950/20 p-3 text-sm text-teal-200/70">

          <FiCheckCircle
            size={17}
            className="shrink-0 text-emerald-300"
          />

          {expired
            ? "No expired medicines found."
            : "No medicines expiring within 30 days."}

        </div>

      ) : (

        /* MEDICINE LIST */

        <div className="max-h-72 space-y-1 overflow-y-auto">

          {medicines.map((medicine, index) => (

            <motion.div
              key={medicine.id}
              initial={
                reduceMotion
                  ? false
                  : { opacity: 0, x: 8 }
              }
              animate={{ opacity: 1, x: 0 }}
              transition={{
                duration: reduceMotion ? 0 : 0.2,
                delay: reduceMotion
                  ? 0
                  : Math.min(index * 0.04, 0.3),
              }}
              className={`flex flex-wrap items-center justify-between gap-3 border-b py-3 last:border-b-0 ${theme.divider}`}
            >

              <div className="flex items-center gap-3">

                <div className={`rounded-lg p-2 ${theme.icon}`}>

                  <FiPackage size={17} />

                </div>

                <div>

                  <p className="break-words text-sm font-medium text-teal-50">

                    {medicine.name}

                  </p>

                  <p className="mt-1 text-xs text-teal-200/60">

                    Stock: {medicine.stock}

                  </p>

                </div>

              </div>

              <div
                className={`flex items-center gap-2 text-xs font-medium ${theme.text}`}
              >

                <FiCalendar />

                {medicine.expiry_date}

              </div>

            </motion.div>

          ))}

        </div>

      )}

      {Number(count) > medicines.length && (

        <p className="mt-3 text-xs text-teal-200/50">

          Showing {medicines.length} of {count} medicines.

        </p>

      )}

    </div>
  );
}

// ==========================================
// DASHBOARD ANALYTICS
// ==========================================

function DashboardAnalytics() {
  const reduceMotion = useReducedMotion();

  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  // ==========================================
  // FETCH ANALYTICS
  // ==========================================

  useEffect(() => {
    let active = true;

    const controller = new AbortController();

    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get(
          "admin-analytics/",
          {
            signal: controller.signal,
          }
        );

        if (!active) return;

        const data = response.data;

        // Verify the expected analytics response.

        if (
          !data ||
          !Array.isArray(data.order_status) ||
          !Array.isArray(data.expiring_medicines) ||
          !Array.isArray(data.expired_medicines)
        ) {
          throw new Error("Invalid analytics response.");
        }

        setAnalytics(data);

      } catch {

        if (active) {
          setAnalytics(null);
          setError("Unable to load analytics.");
        }

      } finally {

        if (active) {
          setLoading(false);
        }

      }
    };

    fetchAnalytics();

    return () => {
      active = false;
      controller.abort();
    };

  }, [refreshKey]);

  // ==========================================
  // REFRESH
  // ==========================================

  const refreshAnalytics = () => {
    setRefreshKey(
      (previous) => previous + 1
    );
  };

  // ==========================================
  // LOADING STATE
  // ==========================================

  if (loading) {
    return (
      <section className="mb-8">

        <h2 className="mb-5 text-2xl font-bold text-teal-50">
          Business Analytics
        </h2>

        <div className="mb-6 grid grid-cols-1 gap-5 md:grid-cols-3">

          {[1, 2, 3].map((item) => (

            <div
              key={item}
              className={`${cardStyle} p-6 motion-safe:animate-pulse`}
            >

              <div className="mb-5 flex justify-between">

                <div className="h-4 w-32 rounded bg-teal-700/40" />

                <div className="h-11 w-11 rounded-xl bg-teal-700/30" />

              </div>

              <div className="h-8 w-28 rounded bg-teal-700/40" />

              <div className="mt-4 h-3 w-36 rounded bg-teal-700/20" />

            </div>

          ))}

        </div>

        <div className={`${cardStyle} p-8 text-center`}>

          <div className="mx-auto mb-4 h-9 w-9 rounded-full border-4 border-teal-800 border-t-teal-400 motion-safe:animate-spin" />

          <p
            role="status"
            className="text-sm text-teal-200/60"
          >
            Loading business analytics...
          </p>

        </div>

      </section>
    );
  }

  // ==========================================
  // ERROR STATE
  // ==========================================

  if (error || !analytics) {
    return (
      <div className="mb-8 rounded-2xl border border-red-500/20 bg-red-500/10 p-6">

        <div className="flex items-center gap-3 text-red-300">

          <FiAlertCircle size={24} />

          <p role="alert" className="font-semibold">

            {error || "Analytics unavailable."}

          </p>

        </div>

        <button
          onClick={refreshAnalytics}
          className="mt-4 flex items-center gap-2 rounded-xl border border-red-500/30 px-4 py-2 text-sm text-red-200 transition-colors hover:bg-red-500/10"
        >

          <FiRefreshCw />

          Retry

        </button>

      </div>
    );
  }

  // ==========================================
  // SUMMARY CARDS DATA
  // ==========================================

  const summaryCards = [
    {
      title: "Paid Order Value",
      value: analytics.paid_revenue,
      icon: FiCreditCard,
      color: "bg-emerald-500/10 text-emerald-300",
      description: "Paid, non-cancelled orders",
      currency: true,
    },
    {
      title: "Total Orders",
      value: analytics.total_orders,
      icon: FiPackage,
      color: "bg-sky-500/10 text-sky-300",
      description: "All recorded orders",
    },
    {
      title: "Total Customers",
      value: analytics.total_customers,
      icon: FiUsers,
      color: "bg-purple-500/10 text-purple-300",
    },
  ];

  const totalOrders = Number(analytics.total_orders);

  // ==========================================
  // MAIN UI
  // ==========================================

  return (

    <section className="mb-8 text-teal-50">

      {/* ================================== */}
      {/* HEADER */}
      {/* ================================== */}

      <motion.div
        initial={
          reduceMotion
            ? false
            : { opacity: 0, y: 10 }
        }
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 flex flex-wrap items-center justify-between gap-4"
      >

        <div className="flex items-center gap-3">

          <div className="rounded-xl bg-teal-400/10 p-3 text-teal-300">

            <FiBarChart2 size={24} />

          </div>

          <div>

            <h2 className="text-2xl font-bold">
              Business Analytics
            </h2>

            <p className="mt-1 text-xs text-teal-200/60">
              Orders, payments and inventory insights
            </p>

          </div>

        </div>

        <motion.button
          whileTap={
            reduceMotion ? {} : { scale: 0.96 }
          }
          onClick={refreshAnalytics}
          className="flex items-center gap-2 rounded-xl border border-teal-700 bg-teal-900/30 px-4 py-2.5 text-sm font-medium text-teal-200 transition-colors hover:bg-teal-800/50 hover:text-white"
        >

          <FiRefreshCw />

          Refresh

        </motion.button>

      </motion.div>

      {/* ================================== */}
      {/* SUMMARY CARDS */}
      {/* ================================== */}

      <div className="mb-6 grid grid-cols-1 gap-5 md:grid-cols-3">

        {summaryCards.map((item, index) => (

          <AnalyticsCard
            key={item.title}
            {...item}
            index={index}
          />

        ))}

      </div>

      {/* ================================== */}
      {/* DISTRIBUTION AND EXPIRY ALERTS */}
      {/* ================================== */}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">

        {/* ================================== */}
        {/* ORDER STATUS DISTRIBUTION */}
        {/* ================================== */}

        <motion.div
          initial={
            reduceMotion
              ? false
              : { opacity: 0, y: 20 }
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: reduceMotion ? 0 : 0.4,
            delay: reduceMotion ? 0 : 0.15,
          }}
          className={`${cardStyle} p-6`}
        >

          <div className="mb-7 flex items-center gap-3">

            <div className="rounded-xl bg-sky-500/10 p-3 text-sky-300">

              <FiBarChart2 size={23} />

            </div>

            <div>

              <h3 className="text-xl font-bold">
                Order Status Distribution
              </h3>

              <p className="mt-1 text-xs text-teal-200/50">
                Breakdown of all order statuses
              </p>

            </div>

          </div>

          {analytics.order_status.length === 0 ? (

            <div className="py-8 text-center">

              <FiPackage className="mx-auto mb-3 text-4xl text-teal-400/40" />

              <p className="text-sm text-teal-200/60">
                No order status data available.
              </p>

            </div>

          ) : (

            <div className="space-y-6">

              {analytics.order_status.map((item, index) => {

                const count = Number(item.count);

                const validCount =
                  Number.isFinite(count) && count >= 0;

                const validTotal =
                  Number.isFinite(totalOrders) &&
                  totalOrders > 0;

                const percentage =
                  validCount && validTotal
                    ? (count / totalOrders) * 100
                    : 0;

                const barWidth = Math.min(
                  100,
                  Math.max(0, percentage)
                );

                const color =
                  statusColors[item.status] ||
                  "#2dd4bf";

                return (

                  <div key={item.status}>

                    <div className="mb-3 flex items-center justify-between gap-3">

                      <div className="flex items-center gap-3">

                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{
                            backgroundColor: color,
                          }}
                        />

                        <span className="text-sm font-medium text-teal-100/90">

                          {item.status}

                        </span>

                      </div>

                      <div className="flex items-center gap-3">

                        <span className="text-xs text-teal-200/50">

                          {validCount && (
                            validTotal ||
                            (totalOrders === 0 && count === 0)
                          )
                            ? `${percentage.toFixed(1)}%`
                            : "—"}

                        </span>

                        <span className="min-w-6 text-right text-sm font-bold text-white">

                          {item.count}

                        </span>

                      </div>

                    </div>

                    {/* ANIMATED PROGRESS BAR */}

                    <div
                      aria-hidden="true"
                      className="h-2.5 overflow-hidden rounded-full bg-[#06272d]"
                    >

                      <motion.div
                        initial={
                          reduceMotion
                            ? false
                            : { width: 0 }
                        }
                        animate={{
                          width: `${barWidth}%`,
                        }}
                        transition={{
                          duration: reduceMotion ? 0 : 0.9,
                          delay: reduceMotion
                            ? 0
                            : Math.min(index * 0.07, 0.5),
                          ease: "easeOut",
                        }}
                        className="h-full rounded-full"
                        style={{
                          backgroundColor: color,
                          boxShadow: `0 0 12px ${color}35`,
                        }}
                      />

                    </div>

                  </div>

                );
              })}

            </div>

          )}

          {/* TOTAL ORDERS */}

          <div className="mt-7 flex items-center justify-between rounded-xl border border-teal-800 bg-[#08282d] p-4">

            <span className="text-sm text-teal-200/70">
              Total Orders
            </span>

            <span className="text-xl font-bold text-teal-300">

              {analytics.total_orders}

            </span>

          </div>

        </motion.div>

        {/* ================================== */}
        {/* MEDICINE EXPIRY ALERTS */}
        {/* ================================== */}

        <motion.div
          initial={
            reduceMotion
              ? false
              : { opacity: 0, y: 20 }
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: reduceMotion ? 0 : 0.4,
            delay: reduceMotion ? 0 : 0.25,
          }}
          className={`${cardStyle} p-6`}
        >

          <div className="mb-6 flex items-center gap-3">

            <div className="rounded-xl bg-amber-500/10 p-3 text-amber-300">

              <FiClock size={23} />

            </div>

            <div>

              <h3 className="text-xl font-bold">
                Medicine Expiry Alerts
              </h3>

              <p className="mt-1 text-xs text-teal-200/50">
                Monitor product expiry dates
              </p>

            </div>

          </div>

          <div className="space-y-5">

            {/* EXPIRING SOON */}

            <ExpiryAlert
              title="Expiring within 30 days"
              count={analytics.expiring_count}
              medicines={analytics.expiring_medicines}
            />

            {/* EXPIRED MEDICINES */}

            <ExpiryAlert
              title="Expired Medicines"
              count={analytics.expired_count}
              medicines={analytics.expired_medicines}
              expired={true}
            />

          </div>

        </motion.div>

      </div>

    </section>
  );
}

export default DashboardAnalytics;