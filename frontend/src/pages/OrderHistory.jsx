import {
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from "react";

import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "framer-motion";

import {
  FiActivity,
  FiPackage,
  FiArrowLeft,
  FiArrowRight,
  FiRefreshCw,
  FiSearch,
  FiCalendar,
  FiCreditCard,
  FiMapPin,
  FiTruck,
  FiShoppingBag,
  FiAlertCircle,
  FiClock,
  FiCheckCircle,
} from "react-icons/fi";

import api from "../services/api";


// ==================================================
// ORDER HISTORY STYLES
// ==================================================

const styles = `
  .mh-orders {
    min-height: 100vh;
    background: linear-gradient(
      135deg,
      #062e30,
      #052522,
      #071c28
    );
    color: #ecfdf5;
    position: relative;
    isolation: isolate;
  }

  .mh-orders::before {
    content: "";
    position: fixed;
    inset: 0;
    z-index: -1;
    pointer-events: none;
    background-image:
      linear-gradient(rgba(45, 212, 191, 0.025) 1px, transparent 1px),
      linear-gradient(90deg, rgba(45, 212, 191, 0.025) 1px, transparent 1px);
    background-size: 50px 50px;
  }

  .mh-order-card {
    background: linear-gradient(
      135deg,
      rgba(13, 75, 75, 0.65),
      rgba(7, 45, 45, 0.85)
    );
    border: 1px solid rgba(45, 212, 191, 0.18);
    border-radius: 20px;
    transition: border-color 0.3s, box-shadow 0.3s;
  }

  .mh-order-card:hover {
    border-color: rgba(45, 212, 191, 0.4);
    box-shadow: 0 8px 30px rgba(20, 184, 166, 0.08);
  }

  .mh-orders-glow {
    position: fixed;
    width: 450px;
    height: 450px;
    background: rgba(20, 184, 166, 0.13);
    filter: blur(120px);
    border-radius: 50%;
    top: -120px;
    right: -100px;
    pointer-events: none;
    z-index: -1;
    animation: ordersFloat 10s ease-in-out infinite alternate;
  }

  .mh-orders-logo {
    animation: ordersPulse 3s ease-in-out infinite;
  }

  .mh-track-button {
    background: linear-gradient(
      110deg,
      #14b8a6,
      #2dd4bf,
      #06b6d4
    );
    background-size: 200% 100%;
    animation: ordersShine 3s linear infinite;
  }

  .mh-track-button:disabled {
    background: #23494a;
    color: #accbc8;
    cursor: not-allowed;
    animation: none;
  }

  @keyframes ordersPulse {
    0%, 100% {
      box-shadow: 0 0 15px rgba(20, 184, 166, 0.2);
    }

    50% {
      box-shadow: 0 0 35px rgba(20, 184, 166, 0.5);
    }
  }

  @keyframes ordersFloat {
    from {
      transform: translate(0, 0);
    }

    to {
      transform: translate(-180px, 150px);
    }
  }

  @keyframes ordersShine {
    from {
      background-position: 0% 50%;
    }

    to {
      background-position: 200% 50%;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .mh-orders *,
    .mh-orders *::before {
      animation: none !important;
      transition: none !important;
    }
  }
`;


// ==================================================
// ORDER STATUS COLORS
// ==================================================

const orderStatusColors = {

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
    "bg-green-500/10 text-green-300 border-green-500/20",

  Cancelled:
    "bg-red-500/10 text-red-300 border-red-500/20",

};


const paymentStatusColors = {

  Paid:
    "bg-green-500/10 text-green-300 border-green-500/20",

  Pending:
    "bg-yellow-500/10 text-yellow-300 border-yellow-500/20",

  Failed:
    "bg-red-500/10 text-red-300 border-red-500/20",

  Refunded:
    "bg-blue-500/10 text-blue-300 border-blue-500/20",

};


const orderStatuses = [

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


// ==================================================
// HELPER FUNCTIONS
// ==================================================

function formatMoney(value) {

  if (value == null || !Number.isFinite(Number(value))) {

    return "—";

  }

  return Number(value).toLocaleString("en-IN", {

    style: "currency",

    currency: "INR",

    minimumFractionDigits: 2,

    maximumFractionDigits: 2,

  });

}


function formatDate(value) {

  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {

    return "Date unavailable";

  }

  return date.toLocaleString("en-IN", {

    day: "numeric",

    month: "short",

    year: "numeric",

    hour: "numeric",

    minute: "2-digit",

  });

}


// ==================================================
// STATUS BADGE
// ==================================================

function StatusBadge({ status, payment = false }) {

  const colors = payment

    ? paymentStatusColors

    : orderStatusColors;


  const color = colors[status] ||

    "bg-gray-500/10 text-gray-300 border-gray-500/20";


  return (

    <span

      className={`
        inline-flex items-center gap-2
        rounded-full px-3 py-1.5
        border text-xs font-semibold
        ${color}
      `}

    >

      <span

        className="w-1.5 h-1.5 rounded-full bg-current"

        aria-hidden="true"

      />

      {status || "Unknown"}

    </span>

  );

}


// ==================================================
// ORDER CARD COMPONENT
// ==================================================

function OrderCard({ order, index, onTrack }) {

  const reduceMotion = useReducedMotion();


  const awaitingPayment =

    order.payment_method === "Online Payment" &&

    order.payment_status !== "Paid";


  return (

    <motion.article

      layout={!reduceMotion}

      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: 30 }
      }

      animate={{ opacity: 1, y: 0 }}

      exit={{ opacity: 0 }}

      transition={{
        duration: reduceMotion ? 0 : 0.4,
        delay: reduceMotion
          ? 0
          : Math.min(index * 0.08, 0.4),
      }}

      className="mh-order-card overflow-hidden"

    >


      {/* ORDER HEADER */}

      <div className="p-5 md:p-6 border-b border-teal-700/30">

        <div className="flex flex-wrap justify-between items-start gap-4">


          {/* Order ID */}

          <div className="flex items-start gap-4">

            <div className="bg-teal-500/15 border border-teal-500/20 p-3 rounded-xl text-teal-300">

              <FiPackage size={25} />

            </div>


            <div>

              <h2 className="text-xl font-bold">

                Order #{order.order_id}

              </h2>


              <p className="flex items-center gap-2 text-teal-200 text-xs sm:text-sm mt-2">

                <FiCalendar />

                {formatDate(order.created_at)}

              </p>

            </div>

          </div>


          {/* Total Amount */}

          <div className="sm:text-right">

            <p className="text-2xl font-bold text-teal-300">

              {formatMoney(order.total_amount)}

            </p>


            <div className="mt-2">

              <StatusBadge

                status={order.payment_status}

                payment

              />

            </div>

          </div>

        </div>

      </div>


      {/* ORDER CONTENT */}

      <div className="p-5 md:p-6 space-y-6">


        {/* MEDICINES */}

        <div>

          <h3 className="font-semibold flex items-center gap-2 mb-4">

            <FiShoppingBag className="text-teal-300" />

            Medicines

          </h3>


          <div className="space-y-3">

            {Array.isArray(order.items) &&
              order.items.length > 0 ? (

              order.items.map((item, itemIndex) => (

                <div

                  key={item.id ?? itemIndex}

                  className="flex justify-between items-center gap-3 bg-teal-950/50 border border-teal-800/30 rounded-xl p-4"

                >


                  {/* Medicine Name */}

                  <div className="flex items-center gap-3 min-w-0">

                    <div className="bg-teal-500/10 rounded-xl p-3 text-teal-300 shrink-0">

                      <FiPackage size={20} />

                    </div>


                    <div className="min-w-0">

                      <p className="font-medium text-white break-words">

                        {item.medicine_name}

                      </p>


                      <p className="text-teal-200 text-sm mt-1">

                        Quantity: {item.quantity}

                      </p>

                    </div>

                  </div>


                  {/* Item Price */}

                  <p className="font-semibold text-teal-300 shrink-0">

                    {formatMoney(

                      Number(item.price) *

                      Number(item.quantity)

                    )}

                  </p>

                </div>

              ))

            ) : (

              <p className="text-sm text-teal-200">

                No medicine details available.

              </p>

            )}

          </div>

        </div>


        {/* ORDER DETAILS */}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">


          {/* Payment Method */}

          <div className="bg-teal-950/50 border border-teal-800/30 rounded-xl p-4">

            <div className="flex items-center gap-2 text-teal-300 text-sm">

              <FiCreditCard size={18} />

              Payment Method

            </div>

            <p className="font-semibold mt-3">

              {order.payment_method || "Unavailable"}

            </p>

          </div>


          {/* Delivery Status */}

          <div className="bg-teal-950/50 border border-teal-800/30 rounded-xl p-4">

            <div className="flex items-center gap-2 text-teal-300 text-sm">

              <FiTruck size={18} />

              Order Status

            </div>


            <div className="mt-3">

              <StatusBadge status={order.order_status} />

            </div>

          </div>

        </div>


        {/* DELIVERY ADDRESS */}

        <div className="bg-teal-950/50 border border-teal-800/30 rounded-xl p-4">

          <div className="flex items-center gap-2 text-teal-300 text-sm">

            <FiMapPin size={18} />

            Delivery Address

          </div>


          <p className="text-teal-100 mt-3 whitespace-pre-wrap break-words">

            {order.address || "Address unavailable"}

          </p>

        </div>


        {/* TRACK ORDER */}

        <motion.button

          whileHover={
            reduceMotion || awaitingPayment
              ? undefined
              : { scale: 1.01 }
          }

          whileTap={
            reduceMotion || awaitingPayment
              ? undefined
              : { scale: 0.98 }
          }

          onClick={() => onTrack(order.order_id)}

          disabled={awaitingPayment}

          className="mh-track-button w-full flex items-center justify-center gap-3 py-3.5 rounded-xl text-teal-950 font-semibold"

        >

          {awaitingPayment ? (

            <>

              <FiClock size={18} />

              Awaiting Successful Payment

            </>

          ) : (

            <>

              <FiTruck size={20} />

              Track Order

              <FiArrowRight size={18} />

            </>

          )}

        </motion.button>

      </div>

    </motion.article>

  );

}


