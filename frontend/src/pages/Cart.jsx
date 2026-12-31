import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "framer-motion";

import {
  FiActivity,
  FiShoppingCart,
  FiArrowLeft,
  FiArrowRight,
  FiRefreshCw,
  FiMinus,
  FiPlus,
  FiTrash2,
  FiImage,
  FiAlertCircle,
  FiCheckCircle,
  FiFileText,
} from "react-icons/fi";

import api from "../services/api";


// ==================================================
// CART STYLES
// ==================================================

const styles = `
  .mh-cart {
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

  .mh-cart::before {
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

  .mh-cart-glow {
    position: fixed;
    width: 450px;
    height: 450px;
    background: rgba(20, 184, 166, 0.13);
    filter: blur(110px);
    border-radius: 50%;
    top: -100px;
    right: 0;
    pointer-events: none;
    z-index: -1;
    animation: cartFloat 10s ease-in-out infinite alternate;
  }

  .mh-cart-card {
    background: linear-gradient(
      135deg,
      rgba(13, 75, 75, 0.65),
      rgba(7, 45, 45, 0.85)
    );
    border: 1px solid rgba(45, 212, 191, 0.18);
    border-radius: 20px;
    transition: border-color 0.3s, box-shadow 0.3s;
  }

  .mh-cart-card:hover {
    border-color: rgba(45, 212, 191, 0.4);
    box-shadow: 0 8px 30px rgba(20, 184, 166, 0.08);
  }

  .mh-cart-logo {
    animation: cartPulse 3s ease-in-out infinite;
  }

  .mh-checkout-button {
    background: linear-gradient(
      110deg,
      #14b8a6,
      #2dd4bf,
      #06b6d4
    );
    background-size: 200% 100%;
    animation: buttonShine 3s linear infinite;
  }

  .mh-checkout-button:disabled {
    background: #234a4b;
    color: #a7c4c4;
    animation: none;
    box-shadow: none;
    cursor: not-allowed;
  }

  @keyframes cartPulse {
    0%, 100% {
      box-shadow: 0 0 15px rgba(20, 184, 166, 0.2);
    }
    50% {
      box-shadow: 0 0 35px rgba(20, 184, 166, 0.5);
    }
  }

  @keyframes cartFloat {
    from {
      transform: translate(0, 0);
    }
    to {
      transform: translate(-200px, 150px);
    }
  }

  @keyframes buttonShine {
    from {
      background-position: 0% 50%;
    }
    to {
      background-position: 200% 50%;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .mh-cart *,
    .mh-cart *::before {
      animation: none !important;
      transition: none !important;
    }
  }
`;


// ==================================================
// PRESCRIPTION STATUS STYLES
// ==================================================

const statusStyles = {

  not_required: [
    "No prescription required",
    "bg-teal-500/10 text-teal-200 border-teal-500/20",
  ],

  approved: [
    "Prescription approved",
    "bg-green-500/10 text-green-300 border-green-500/20",
  ],

  pending: [
    "Prescription pending",
    "bg-yellow-500/10 text-yellow-300 border-yellow-500/20",
  ],

  rejected: [
    "Prescription rejected",
    "bg-red-500/10 text-red-300 border-red-500/20",
  ],

  expired: [
    "No current valid approval",
    "bg-red-500/10 text-red-300 border-red-500/20",
  ],

  insufficient: [
    "Insufficient authorized units",
    "bg-orange-500/10 text-orange-300 border-orange-500/20",
  ],

  required: [
    "Prescription required",
    "bg-red-500/10 text-red-300 border-red-500/20",
  ],

};


// ==================================================
// HELPER FUNCTIONS
// ==================================================

function getErrorMessage(error, fallback) {

  const data = error.response?.data;

  return typeof data?.error === "string"
    ? data.error
    : typeof data?.detail === "string"
      ? data.detail
      : fallback;

}


