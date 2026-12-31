import {
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";

import {
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  motion,
  useReducedMotion,
} from "framer-motion";

import {
  FiActivity,
  FiArrowLeft,
  FiRefreshCw,
  FiCheckCircle,
  FiSettings,
  FiPackage,
  FiTruck,
  FiNavigation,
  FiHome,
  FiClock,
  FiCreditCard,
  FiMapPin,
  FiAlertCircle,
  FiXCircle,
} from "react-icons/fi";

import api from "../services/api";


// ==================================================
// TRACK ORDER STYLES
// ==================================================

const styles = `
  .mh-tracking {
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

  .mh-tracking::before {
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

  .mh-tracking-card {
    background: linear-gradient(
      135deg,
      rgba(13, 75, 75, 0.65),
      rgba(7, 45, 45, 0.85)
    );
    border: 1px solid rgba(45, 212, 191, 0.18);
    border-radius: 20px;
  }

  .mh-tracking-glow {
    position: fixed;
    width: 450px;
    height: 450px;
    background: rgba(20, 184, 166, 0.14);
    filter: blur(110px);
    border-radius: 50%;
    top: -120px;
    right: -100px;
    pointer-events: none;
    z-index: -1;
    animation: trackingFloat 10s ease-in-out infinite alternate;
  }

  .mh-tracking-logo {
    animation: trackingGlow 3s ease-in-out infinite;
  }

  .mh-current-stage {
    animation: trackingGlow 2s ease-in-out infinite;
  }

  .mh-progress-fill {
    background: linear-gradient(
      90deg,
      #0d9488,
      #2dd4bf,
      #67e8f9
    );
    background-size: 200% 100%;
    animation: trackingShine 3s linear infinite;
  }

  @keyframes trackingGlow {
    0%, 100% {
      box-shadow: 0 0 12px rgba(45, 212, 191, 0.25);
    }
    50% {
      box-shadow: 0 0 30px rgba(45, 212, 191, 0.65);
    }
  }

  @keyframes trackingFloat {
    from {
      transform: translate(0, 0);
    }
    to {
      transform: translate(-180px, 150px);
    }
  }

  @keyframes trackingShine {
    from {
      background-position: 0% 50%;
    }
    to {
      background-position: 200% 50%;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .mh-tracking *,
    .mh-tracking *::before {
      animation: none !important;
      transition: none !important;
    }
  }
`;


// ==================================================
// DELIVERY STAGES
// ==================================================

const stages = [

  {
    name: "Confirmed",
    icon: FiCheckCircle,
    description: "Your order has been confirmed.",
  },

  {
    name: "Processing",
    icon: FiSettings,
    description: "Your medicines are being prepared.",
  },

  {
    name: "Packed",
    icon: FiPackage,
    description: "Your medicines have been packed.",
  },

  {
    name: "Shipped",
    icon: FiTruck,
    description: "Your order has been dispatched.",
  },

  {
    name: "Out for Delivery",
    icon: FiNavigation,
    description: "Your order is on its way.",
  },

  {
    name: "Delivered",
    icon: FiHome,
    description: "Your order has been delivered.",
  },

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


const statusColors = {

  Pending: "bg-yellow-500/10 text-yellow-300",

  Confirmed: "bg-blue-500/10 text-blue-300",

  Processing: "bg-purple-500/10 text-purple-300",

  Packed: "bg-indigo-500/10 text-indigo-300",

  Shipped: "bg-cyan-500/10 text-cyan-300",

  "Out for Delivery": "bg-orange-500/10 text-orange-300",

  Delivered: "bg-green-500/10 text-green-300",

  Cancelled: "bg-red-500/10 text-red-300",

  "Awaiting Payment": "bg-yellow-500/10 text-yellow-300",

};


// ==================================================
// DELIVERY TIMELINE COMPONENT
// ==================================================

function DeliveryTimeline({ currentStage }) {

  const reduceMotion = useReducedMotion();


  return (

    <div className="mt-9">

      {stages.map((stage, index) => {

        const Icon = stage.icon;


        const completed =

          index < currentStage ||

          (
            currentStage === stages.length - 1 &&
            index === currentStage
          );


        const active =

          index === currentStage &&

          currentStage !== stages.length - 1;


        const reached = completed || active;


        return (

          <motion.div

            key={stage.name}

            initial={
              reduceMotion
                ? false
                : { opacity: 0, x: -15 }
            }

            animate={{ opacity: 1, x: 0 }}

            transition={{
              duration: reduceMotion ? 0 : 0.4,
              delay: reduceMotion ? 0 : index * 0.1,
            }}

            aria-current={active ? "step" : undefined}

            className="relative flex items-start gap-5 pb-9"

          >


            {/* TIMELINE CONNECTOR */}

            {index < stages.length - 1 && (

              <div

                aria-hidden="true"

                className={`
                  absolute left-[27px] top-14
                  w-0.5 bottom-0

                  ${
                    index < currentStage
                      ? "bg-teal-400"
                      : "bg-teal-900"
                  }
                `}

              />

            )}


            {/* STAGE ICON */}

            <div

              className={`
                relative z-10
                w-14 h-14 shrink-0
                rounded-2xl
                flex items-center justify-center
                border

                ${
                  active

                    ? "mh-current-stage bg-teal-400 border-teal-300 text-teal-950"

                    : completed

                      ? "bg-teal-500/20 border-teal-500/30 text-teal-300"

                      : "bg-teal-950 border-teal-800/60 text-teal-500"
                }
              `}

            >

              <Icon size={25} />

            </div>


            {/* STAGE DETAILS */}

            <div className="flex-1 pt-1">


              <div className="flex flex-wrap items-center gap-3">

                <h3

                  className={`
                    text-lg font-semibold

                    ${
                      reached
                        ? "text-teal-200"
                        : "text-teal-300/60"
                    }
                  `}

                >

                  {stage.name}

                </h3>


                {active && (

                  <span className="px-3 py-1 text-xs font-semibold rounded-full bg-teal-500/15 text-teal-300">

                    Current Stage

                  </span>

                )}


                {completed && (

                  <FiCheckCircle
                    size={16}
                    className="text-emerald-400"
                    aria-label="Completed"
                  />

                )}

              </div>


              <p

                className={`text-sm mt-2 ${
                  reached
                    ? "text-teal-100"
                    : "text-teal-300/60"
                }`}

              >

                {reached

                  ? stage.description

                  : "Not reached yet"}

              </p>

            </div>

          </motion.div>

        );

      })}

    </div>

  );

}


// ==================================================
// MAIN TRACK ORDER COMPONENT
// ==================================================

function TrackOrder() {

  const navigate = useNavigate();

  const { id } = useParams();

  const reduceMotion = useReducedMotion();


  const [order, setOrder] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");


  const requestSeq = useRef(0);


  const username = localStorage.getItem("username");

  const token = localStorage.getItem("token");


  // ==================================================
  // FETCH ORDER DETAILS
  // ==================================================

  const fetchOrder = useCallback(async () => {

    if (!username || !token) return;


    const requestId = ++requestSeq.current;


    try {

      setLoading(true);

      setError("");


      const response = await api.get(

        "order-history/",

        {

          params: {
            username,
          },

        }

      );


      if (!Array.isArray(response.data)) {

        throw new Error("Invalid order history response.");

      }


      if (requestSeq.current !== requestId) {

        return;

      }


      const selectedOrder = response.data.find(

        (item) => String(item.order_id) === String(id)

      );


      if (selectedOrder) {

        setOrder(selectedOrder);

      } else {

        setOrder(null);

        setError("Order not found.");

      }


    } catch (error) {

      if (requestSeq.current === requestId) {

        setOrder(null);

        setError("Unable to load order details.");

      }


    } finally {

      if (requestSeq.current === requestId) {

        setLoading(false);

      }

    }

  }, [id, username, token]);


  // ==================================================
  // INITIAL PAGE LOAD
  // ==================================================

  useEffect(() => {

    if (!username || !token) {

      navigate("/login", { replace: true });

      return;

    }


    void fetchOrder();


    return () => {

      requestSeq.current += 1;

    };

  }, [fetchOrder, navigate, username, token]);


  // ==================================================
  // CHECK ORDER STATUS
  // ==================================================

  const displayedOrder =

    order &&

    String(order.order_id) === String(id)

      ? order

      : null;


  const isCancelled =

    displayedOrder?.order_status === "Cancelled";


  const awaitingPayment =

    !isCancelled &&

    displayedOrder?.payment_method === "Online Payment" &&

    displayedOrder?.payment_status !== "Paid";


  const isDelivered =

    !awaitingPayment &&

    displayedOrder?.order_status === "Delivered";


  const currentStage =

    awaitingPayment || isCancelled

      ? -1

      : stages.findIndex(

          (stage) =>

            stage.name === displayedOrder?.order_status

        );


  const progress =

    ((currentStage + 1) / stages.length) * 100;


  const isPending =

    displayedOrder?.order_status === "Pending";


  const unknownStatus =

    currentStage === -1 &&

    !isPending &&

    !isCancelled &&

    !awaitingPayment;


  const displayStatus =

    isCancelled

      ? "Cancelled"

      : awaitingPayment

        ? "Awaiting Payment"

        : displayedOrder?.order_status || "Unknown";


  const estimatedDelivery =

    isCancelled

      ? "Cancelled"

      : awaitingPayment || isPending

        ? "Not scheduled"

        : isDelivered

          ? "Delivered"

          : unknownStatus

            ? "Unavailable"

            : "2–3 days (Demo estimate)";


  if (!username || !token) {

    return null;

  }


  // ==================================================
  // TRACK ORDER UI
  // ==================================================

  return (

    <div className="mh-tracking">

      <style>{styles}</style>


      <div

        className="mh-tracking-glow"

        aria-hidden="true"

      />


      {/* NAVIGATION BAR */}

      <header className="sticky top-0 z-30 bg-[#082f30]/95 backdrop-blur-xl border-b border-teal-800/50">

        <div className="max-w-6xl mx-auto px-5 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4">


          {/* MEDIHUB LOGO */}

          <button

            onClick={() => navigate("/user-dashboard")}

            className="flex items-center gap-3 text-left"

          >

            <div className="mh-tracking-logo bg-teal-400 text-teal-950 p-3 rounded-xl">

              <FiActivity size={25} />

            </div>


            <div>

              <h1 className="text-xl font-bold">

                MediHub

              </h1>

              <p className="text-xs text-teal-300">

                Healthcare & Pharmacy

              </p>

            </div>

          </button>


          {/* BACK BUTTON */}

          <button

            onClick={() => navigate("/order-history")}

            className="flex items-center gap-2 text-teal-200 hover:text-teal-300 transition"

          >

            <FiArrowLeft size={20} />

            Back to Orders

          </button>

        </div>

      </header>


      {/* MAIN CONTENT */}

      <main className="max-w-5xl mx-auto px-5 lg:px-8 py-10">


        {/* PAGE HEADER */}

        <motion.div

          initial={
            reduceMotion
              ? false
              : { opacity: 0, y: 20 }
          }

          animate={{ opacity: 1, y: 0 }}

          transition={{
            duration: reduceMotion ? 0 : 0.4,
          }}

          className="flex flex-wrap items-center justify-between gap-4 mb-8"

        >

          <div>

            <h1 className="text-3xl md:text-4xl font-bold flex items-center gap-3">

              <FiTruck className="text-teal-300" />

              Track Your Order

            </h1>


            <p className="text-teal-200 mt-2">

              Follow your order's delivery status.

            </p>

          </div>


          {/* REFRESH BUTTON */}

          <button

            onClick={fetchOrder}

            disabled={loading}

            className="flex items-center gap-2 bg-teal-900/70 border border-teal-700/50 px-5 py-3 rounded-xl text-teal-200 hover:bg-teal-800 transition disabled:opacity-50"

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


        {/* LOADING STATE */}

        {loading && !displayedOrder ? (

          <div

            role="status"

            className="mh-tracking-card flex flex-col items-center py-24"

          >

            <div className="mh-tracking-logo bg-teal-400 text-teal-950 p-5 rounded-2xl">

              <FiRefreshCw

                size={32}

                className="motion-safe:animate-spin"

              />

            </div>


            <p className="text-teal-200 mt-5">

              Loading order details...

            </p>

          </div>

        ) : error || !displayedOrder ? (

          <div className="mh-tracking-card text-center py-16 px-5">

            <FiAlertCircle

              size={45}

              className="text-red-300 mx-auto mb-5"

            />


            <h2 className="text-xl font-semibold">

              {error || "Order not found."}

            </h2>


            <div className="flex flex-wrap justify-center gap-4 mt-6">

              <button

                onClick={fetchOrder}

                className="bg-teal-400 text-teal-950 font-semibold rounded-xl px-6 py-3"

              >

                Try Again

              </button>


              <button

                onClick={() => navigate("/order-history")}

                className="border border-teal-600/50 text-teal-200 rounded-xl px-6 py-3"

              >

                Back to Orders

              </button>

            </div>

          </div>

        ) : (

          <div className="space-y-6">


            {/* ORDER DETAILS */}

            <motion.section

              initial={
                reduceMotion
                  ? false
                  : { opacity: 0, y: 25 }
              }

              animate={{ opacity: 1, y: 0 }}

              transition={{
                duration: reduceMotion ? 0 : 0.5,
              }}

              className="mh-tracking-card p-6 md:p-8"

            >


              <div className="flex flex-wrap justify-between items-center gap-3 mb-7">

                <div className="flex items-center gap-3">

                  <div className="bg-teal-500/15 text-teal-300 p-3 rounded-xl">

                    <FiPackage size={26} />

                  </div>


                  <h2 className="text-2xl font-bold">

                    Order #{displayedOrder.order_id}

                  </h2>

                </div>


                <span

                  className={`
                    rounded-full px-4 py-2
                    text-xs font-semibold
                    ${
                      statusColors[displayStatus] ||

                      "bg-gray-500/10 text-gray-300"
                    }
                  `}

                >

                  {displayStatus}

                </span>

              </div>


              {/* ORDER INFORMATION GRID */}

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">


                {/* TOTAL AMOUNT */}

                <div className="bg-teal-950/50 border border-teal-800/30 rounded-xl p-4">

                  <p className="text-sm text-teal-200">

                    Total Amount

                  </p>


                  <h3 className="text-2xl font-bold text-teal-300 mt-2">

                    {formatMoney(displayedOrder.total_amount)}

                  </h3>

                </div>


                {/* PAYMENT METHOD */}

                <div className="bg-teal-950/50 border border-teal-800/30 rounded-xl p-4">

                  <p className="text-teal-200 text-sm flex items-center gap-2">

                    <FiCreditCard />

                    Payment Method

                  </p>


                  <p className="font-semibold mt-3">

                    {displayedOrder.payment_method}

                  </p>

                </div>


                {/* PAYMENT STATUS */}

                <div className="bg-teal-950/50 border border-teal-800/30 rounded-xl p-4">

                  <p className="text-teal-200 text-sm">

                    Payment Status

                  </p>


                  <div

                    className={`mt-3 font-semibold flex items-center gap-2 ${
                      displayedOrder.payment_status === "Paid"

                        ? "text-emerald-300"

                        : displayedOrder.payment_status === "Failed"

                          ? "text-red-300"

                          : "text-yellow-300"
                    }`}

                  >

                    {displayedOrder.payment_status === "Paid" ? (

                      <FiCheckCircle />

                    ) : (

                      <FiClock />

                    )}

                    {displayedOrder.payment_status || "Unknown"}

                  </div>

                </div>


                {/* ESTIMATED DELIVERY */}

                <div className="bg-teal-950/50 border border-teal-800/30 rounded-xl p-4">

                  <p className="text-teal-200 text-sm flex items-center gap-2">

                    <FiClock />

                    Estimated Delivery

                  </p>


                  <p className="font-semibold mt-3">

                    {estimatedDelivery}

                  </p>

                </div>


                {/* DELIVERY ADDRESS */}

                <div className="bg-teal-950/50 border border-teal-800/30 rounded-xl p-4 md:col-span-2">

                  <p className="text-teal-200 text-sm flex items-center gap-2">

                    <FiMapPin />

                    Delivery Address

                  </p>


                  <p className="font-medium mt-3 whitespace-pre-wrap break-words">

                    {displayedOrder.address || "Address unavailable"}

                  </p>

                </div>

              </div>

            </motion.section>


            {/* DELIVERY PROGRESS CARD */}

            <motion.section

              initial={
                reduceMotion
                  ? false
                  : { opacity: 0, y: 25 }
              }

              animate={{ opacity: 1, y: 0 }}

              transition={{
                duration: reduceMotion ? 0 : 0.5,
                delay: reduceMotion ? 0 : 0.2,
              }}

              className="mh-tracking-card p-6 md:p-8"

            >

              <h2 className="text-2xl font-bold mb-6">

                Delivery Progress

              </h2>


              {/* CANCELLED ORDER */}

              {isCancelled ? (

                <div className="bg-red-500/10 border border-red-500/30 rounded-2xl text-center p-8">

                  <FiXCircle

                    size={48}

                    className="mx-auto text-red-300 mb-4"

                  />


                  <h3 className="text-xl font-bold text-red-300">

                    Order Cancelled

                  </h3>


                  <p className="mt-3 text-red-200">

                    This order has been cancelled.
                    Delivery is not scheduled.

                  </p>

                </div>

              ) : awaitingPayment ? (


                /* AWAITING PAYMENT */

                <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-2xl text-center p-8">

                  <motion.div

                    animate={
                      reduceMotion
                        ? { y: 0 }
                        : { y: [0, -8, 0] }
                    }

                    transition={{
                      duration: 2.5,
                      repeat: reduceMotion ? 0 : Infinity,
                    }}

                  >

                    <FiClock

                      size={45}

                      className="mx-auto text-yellow-300 mb-4"

                    />

                  </motion.div>


                  <h3 className="text-xl font-bold text-yellow-300">

                    Awaiting Payment

                  </h3>


                  <p className="mt-3 text-yellow-200">

                    Delivery tracking will begin after
                    successful payment.

                  </p>

                </div>

              ) : unknownStatus ? (

                <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-5 text-yellow-200">

                  Delivery progress is unavailable for
                  the current order status.

                </div>

              ) : (

                <>


                  {/* ANIMATED PROGRESS BAR */}

                  <div className="bg-teal-950/70 border border-teal-800/50 p-5 rounded-2xl">

                    <div className="flex justify-between items-center mb-4">

                      <span className="text-sm text-teal-200">

                        Delivery progress

                      </span>


                      <motion.span

                        key={progress}

                        initial={
                          reduceMotion
                            ? false
                            : { opacity: 0, scale: 0.8 }
                        }

                        animate={{ opacity: 1, scale: 1 }}

                        className="text-2xl font-bold text-teal-300"

                      >

                        {Math.round(progress)}%

                      </motion.span>

                    </div>


                    <div

                      role="progressbar"

                      aria-label="Delivery stage progress"

                      aria-valuemin={0}

                      aria-valuemax={100}

                      aria-valuenow={Math.round(progress)}

                      className="w-full bg-teal-900/60 rounded-full h-3 overflow-hidden"

                    >

                      <motion.div

                        initial={
                          reduceMotion
                            ? false
                            : { width: 0 }
                        }

                        animate={{
                          width: `${progress}%`,
                        }}

                        transition={{
                          duration: reduceMotion ? 0 : 1.2,
                          ease: "easeOut",
                        }}

                        className="mh-progress-fill h-full rounded-full"

                      />

                    </div>


                    <p className="text-xs text-teal-200 mt-3">

                      {currentStage + 1} of {stages.length} delivery stages reached

                    </p>

                  </div>


                  {/* PENDING CONFIRMATION */}

                  {isPending && (

                    <div className="mt-5 p-4 rounded-xl bg-yellow-500/10 text-yellow-300 border border-yellow-500/20">

                      Your order is awaiting confirmation.

                    </div>

                  )}


                  {/* DELIVERED SUCCESS MESSAGE */}

                  {isDelivered && (

                    <motion.div

                      initial={
                        reduceMotion
                          ? false
                          : { opacity: 0, scale: 0.95 }
                      }

                      animate={{ opacity: 1, scale: 1 }}

                      className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-5 mt-6 flex items-center gap-4"

                    >

                      <FiCheckCircle

                        size={32}

                        className="text-emerald-300 shrink-0"

                      />


                      <div>

                        <h3 className="font-bold text-emerald-300">

                          Successfully Delivered!

                        </h3>


                        <p className="text-sm text-emerald-200 mt-1">

                          Your order has been delivered.

                        </p>

                      </div>

                    </motion.div>

                  )}


                  {/* DELIVERY TIMELINE */}

                  <DeliveryTimeline

                    currentStage={currentStage}

                  />

                </>

              )}

            </motion.section>


            {/* BOTTOM NAVIGATION */}

            <button

              onClick={() => navigate("/order-history")}

              className="flex items-center justify-center gap-3 w-full border border-teal-700/50 text-teal-200 rounded-xl py-4 hover:bg-teal-900/50 transition"

            >

              <FiArrowLeft />

              Back to My Orders

            </button>

          </div>

        )}


        {/* FOOTER */}

        <footer className="text-center text-teal-300/70 text-sm py-6 mt-8">

          MediHub · Healthcare & Pharmacy Management

          <p className="text-xs mt-2">

            Development demo

          </p>

        </footer>

      </main>

    </div>

  );

}

export default TrackOrder;