// ==================================================
// EMPTY ORDER HISTORY
// ==================================================

function EmptyOrders({ onBrowse }) {

  const reduceMotion = useReducedMotion();

  return (

    <motion.div

      initial={
        reduceMotion
          ? false
          : { opacity: 0, scale: 0.95 }
      }

      animate={{ opacity: 1, scale: 1 }}

      className="mh-order-card py-16 px-6 text-center"

    >

      <motion.div

        animate={
          reduceMotion
            ? { y: 0 }
            : { y: [0, -10, 0] }
        }

        transition={{
          duration: 3,
          repeat: reduceMotion ? 0 : Infinity,
          ease: "easeInOut",
        }}

        className="mx-auto rounded-3xl w-24 h-24 flex items-center justify-center bg-teal-500/10 border border-teal-500/20 text-teal-300"

      >

        <FiPackage size={42} />

      </motion.div>


      <h2 className="text-2xl font-bold mt-6">

        No Orders Yet

      </h2>


      <p className="text-teal-200 mt-3">

        Your orders will appear here once you place them.

      </p>


      <button

        onClick={onBrowse}

        className="mt-6 bg-teal-400 text-teal-950 font-semibold px-6 py-3 rounded-xl inline-flex items-center gap-2 hover:bg-teal-300 transition"

      >

        Browse Medicines

        <FiArrowRight />

      </button>

    </motion.div>

  );

}