function formatMoney(value) {

  return Number(value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

}


// ==================================================
// CART PRESCRIPTION READINESS
// ==================================================

function CartReadiness({
  item,
  unavailable,
  loading,
  onPrescription,
}) {

  const readiness = item.readiness;

  if (unavailable || !readiness) {

    return (

      <div className="mt-4 flex items-start gap-2 text-sm text-amber-300">

        <FiAlertCircle className="shrink-0 mt-0.5" />

        <p>

          {loading
            ? "Checking prescription and stock availability..."
            : "Prescription and stock status unavailable. Refresh the cart to check."}

        </p>

      </div>

    );

  }


  const [label, style] = statusStyles[readiness.status] || [
    "Status unavailable",
    "bg-yellow-500/10 text-yellow-300 border-yellow-500/20",
  ];


  const requiresPrescription =
    readiness.status !== "not_required";


  const hasRemaining =
    Number.isInteger(readiness.remaining_units);


  return (

    <div className="mt-4 space-y-3">

      {/* Status Badge */}

      <span
        className={`
          inline-flex items-center gap-2
          rounded-full px-3 py-1.5
          text-xs font-semibold border
          ${style}
        `}
      >

        {readiness.status === "approved" ||
        readiness.status === "not_required" ? (

          <FiCheckCircle />

        ) : (

          <FiFileText />

        )}

        {label}

      </span>


      {/* Prescription Information */}

      {requiresPrescription && (

        <>

          <p className="text-sm text-teal-100">

            {readiness.message}

          </p>


          {hasRemaining && (

            <div className="bg-teal-950/60 rounded-xl p-3 text-sm space-y-2">

              <div className="flex flex-wrap justify-between gap-2">

                <span className="text-teal-200">
                  Remaining units in one valid approval
                </span>

                <strong className="text-teal-300">
                  {readiness.remaining_units}
                </strong>

              </div>

              <div className="flex justify-between">

                <span className="text-teal-200">
                  Requested in cart
                </span>

                <strong className="text-white">
                  {readiness.cart_quantity}
                </strong>

              </div>

            </div>

          )}


          {readiness.has_pending_review &&
            readiness.status === "insufficient" && (

              <p className="text-sm text-amber-300">

                Another submission is awaiting review.

              </p>

            )}


          {readiness.status === "insufficient" && (

            <p className="text-sm text-teal-200">

              Reduce the cart quantity if appropriate,
              or check your prescriptions.

            </p>

          )}


          <button
            type="button"
            onClick={onPrescription}
            className="flex items-center gap-2 text-teal-300 hover:text-teal-100 font-medium text-sm transition"
          >

            <FiFileText />

            Upload / Check Prescription

            <FiArrowRight size={14} />

          </button>

        </>

      )}


      {/* Stock Issue */}

      {readiness.stock_issue && (

        <div className="flex items-center gap-2 rounded-lg bg-red-500/10 border border-red-500/20 p-3 text-sm text-red-300">

          <FiAlertCircle className="shrink-0" />

          {readiness.stock_issue}

        </div>

      )}

    </div>

  );

}


// ==================================================
// ANIMATED CART ITEM
// ==================================================

function CartItem({
  item,
  index,
  loading,
  loadError,
  isBusy,
  updatingId,
  removingId,
  onUpdate,
  onRemove,
  onPrescription,
}) {

  const reduceMotion = useReducedMotion();

  const medicine = item.medicine || {};

  const itemTotal =
    Number(medicine.price || 0) *
    Number(item.quantity || 0);

  const disabled = isBusy || Boolean(loadError);


  return (

    <motion.article

      layout={!reduceMotion}

      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: 25 }
      }

      animate={{ opacity: 1, y: 0, scale: 1 }}

      exit={
        reduceMotion
          ? { opacity: 0 }
          : { opacity: 0, x: -40, scale: 0.95 }
      }

      transition={{
        duration: reduceMotion ? 0 : 0.35,
        delay: reduceMotion
          ? 0
          : Math.min(index * 0.08, 0.4),
      }}

      className="mh-cart-card p-5 md:p-6"

    >

      <div className="flex flex-col sm:flex-row gap-5">


        {/* Medicine Image */}

        <div className="w-full sm:w-32 h-36 sm:h-32 shrink-0 rounded-2xl bg-teal-950/70 border border-teal-800/40 overflow-hidden flex items-center justify-center">

          {medicine.image ? (

            <img
              src={medicine.image}
              alt={medicine.name || "Medicine"}
              className="w-full h-full object-contain bg-white"
              loading="lazy"
            />

          ) : (

            <div className="flex flex-col items-center gap-2 text-teal-400">

              <FiImage size={32} />

              <span className="text-xs">
                No Image Available
              </span>

            </div>

          )}

        </div>


        {/* Medicine Details */}

        <div className="flex-1 min-w-0">


          {/* Name and Remove Button */}

          <div className="flex justify-between items-start gap-3">

            <div>

              <h2 className="text-xl md:text-2xl font-bold text-white">

                {medicine.name || "Medicine"}

              </h2>


              {medicine.category && (

                <p className="text-teal-300 text-sm mt-1">

                  {medicine.category}

                </p>

              )}

            </div>


            <motion.button

              whileHover={
                reduceMotion
                  ? undefined
                  : { scale: 1.08 }
              }

              whileTap={
                reduceMotion
                  ? undefined
                  : { scale: 0.92 }
              }

              onClick={() => onRemove(item)}

              disabled={disabled}

              aria-label={`Remove ${medicine.name || "medicine"}`}

              title="Remove medicine"

              className="p-3 rounded-xl bg-red-500/10 text-red-300 hover:bg-red-500/20 transition disabled:opacity-40 disabled:cursor-not-allowed"

            >

              {removingId === item.id ? (

                <FiRefreshCw
                  size={19}
                  className="motion-safe:animate-spin"
                />

              ) : (

                <FiTrash2 size={19} />

              )}

            </motion.button>

          </div>


          {/* Description */}

          {medicine.description && (

            <p className="text-teal-100 text-sm mt-3">

              {medicine.description}

            </p>

          )}


          {/* Unit Price */}

          <p className="text-teal-300 text-lg font-semibold mt-3">

            {formatMoney(medicine.price)}

            <span className="text-teal-200 text-xs font-normal ml-2">
              per unit
            </span>

          </p>


          {/* Prescription Readiness */}

          <CartReadiness
            item={item}
            unavailable={Boolean(loadError) || loading}
            loading={loading}
            onPrescription={onPrescription}
          />


          {/* Quantity and Total */}

          <div className="border-t border-teal-700/30 mt-5 pt-5 flex flex-wrap items-end justify-between gap-4">


            {/* Quantity Controls */}

            <div>

              <p className="text-xs text-teal-200 mb-2">
                Quantity
              </p>

              <div className="flex items-center gap-2 bg-teal-950/60 rounded-xl p-1 border border-teal-800/50">

                <motion.button

                  whileTap={
                    reduceMotion
                      ? undefined
                      : { scale: 0.9 }
                  }

                  onClick={() =>
                    onUpdate(
                      item,
                      Number(item.quantity) - 1
                    )
                  }

                  disabled={
                    Number(item.quantity) <= 1 ||
                    disabled
                  }

                  aria-label={`Decrease ${medicine.name} quantity`}

                  className="w-10 h-10 rounded-lg flex items-center justify-center bg-teal-900 text-teal-200 hover:bg-teal-800 disabled:opacity-40 disabled:cursor-not-allowed"

                >

                  <FiMinus size={18} />

                </motion.button>


                <span className="min-w-8 text-center font-bold">

                  {item.quantity}

                </span>


                <motion.button

                  whileTap={
                    reduceMotion
                      ? undefined
                      : { scale: 0.9 }
                  }

                  onClick={() =>
                    onUpdate(
                      item,
                      Number(item.quantity) + 1
                    )
                  }

                  disabled={
                    disabled ||
                    (
                      medicine.stock != null &&
                      Number(item.quantity) >=
                      Number(medicine.stock)
                    )
                  }

                  aria-label={`Increase ${medicine.name} quantity`}

                  className="w-10 h-10 rounded-lg flex justify-center items-center bg-teal-400 text-teal-950 hover:bg-teal-300 disabled:opacity-40 disabled:cursor-not-allowed"

                >

                  <FiPlus size={19} />

                </motion.button>

              </div>


              {updatingId === item.id && (

                <span
                  role="status"
                  className="flex items-center gap-2 text-xs text-teal-300 mt-2"
                >

                  <FiRefreshCw className="motion-safe:animate-spin" />

                  Updating...

                </span>

              )}

            </div>


            {/* Item Total */}

            <div className="text-right">

              <p className="text-xs text-teal-200 mb-1">
                Item Total
              </p>

              <motion.p

                key={itemTotal}

                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0.5, y: 5 }
                }

                animate={{ opacity: 1, y: 0 }}

                className="text-2xl font-bold text-teal-300"

              >

                {formatMoney(itemTotal)}

              </motion.p>

            </div>

          </div>

        </div>

      </div>

    </motion.article>

  );

}


// ==================================================
// ORDER SUMMARY
// ==================================================

function OrderSummary({
  cartItems,
  totalAmount,
  canCheckout,
  loading,
  loadError,
  isBusy,
  checkingOut,
  onCheckout,
}) {

  const reduceMotion = useReducedMotion();


  const totalQuantity = cartItems.reduce(

    (total, item) =>
      total + Number(item.quantity || 0),

    0

  );


  return (

    <motion.aside

      initial={
        reduceMotion
          ? false
          : { opacity: 0, x: 25 }
      }

      animate={{ opacity: 1, x: 0 }}

      transition={{
        duration: reduceMotion ? 0 : 0.5,
      }}

      className="mh-cart-card p-6 lg:sticky lg:top-28 h-fit"

    >

      <h2 className="text-xl font-bold flex items-center gap-3">

        <FiShoppingCart className="text-teal-300" />

        Order Summary

      </h2>


      {/* Summary Details */}

      <div className="mt-6 space-y-4 text-sm">

        <div className="flex justify-between">

          <span className="text-teal-200">
            Medicines
          </span>

          <span className="font-semibold">
            {cartItems.length}
          </span>

        </div>


        <div className="flex justify-between">

          <span className="text-teal-200">
            Total Quantity
          </span>

          <span className="font-semibold">
            {totalQuantity}
          </span>

        </div>


        <div className="flex justify-between">

          <span className="text-teal-200">

            {loadError
              ? "Last loaded subtotal"
              : "Subtotal"}

          </span>

          <span className="font-semibold">

            {formatMoney(totalAmount)}

          </span>

        </div>

      </div>


      {/* Total Amount */}

      <div className="border-t border-teal-700/40 mt-6 pt-6">

        <p className="text-teal-200 text-sm mb-2">

          {loadError
            ? "Last loaded total"
            : "Total Amount"}

        </p>

        <div aria-live="polite">

          <motion.h2

            key={totalAmount}

            initial={
              reduceMotion
                ? false
                : { opacity: 0.4, scale: 0.95 }
            }

            animate={{ opacity: 1, scale: 1 }}

            className="text-4xl font-bold text-teal-300 break-words"

          >

            {formatMoney(totalAmount)}

          </motion.h2>

        </div>

      </div>


      {/* Checkout Status */}

      <div
        role="status"
        className={`
          mt-6 p-4 rounded-xl border text-sm

          ${
            canCheckout && !loading && !loadError

              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-300"

              : "bg-yellow-500/10 border-yellow-500/20 text-yellow-300"
          }
        `}
      >

        <div className="flex items-start gap-2">

          {canCheckout && !loading && !loadError ? (

            <FiCheckCircle
              size={18}
              className="shrink-0 mt-0.5"
            />

          ) : (

            <FiAlertCircle
              size={18}
              className="shrink-0 mt-0.5"
            />

          )}

          <p>

            {loading

              ? "Checking prescription and stock availability..."

              : loadError

                ? "Refresh your cart before proceeding."

                : canCheckout

                  ? "All cart items currently pass the prescription and stock checks. Final validation happens at checkout."

                  : "Resolve the prescription or stock issues before proceeding to checkout."}

          </p>

        </div>

      </div>


      {/* Checkout Button */}

      <motion.button

        whileHover={
          !reduceMotion && canCheckout && !isBusy
            ? { scale: 1.02 }
            : undefined
        }

        whileTap={
          !reduceMotion && canCheckout && !isBusy
            ? { scale: 0.98 }
            : undefined
        }

        onClick={onCheckout}

        disabled={
          isBusy ||
          !canCheckout ||
          Boolean(loadError)
        }

        className="mh-checkout-button mt-6 w-full py-4 px-4 font-bold text-teal-950 rounded-xl flex items-center justify-center gap-3 shadow-lg shadow-teal-500/15"

      >

        {checkingOut ? (

          <>

            <FiRefreshCw className="motion-safe:animate-spin" />

            Checking Cart...

          </>

        ) : (

          <>

            Proceed to Checkout

            <FiArrowRight size={20} />

          </>

        )}

      </motion.button>

    </motion.aside>

  );

}