// ==================================================
// MAIN ORDER HISTORY COMPONENT
// ==================================================

function OrderHistory() {

  const navigate = useNavigate();

  const reduceMotion = useReducedMotion();


  const username = localStorage.getItem("username");

  const token = localStorage.getItem("token");


  const [orders, setOrders] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");


  const [search, setSearch] = useState("");

  const [selectedStatus, setSelectedStatus] =
    useState("All");


  const requestSeq = useRef(0);


  // ==================================================
  // FETCH ORDER HISTORY
  // ==================================================

  const fetchOrders = useCallback(async () => {

    if (!username || !token) return;


    const requestId = ++requestSeq.current;


    try {

      setLoading(true);

      setError("");


      const response = await api.get(

        `order-history/?username=${encodeURIComponent(username)}`

      );


      if (!Array.isArray(response.data)) {

        throw new Error("Unexpected order history response.");

      }


      if (requestSeq.current !== requestId) return;


      setOrders(response.data);


    } catch (error) {

      if (requestSeq.current !== requestId) return;


      const data = error.response?.data;


      const message =

        typeof data?.error === "string"

          ? data.error

          : typeof data?.detail === "string"

            ? data.detail

            : "Unable to load order history.";


      setError(message);

      toast.error(message);


    } finally {

      if (requestSeq.current === requestId) {

        setLoading(false);

      }

    }

  }, [username, token]);


  // ==================================================
  // INITIAL PAGE LOAD
  // ==================================================

  useEffect(() => {

    if (!username || !token) {

      navigate("/login", { replace: true });

      return;

    }


    void fetchOrders();


    return () => {

      requestSeq.current += 1;

    };

  }, [username, token, navigate, fetchOrders]);


  // ==================================================
  // SEARCH AND FILTER ORDERS
  // ==================================================

  const filteredOrders = useMemo(() => {

    const searchTerm = search.toLowerCase().trim();


    return orders.filter((order) => {


      const matchesOrderId =

        String(order.order_id)

          .toLowerCase()

          .includes(searchTerm.replace(/^#/, ""));


      const matchesMedicine =

        Array.isArray(order.items) &&

        order.items.some((item) =>

          String(item.medicine_name || "")

            .toLowerCase()

            .includes(searchTerm)

        );


      const matchesSearch =

        !searchTerm ||

        matchesOrderId ||

        matchesMedicine;


      const matchesStatus =

        selectedStatus === "All" ||

        order.order_status === selectedStatus;


      return matchesSearch && matchesStatus;

    });

  }, [orders, search, selectedStatus]);


  // ==================================================
  // ORDER STATISTICS
  // ==================================================

  const deliveredOrders = orders.filter(

    (order) => order.order_status === "Delivered"

  ).length;


  const activeStatuses = [

    "Confirmed",

    "Processing",

    "Packed",

    "Shipped",

    "Out for Delivery",

  ];


  const activeOrders = orders.filter(

    (order) =>

      activeStatuses.includes(order.order_status) &&

      (

        order.payment_method !== "Online Payment" ||

        order.payment_status === "Paid"

      )

  ).length;


  if (!username || !token) {

    return null;

  }


  // ==================================================
  // ORDER HISTORY UI
  // ==================================================

  return (

    <div className="mh-orders">

      <style>{styles}</style>


      <div

        className="mh-orders-glow"

        aria-hidden="true"

      />


      {/* NAVIGATION BAR */}

      <header className="sticky top-0 z-30 bg-[#082f30]/95 backdrop-blur-xl border-b border-teal-800/50">

        <div className="max-w-7xl mx-auto px-5 lg:px-8 py-4 flex flex-wrap justify-between items-center gap-4">


          {/* MEDIHUB LOGO */}

          <button

            onClick={() => navigate("/user-dashboard")}

            className="flex items-center gap-3 text-left"

          >

            <div className="mh-orders-logo bg-teal-400 text-teal-950 rounded-xl p-3">

              <FiActivity size={25} />

            </div>


            <div>

              <h1 className="font-bold text-xl">

                MediHub

              </h1>


              <p className="text-teal-300 text-xs">

                Healthcare & Pharmacy

              </p>

            </div>

          </button>


          <button

            onClick={() => navigate("/user-dashboard")}

            className="flex items-center gap-2 text-teal-200 hover:text-teal-300 font-medium"

          >

            <FiArrowLeft size={19} />

            Back to Dashboard

          </button>

        </div>

      </header>


      {/* MAIN CONTENT */}

      <main className="max-w-6xl mx-auto px-5 lg:px-8 py-10">


        {/* PAGE HEADING */}

        <motion.div

          initial={
            reduceMotion
              ? false
              : { opacity: 0, y: 20 }
          }

          animate={{ opacity: 1, y: 0 }}

          className="flex flex-wrap justify-between items-center gap-4 mb-8"

        >

          <div>

            <h1 className="text-3xl md:text-4xl font-bold flex items-center gap-3">

              <FiShoppingBag className="text-teal-300" />

              My Orders

            </h1>


            <p className="text-teal-200 mt-2">

              Order history for {username}

            </p>

          </div>


          {/* REFRESH BUTTON */}

          <button

            onClick={fetchOrders}

            disabled={loading}

            className="flex items-center gap-2 bg-teal-900/70 border border-teal-700/50 rounded-xl px-5 py-3 text-teal-200 hover:bg-teal-800 transition disabled:opacity-50"

          >

            <FiRefreshCw

              className={
                loading
                  ? "motion-safe:animate-spin"
                  : ""
              }

            />

            {loading ? "Refreshing..." : "Refresh"}

          </button>

        </motion.div>


        {/* ERROR MESSAGE */}

        {error && (

          <div

            role="alert"

            className="mb-6 rounded-xl bg-red-500/10 border border-red-500/30 p-4 text-red-300 flex items-start gap-3"

          >

            <FiAlertCircle className="shrink-0 mt-1" />

            <div>

              <p>{error}</p>

              {orders.length > 0 && (

                <p className="text-sm mt-1">

                  Showing previously loaded orders.

                </p>

              )}

            </div>

          </div>

        )}


        {/* ORDER STATISTICS */}

        {orders.length > 0 && (

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">

            {[

              {
                label: "Total Orders",
                value: orders.length,
                icon: FiPackage,
                color: "text-teal-300",
              },

              {
                label: "Active Orders",
                value: activeOrders,
                icon: FiTruck,
                color: "text-cyan-300",
              },

              {
                label: "Delivered Orders",
                value: deliveredOrders,
                icon: FiCheckCircle,
                color: "text-green-300",
              },

            ].map((stat, index) => {

              const Icon = stat.icon;


              return (

                <motion.div

                  key={stat.label}

                  initial={
                    reduceMotion
                      ? false
                      : { opacity: 0, y: 25 }
                  }

                  animate={{ opacity: 1, y: 0 }}

                  transition={{
                    duration: reduceMotion ? 0 : 0.4,
                    delay: reduceMotion ? 0 : index * 0.1,
                  }}

                  className="mh-order-card p-5"

                >

                  <div className="flex items-center justify-between">

                    <p className="text-teal-200 text-sm">

                      {stat.label}

                    </p>


                    <div className={`bg-teal-500/10 p-3 rounded-xl ${stat.color}`}>

                      <Icon size={23} />

                    </div>

                  </div>


                  <h2 className={`text-3xl font-bold mt-3 ${stat.color}`}>

                    {stat.value}

                  </h2>

                </motion.div>

              );

            })}

          </div>

        )}


        {/* SEARCH AND FILTER */}

        {orders.length > 0 && (

          <div className="mh-order-card p-4 md:p-5 mb-6">

            <div className="flex flex-col md:flex-row gap-4">


              {/* SEARCH BOX */}

              <div className="relative flex-1">

                <FiSearch

                  className="absolute left-4 top-4 text-teal-400"

                  size={19}

                />


                <input

                  type="search"

                  aria-label="Search orders"

                  placeholder="Search order ID or medicine..."

                  value={search}

                  onChange={(e) =>
                    setSearch(e.target.value)
                  }

                  className="w-full bg-teal-950/60 border border-teal-700/50 rounded-xl py-3.5 pl-12 pr-4 outline-none focus:border-teal-400 text-white placeholder:text-teal-300/70"

                />

              </div>


              {/* STATUS FILTER */}

              <select

                aria-label="Filter orders by status"

                value={selectedStatus}

                onChange={(e) =>
                  setSelectedStatus(e.target.value)
                }

                className="bg-teal-950 border border-teal-700/50 text-teal-100 rounded-xl px-4 py-3 outline-none focus:border-teal-400"

              >

                {orderStatuses.map((status) => (

                  <option

                    key={status}

                    value={status}

                  >

                    {status === "All"
                      ? "All Order Statuses"
                      : status}

                  </option>

                ))}

              </select>


              {/* CLEAR FILTERS */}

              <button

                onClick={() => {

                  setSearch("");

                  setSelectedStatus("All");

                }}

                className="text-teal-300 border border-teal-700/50 rounded-xl px-5 py-3 hover:bg-teal-800 transition"

              >

                Clear Filters

              </button>

            </div>


            <p className="text-sm text-teal-200 mt-4">

              Showing {filteredOrders.length} of {orders.length} orders

            </p>

          </div>

        )}


        {/* INITIAL LOADING */}

        {loading && orders.length === 0 && (

          <div

            role="status"

            className="mh-order-card flex flex-col items-center justify-center py-24"

          >

            <div className="mh-orders-logo bg-teal-400 text-teal-950 p-5 rounded-2xl">

              <FiRefreshCw

                size={30}

                className="motion-safe:animate-spin"

              />

            </div>


            <p className="text-teal-200 mt-5">

              Loading your orders...

            </p>

          </div>

        )}


        {/* FAILED TO LOAD */}

        {!loading && error && orders.length === 0 && (

          <div className="mh-order-card text-center py-14">

            <FiAlertCircle

              size={36}

              className="mx-auto text-red-300 mb-4"

            />


            <h2 className="text-xl font-bold">

              Unable to Load Orders

            </h2>


            <button

              onClick={fetchOrders}

              className="mt-5 bg-teal-400 text-teal-950 rounded-xl font-semibold px-6 py-3"

            >

              Try Again

            </button>

          </div>

        )}


        {/* EMPTY ORDER HISTORY */}

        {!loading && !error && orders.length === 0 && (

          <EmptyOrders

            onBrowse={() =>
              navigate("/user-dashboard")
            }

          />

        )}


        {/* NO MATCHING SEARCH RESULTS */}

        {orders.length > 0 &&

          filteredOrders.length === 0 && (

            <div className="mh-order-card py-14 text-center">

              <FiSearch

                size={35}

                className="mx-auto text-teal-300 mb-4"

              />


              <h2 className="font-bold text-xl">

                No Matching Orders

              </h2>


              <p className="text-teal-200 mt-2">

                Try another search or change the order status.

              </p>

            </div>

          )}


        {/* ORDER CARDS */}

        <div className="space-y-6">

          <AnimatePresence>

            {filteredOrders.map((order, index) => (

              <OrderCard

                key={order.order_id}

                order={order}

                index={index}

                onTrack={(orderId) =>
                  navigate(`/track-order/${orderId}`)
                }

              />

            ))}

          </AnimatePresence>

        </div>


        {/* FOOTER */}

        <footer className="text-center text-sm text-teal-300/70 mt-12 py-5">

          MediHub · Healthcare & Pharmacy Management

          <p className="text-xs mt-2">

            Development demo

          </p>

        </footer>

      </main>

    </div>

  );

}

export default OrderHistory;