// ==================================================
// EMPTY CART COMPONENT
// ==================================================

function EmptyCart({ onBrowse }) {

  const reduceMotion = useReducedMotion();

  return (

    <motion.div

      initial={
        reduceMotion
          ? false
          : { opacity: 0, scale: 0.95 }
      }

      animate={{ opacity: 1, scale: 1 }}

      className="mh-cart-card text-center py-16 px-6"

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

        className="w-24 h-24 mx-auto flex items-center justify-center bg-teal-500/10 border border-teal-400/20 rounded-3xl text-teal-300"

      >

        <FiShoppingCart size={44} />

      </motion.div>


      <h2 className="text-2xl font-bold mt-6">

        Your cart is empty

      </h2>

      <p className="text-teal-200 mt-3">

        Browse available medicines to add items to your cart.

      </p>


      <motion.button

        whileHover={
          reduceMotion
            ? undefined
            : { scale: 1.04 }
        }

        whileTap={
          reduceMotion
            ? undefined
            : { scale: 0.96 }
        }

        onClick={onBrowse}

        className="mt-6 bg-teal-400 text-teal-950 px-6 py-3 font-semibold rounded-xl inline-flex items-center gap-3 hover:bg-teal-300"

      >

        Browse Medicines

        <FiArrowRight />

      </motion.button>

    </motion.div>

  );

}


// ==================================================
// MAIN CART COMPONENT
// ==================================================

function Cart() {

  const navigate = useNavigate();

  const reduceMotion = useReducedMotion();


  const [cartItems, setCartItems] = useState([]);

  const [loading, setLoading] = useState(true);

  const [loadError, setLoadError] = useState("");

  const [actionError, setActionError] = useState("");

  const [canCheckout, setCanCheckout] = useState(false);

  const [updatingId, setUpdatingId] = useState(null);

  const [removingId, setRemovingId] = useState(null);

  const [checkingOut, setCheckingOut] = useState(false);


  const requestSeq = useRef(0);

  const operation = useRef(false);


  // ==================================================
  // FETCH CART AND VALIDATE READINESS
  // ==================================================

  const fetchCart = useCallback(async () => {

    const requestId = ++requestSeq.current;

    setLoading(true);

    setCanCheckout(false);

    setLoadError("");


    try {

      if (!localStorage.getItem("token")) {

        navigate("/login", { replace: true });

        return null;

      }


      const response = await api.get("cart/readiness/");

      const data = response.data;


      if (

        !Array.isArray(data?.items) ||

        typeof data.can_checkout !== "boolean" ||

        !data.items.every((item) =>

          item?.readiness &&

          typeof item.readiness.eligible === "boolean" &&

          Object.prototype.hasOwnProperty.call(
            statusStyles,
            item.readiness.status
          )

        )

      ) {

        throw new Error("Invalid cart readiness response.");

      }


      if (requestSeq.current !== requestId) {

        return null;

      }


      const ready =

        data.can_checkout &&

        data.items.length > 0 &&

        data.items.every(
          (item) => item.readiness.eligible
        );


      setCartItems(data.items);

      setCanCheckout(ready);


      return {
        items: data.items,
        ready,
      };


    } catch (error) {

      if (requestSeq.current === requestId) {

        setLoadError(

          getErrorMessage(
            error,
            "Unable to check cart readiness. Please refresh."
          )

        );

      }

      return null;


    } finally {

      if (requestSeq.current === requestId) {

        setLoading(false);

      }

    }

  }, [navigate]);


  useEffect(() => {

    void fetchCart();

    return () => {
      requestSeq.current += 1;
    };

  }, [fetchCart]);


  // ==================================================
  // UPDATE QUANTITY
  // ==================================================

  const updateQuantity = async (item, newQuantity) => {

    if (

      operation.current ||

      loading ||

      loadError ||

      !Number.isSafeInteger(newQuantity) ||

      newQuantity < 1

    ) {

      return;

    }


    if (

      item.medicine?.stock != null &&

      newQuantity > Number(item.medicine.stock)

    ) {

      setActionError("Not enough stock available.");

      return;

    }


    operation.current = true;

    setActionError("");

    setUpdatingId(item.id);

    setCanCheckout(false);


    try {

      await api.patch(`cart/${item.id}/`, {

        quantity: newQuantity,

      });


    } catch (error) {

      setActionError(

        getErrorMessage(
          error,
          "Unable to update quantity."
        )

      );


    } finally {

      await fetchCart();

      setUpdatingId(null);

      operation.current = false;

    }

  };


  // ==================================================
  // REMOVE FROM CART
  // ==================================================

  const removeFromCart = async (item) => {

    if (operation.current || loading || loadError) {

      return;

    }


    operation.current = true;

    setActionError("");

    setRemovingId(item.id);

    setCanCheckout(false);


    try {

      await api.delete(`cart/${item.id}/`);


    } catch (error) {

      setActionError(

        getErrorMessage(
          error,
          "Unable to remove the item."
        )

      );


    } finally {

      await fetchCart();

      setRemovingId(null);

      operation.current = false;

    }

  };


  // ==================================================
  // PROCEED TO CHECKOUT
  // ==================================================

  const proceedToCheckout = async () => {

    if (

      operation.current ||

      !canCheckout ||

      loadError ||

      loading

    ) {

      return;

    }


    operation.current = true;

    setCheckingOut(true);

    setActionError("");


    try {

      // Revalidate prescription and stock status.
      // Django must also validate when creating the order.

      const snapshot = await fetchCart();


      if (snapshot?.ready) {

        navigate("/checkout");

      }


    } finally {

      setCheckingOut(false);

      operation.current = false;

    }

  };


  // ==================================================
  // REFRESH CART
  // ==================================================

  const handleRefresh = () => {

    if (!operation.current && !loading) {

      setActionError("");

      void fetchCart();

    }

  };


  // ==================================================
  // CALCULATE TOTAL
  // ==================================================

  const isBusy =

    loading ||

    updatingId !== null ||

    removingId !== null ||

    checkingOut;


  const totalAmount = cartItems.reduce(

    (total, item) =>

      total +

      Number(item.medicine?.price || 0) *

      Number(item.quantity || 0),

    0

  );


  // ==================================================
  // CART PAGE DESIGN
  // ==================================================

  return (

    <div className="mh-cart">

      <style>{styles}</style>

      <div
        className="mh-cart-glow"
        aria-hidden="true"
      />


      {/* Navigation Bar */}

      <header className="sticky top-0 z-30 border-b border-teal-700/30 bg-[#082f30]/95 backdrop-blur-xl">

        <div className="max-w-7xl mx-auto flex flex-wrap gap-4 items-center justify-between px-5 lg:px-8 py-4">


          {/* MediHub Logo */}

          <button

            onClick={() => navigate("/user-dashboard")}

            className="flex items-center gap-3 text-left"

          >

            <div className="mh-cart-logo bg-teal-400 text-teal-950 p-3 rounded-xl">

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


          {/* Continue Shopping */}

          <button

            onClick={() => navigate("/user-dashboard")}

            className="flex items-center gap-2 text-teal-200 hover:text-teal-300 font-medium transition"

          >

            <FiArrowLeft size={20} />

            Continue Shopping

          </button>

        </div>

      </header>


      {/* Main Page */}

      <main className="max-w-7xl mx-auto px-5 lg:px-8 py-10">


        {/* Page Heading */}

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

          className="flex flex-wrap justify-between items-center gap-4 mb-8"

        >

          <div>

            <div className="flex items-center gap-3">

              <FiShoppingCart
                size={30}
                className="text-teal-300"
              />

              <h1 className="text-3xl md:text-4xl font-bold">

                My Cart

              </h1>

            </div>

            <p className="text-teal-200 mt-2">

              Review your items before checkout.

            </p>

          </div>


          {/* Refresh Button */}

          <button

            onClick={handleRefresh}

            disabled={isBusy}

            className="flex items-center gap-2 bg-teal-900/60 border border-teal-700/50 text-teal-200 px-5 py-3 rounded-xl hover:bg-teal-800 transition disabled:opacity-50"

          >

            <FiRefreshCw

              className={
                loading
                  ? "motion-safe:animate-spin"
                  : ""
              }

            />

            {loading ? "Refreshing..." : "Refresh Cart"}

          </button>

        </motion.div>


        {/* Error Messages */}

        <AnimatePresence>

          {actionError && (

            <motion.div

              initial={
                reduceMotion
                  ? false
                  : { opacity: 0, y: -10 }
              }

              animate={{ opacity: 1, y: 0 }}

              exit={{ opacity: 0 }}

              role="alert"

              className="mb-5 flex items-center gap-3 bg-red-500/10 border border-red-500/30 text-red-300 p-4 rounded-xl"

            >

              <FiAlertCircle className="shrink-0" />

              {actionError}

            </motion.div>

          )}


          {loadError && (

            <motion.div

              initial={
                reduceMotion
                  ? false
                  : { opacity: 0 }
              }

              animate={{ opacity: 1 }}

              role="alert"

              className="mb-5 bg-yellow-500/10 border border-yellow-500/30 text-yellow-300 p-4 rounded-xl"

            >

              {loadError}

              {" "}

              Checkout is unavailable until the cart is
              refreshed successfully.

            </motion.div>

          )}

        </AnimatePresence>


        {/* Cart Layout */}

        <div
          className={`grid gap-6 ${
            cartItems.length > 0
              ? "grid-cols-1 lg:grid-cols-[minmax(0,1fr)_350px]"
              : "grid-cols-1"
          }`}
        >


          {/* Cart Items */}

          <div className="space-y-5 min-w-0">

            <AnimatePresence>

              {cartItems.map((item, index) => (

                <CartItem

                  key={item.id}

                  item={item}

                  index={index}

                  loading={loading}

                  loadError={loadError}

                  isBusy={isBusy}

                  updatingId={updatingId}

                  removingId={removingId}

                  onUpdate={updateQuantity}

                  onRemove={removeFromCart}

                  onPrescription={() =>
                    navigate("/upload-prescription")
                  }

                />

              ))}

            </AnimatePresence>


            {/* Loading State */}

            {loading && cartItems.length === 0 && (

              <div
                className="mh-cart-card flex flex-col items-center justify-center py-20"
                role="status"
              >

                <FiRefreshCw
                  size={35}
                  className="text-teal-300 motion-safe:animate-spin"
                />

                <p className="text-teal-200 mt-5">

                  Loading cart...

                </p>

              </div>

            )}


            {/* Failed Loading State */}

            {!loading &&
              cartItems.length === 0 &&
              loadError && (

                <div className="mh-cart-card text-center py-14">

                  <FiAlertCircle
                    size={36}
                    className="mx-auto text-yellow-300 mb-4"
                  />

                  <h2 className="text-xl font-bold">

                    Unable to load cart

                  </h2>


                  <button

                    onClick={handleRefresh}

                    disabled={isBusy}

                    className="mt-5 px-6 py-3 bg-teal-400 text-teal-950 font-semibold rounded-xl"

                  >

                    Try Again

                  </button>

                </div>

              )}


            {/* Empty Cart */}

            {!loading &&
              !loadError &&
              cartItems.length === 0 && (

                <EmptyCart

                  onBrowse={() =>
                    navigate("/user-dashboard")
                  }

                />

              )}

          </div>


          {/* Order Summary */}

          {cartItems.length > 0 && (

            <OrderSummary

              cartItems={cartItems}

              totalAmount={totalAmount}

              canCheckout={canCheckout}

              loading={loading}

              loadError={loadError}

              isBusy={isBusy}

              checkingOut={checkingOut}

              onCheckout={proceedToCheckout}

            />

          )}

        </div>


        {/* Footer */}

        <footer className="mt-12 py-5 text-center text-sm text-teal-300/70">

          MediHub · Healthcare & Pharmacy Management

          <p className="text-xs mt-2">

            Development demo

          </p>

        </footer>

      </main>

    </div>

  );

}

export default Cart;