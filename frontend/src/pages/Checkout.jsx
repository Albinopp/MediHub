import {
  useEffect,
  useState,
  useRef,
  useCallback,
} from "react";

import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { motion, useReducedMotion } from "framer-motion";

import {
  FiActivity,
  FiArrowLeft,
  FiArrowRight,
  FiPhone,
  FiMapPin,
  FiCreditCard,
  FiTruck,
  FiShoppingBag,
  FiCheckCircle,
  FiAlertCircle,
  FiRefreshCw,
  FiPackage,
  FiImage,
  FiLock,
} from "react-icons/fi";

import api from "../services/api";


// ==================================================
// CHECKOUT STYLES
// ==================================================

const styles = `
  .mh-checkout {
    background: linear-gradient(
      135deg,
      #062e30,
      #052522,
      #071c28
    );
    min-height: 100vh;
    color: #ecfdf5;
    position: relative;
    isolation: isolate;
  }

  .mh-checkout::before {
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

  .mh-checkout-glow {
    position: fixed;
    width: 450px;
    height: 450px;
    background: rgba(20, 184, 166, 0.15);
    filter: blur(120px);
    border-radius: 50%;
    top: -100px;
    right: 0;
    pointer-events: none;
    z-index: -1;
    animation: checkoutFloat 10s ease-in-out infinite alternate;
  }

  .mh-checkout-card {
    background: linear-gradient(
      135deg,
      rgba(13, 75, 75, 0.65),
      rgba(7, 45, 45, 0.85)
    );
    border: 1px solid rgba(45, 212, 191, 0.18);
    border-radius: 20px;
  }

  .mh-checkout-input {
    background: rgba(4, 47, 46, 0.7);
    border: 1px solid rgba(45, 212, 191, 0.25);
    color: #f0fdfa;
    outline: none;
    transition: all 0.25s ease;
  }

  .mh-checkout-input:focus {
    border-color: #2dd4bf;
    box-shadow: 0 0 0 3px rgba(45, 212, 191, 0.10);
  }

  .mh-checkout-input::placeholder {
    color: #83b8b3;
  }

  .mh-payment-option {
    transition: all 0.3s ease;
    border: 1px solid rgba(45, 212, 191, 0.2);
    background: rgba(4, 47, 46, 0.5);
  }

  .mh-payment-selected {
    border-color: #2dd4bf;
    background: rgba(20, 184, 166, 0.12);
    box-shadow: 0 0 20px rgba(20, 184, 166, 0.08);
  }

  .mh-payment-option:hover {
    border-color: #2dd4bf;
  }

  .mh-place-order {
    background: linear-gradient(
      110deg,
      #14b8a6,
      #2dd4bf,
      #06b6d4
    );
    background-size: 200% 100%;
    animation: checkoutShine 3s linear infinite;
  }

  .mh-place-order:disabled {
    background: #23494a;
    color: #b0cecc;
    cursor: not-allowed;
    animation: none;
  }

  .mh-checkout-logo {
    animation: checkoutPulse 3s ease-in-out infinite;
  }

  @keyframes checkoutPulse {
    0%, 100% {
      box-shadow: 0 0 15px rgba(20, 184, 166, 0.2);
    }
    50% {
      box-shadow: 0 0 35px rgba(20, 184, 166, 0.5);
    }
  }

  @keyframes checkoutFloat {
    from {
      transform: translate(0, 0);
    }
    to {
      transform: translate(-150px, 150px);
    }
  }

  @keyframes checkoutShine {
    from {
      background-position: 0% 50%;
    }
    to {
      background-position: 200% 50%;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .mh-checkout *,
    .mh-checkout *::before {
      animation: none !important;
      transition: none !important;
    }
  }
`;


// ==================================================
// HELPERS
// ==================================================

function formatMoney(value) {

  return Number(value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

}


function getErrorMessage(error, fallback) {

  const data = error.response?.data;

  return typeof data?.error === "string"
    ? data.error
    : typeof data?.detail === "string"
      ? data.detail
      : fallback;

}


function cartFingerprint(items) {

  return JSON.stringify(

    items.map((item) => [

      String(item.id),
      String(item.quantity),
      String(item.medicine?.price),

    ]).sort((a, b) => a[0].localeCompare(b[0]))

  );

}


// ==================================================
// LOAD RAZORPAY SCRIPT
// ==================================================

let razorpayScriptPromise = null;


function loadRazorpayScript() {

  if (window.Razorpay) {

    return Promise.resolve();

  }


  if (razorpayScriptPromise) {

    return razorpayScriptPromise;

  }


  razorpayScriptPromise = new Promise(
    (resolve, reject) => {

      const scriptUrl =
        "https://checkout.razorpay.com/v1/checkout.js";


      let script = document.querySelector(
        `script[src="${scriptUrl}"]`
      );


      const isNewScript = !script;


      if (!script) {

        script = document.createElement("script");

        script.src = scriptUrl;

        script.async = true;

      }


      let timeoutId;


      const cleanup = () => {

        clearTimeout(timeoutId);

        script.removeEventListener("load", handleLoad);

        script.removeEventListener("error", handleError);

      };


      const handleError = () => {

        cleanup();

        script.remove();

        reject(new Error("Unable to load Razorpay."));

      };


      const handleLoad = () => {

        if (window.Razorpay) {

          cleanup();

          resolve();

        } else {

          handleError();

        }

      };


      script.addEventListener("load", handleLoad);

      script.addEventListener("error", handleError);

      timeoutId = setTimeout(handleError, 15000);


      if (isNewScript) {

        document.body.appendChild(script);

      }

    }

  ).catch((error) => {

    razorpayScriptPromise = null;

    throw error;

  });


  return razorpayScriptPromise;

}


// ==================================================
// PAYMENT METHOD COMPONENT
// ==================================================

function PaymentOption({
  title,
  description,
  value,
  selected,
  onChange,
  icon: Icon,
  disabled,
}) {

  const reduceMotion = useReducedMotion();

  return (

    <motion.label

      whileHover={
        reduceMotion || disabled
          ? undefined
          : { y: -2 }
      }

      className={`
        mh-payment-option
        flex items-center gap-4
        rounded-xl p-5 cursor-pointer

        ${
          selected
            ? "mh-payment-selected"
            : ""
        }

        ${
          disabled
            ? "opacity-60 cursor-not-allowed"
            : ""
        }
      `}

    >

      <input

        type="radio"

        name="paymentMethod"

        value={value}

        checked={selected}

        disabled={disabled}

        onChange={() => onChange(value)}

        className="accent-teal-400 w-4 h-4 shrink-0"

      />


      <div className="p-3 bg-teal-500/10 text-teal-300 rounded-xl">

        <Icon size={25} />

      </div>


      <div className="flex-1">

        <h3 className="font-semibold text-white">

          {title}

        </h3>

        <p className="text-sm text-teal-200 mt-1">

          {description}

        </p>

      </div>


      {selected && (

        <FiCheckCircle

          size={21}

          className="text-teal-300 shrink-0"

        />

      )}

    </motion.label>

  );

}


// ==================================================
// ORDER SUCCESS SCREEN
// ==================================================

function OrderSuccess({ order, onHome, onOrders }) {

  const reduceMotion = useReducedMotion();

  return (

    <motion.div

      initial={
        reduceMotion
          ? false
          : { opacity: 0, scale: 0.92 }
      }

      animate={{ opacity: 1, scale: 1 }}

      transition={{
        duration: reduceMotion ? 0 : 0.5,
      }}

      className="mh-checkout-card max-w-lg mx-auto text-center p-8 md:p-12"

    >

      <motion.div

        initial={
          reduceMotion
            ? false
            : { scale: 0 }
        }

        animate={{ scale: 1 }}

        transition={
          reduceMotion
            ? { duration: 0 }
            : {
                type: "spring",
                stiffness: 170,
                damping: 12,
              }
        }

        className="mh-checkout-logo mx-auto w-24 h-24 rounded-full bg-teal-400 text-teal-950 flex items-center justify-center"

      >

        <FiCheckCircle size={48} />

      </motion.div>


      <h2 className="text-3xl font-bold mt-7">

        Order Placed!

      </h2>

      <p className="text-teal-200 mt-3">

        {order.online

          ? "Your payment has been verified successfully."

          : "Your cash on delivery order has been placed successfully."}

      </p>


      <div className="mt-7 p-5 bg-teal-950/60 rounded-xl text-left space-y-4">

        <div className="flex justify-between gap-3">

          <span className="text-teal-200">

            Order ID

          </span>

          <span className="font-bold">

            #{order.order_id}

          </span>

        </div>


        {order.total_amount != null && (

          <div className="flex justify-between gap-3">

            <span className="text-teal-200">

              Total Amount

            </span>

            <span className="text-teal-300 font-bold">

              {formatMoney(order.total_amount)}

            </span>

          </div>

        )}


        <div className="flex justify-between gap-3">

          <span className="text-teal-200">

            Payment Method

          </span>

          <span className="font-medium">

            {order.online
              ? "Online Payment"
              : "Cash on Delivery"}

          </span>

        </div>

      </div>


      <button

        onClick={onOrders}

        className="mt-6 w-full bg-teal-400 text-teal-950 rounded-xl py-3.5 font-semibold hover:bg-teal-300 flex items-center justify-center gap-2"

      >

        <FiPackage />

        View My Orders

      </button>


      <button

        onClick={onHome}

        className="mt-4 text-teal-300 hover:text-white"

      >

        Continue Shopping

      </button>

    </motion.div>

  );

}


// ==================================================
// MAIN CHECKOUT COMPONENT
// ==================================================

function Checkout() {

  const navigate = useNavigate();

  const reduceMotion = useReducedMotion();


  const username = localStorage.getItem("username");

  const token = localStorage.getItem("token");


  const [phone, setPhone] = useState("");

  const [address, setAddress] = useState("");


  const [paymentMethod, setPaymentMethod] =
    useState("Cash on Delivery");


  const [cartItems, setCartItems] = useState([]);

  const [summaryLoading, setSummaryLoading] =
    useState(true);

  const [summaryError, setSummaryError] = useState("");

  const [canCheckout, setCanCheckout] = useState(false);


  const [razorpayLoaded, setRazorpayLoaded] =
    useState(false);

  const [razorpayError, setRazorpayError] =
    useState(false);

  const [scriptAttempt, setScriptAttempt] = useState(0);


  const [phase, setPhase] = useState("idle");

  const [error, setError] = useState("");

  const [successOrder, setSuccessOrder] = useState(null);


  const operation = useRef(false);

  const requestSeq = useRef(0);


  const loading = [
    "checking",
    "placing",
    "payment",
    "verifying",
  ].includes(phase);


  // ==================================================
  // FETCH CART SUMMARY
  // ==================================================

  const fetchSummary = useCallback(async () => {

    const requestId = ++requestSeq.current;

    setSummaryLoading(true);

    setCanCheckout(false);

    setSummaryError("");


    try {

      const response = await api.get("cart/readiness/");

      const data = response.data;


      if (

        !Array.isArray(data?.items) ||

        typeof data.can_checkout !== "boolean" ||

        !data.items.every(
          (item) =>
            typeof item?.readiness?.eligible === "boolean"
        )

      ) {

        throw new Error("Invalid cart response.");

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

        setSummaryError(

          getErrorMessage(
            error,
            "Unable to load your cart. Please refresh."
          )

        );

      }

      return null;


    } finally {

      if (requestSeq.current === requestId) {

        setSummaryLoading(false);

      }

    }

  }, []);


  // ==================================================
  // INITIAL PAGE LOAD
  // ==================================================

  useEffect(() => {

    if (!token || !username) {

      navigate("/login", { replace: true });

      return;

    }


    void fetchSummary();


    return () => {

      requestSeq.current += 1;

    };

  }, [token, username, navigate, fetchSummary]);


  // ==================================================
  // LOAD RAZORPAY
  // ==================================================

  useEffect(() => {

    let active = true;


    setRazorpayError(false);


    loadRazorpayScript()

      .then(() => {

        if (active) {

          setRazorpayLoaded(true);

        }

      })

      .catch(() => {

        if (active) {

          setRazorpayLoaded(false);

          setRazorpayError(true);

        }

      });


    return () => {

      active = false;

    };

  }, [scriptAttempt]);


  // ==================================================
  // PAYMENT / ORDER STATUS UNCERTAIN
  // ==================================================

  const requireOrderReview = (message) => {

    setError(message);

    setPhase("review");

    operation.current = false;

    toast.info(message);

  };


  // ==================================================
  // VERIFY RAZORPAY PAYMENT
  // ==================================================

  const verifyPayment = async (
    paymentResponse,
    localOrderId
  ) => {

    setPhase("verifying");

    setError("");


    try {

      const response = await api.post(

        "verify-payment/",

        {

          order_id: localOrderId,

          razorpay_order_id:
            paymentResponse.razorpay_order_id,

          razorpay_payment_id:
            paymentResponse.razorpay_payment_id,

          razorpay_signature:
            paymentResponse.razorpay_signature,

        }

      );


      setSuccessOrder({

        ...response.data,

        order_id:
          response.data.order_id ?? localOrderId,

        online: true,

      });


      setPhase("success");

      toast.success("Payment successful!");


    } catch (error) {

      const message = getErrorMessage(

        error,

        "Payment verification could not be completed."

      );


      requireOrderReview(

        `${message} Check your order history before making another payment.`

      );


    } finally {

      operation.current = false;

    }

  };


  // ==================================================
  // OPEN RAZORPAY CHECKOUT
  // ==================================================

  const openRazorpayCheckout = (razorpayData) => {

    if (!window.Razorpay) {

      requireOrderReview(
        "The payment window could not open. Check your order history before trying again."
      );

      return;

    }


    if (

      !razorpayData.razorpay_key_id ||

      !razorpayData.razorpay_order_id ||

      razorpayData.order_id == null ||

      !Number.isFinite(Number(razorpayData.amount)) ||

      Number(razorpayData.amount) <= 0 ||

      !razorpayData.currency

    ) {

      requireOrderReview(
        "The payment response was incomplete. Check your order history before trying again."
      );

      return;

    }


    let verificationStarted = false;


    setPhase("payment");


    const options = {

      key: razorpayData.razorpay_key_id,

      amount: razorpayData.amount,

      currency: razorpayData.currency,

      name: "MediHub",

      description: "Medicine Order",


      order_id: razorpayData.razorpay_order_id,


      handler: async function (paymentResponse) {

        if (verificationStarted) return;

        verificationStarted = true;

        operation.current = true;


        await verifyPayment(

          paymentResponse,

          razorpayData.order_id

        );

      },


      prefill: {

        name: username || "",

        contact: phone.trim(),

      },


      theme: {

        color: "#0d9488",

      },


      modal: {

        ondismiss: function () {

          if (!verificationStarted) {

            requireOrderReview(
              "Payment window closed. Check your order history before starting another payment."
            );

          }

        },

      },

    };


    const razorpay = new window.Razorpay(options);


    razorpay.on(

      "payment.failed",

      function (response) {

        toast.error(

          response.error?.description ||

          "Payment failed. Please check the payment window."

        );

        // Keep checkout locked while the payment modal is open.

      }

    );


    razorpay.open();

  };


  // ==================================================
  // CHECKOUT SUBMISSION
  // ==================================================

  const handleCheckout = async (e) => {

    e.preventDefault();


    if (

      operation.current ||

      phase !== "idle" ||

      summaryLoading ||

      summaryError ||

      !canCheckout

    ) {

      return;

    }


    if (!username || !token) {

      toast.error("Please login first");

      navigate("/login");

      return;

    }


    if (!phone.trim()) {

      toast.error("Please enter your phone number");

      return;

    }


    if (!address.trim()) {

      toast.error("Please enter your delivery address");

      return;

    }


    if (

      !["Cash on Delivery", "Online Payment"].includes(
        paymentMethod
      )

    ) {

      toast.error("Please select a payment method");

      return;

    }


    if (

      paymentMethod === "Online Payment" &&

      (!razorpayLoaded || !window.Razorpay)

    ) {

      toast.error("Razorpay is not ready. Please try again.");

      return;

    }


    operation.current = true;

    setError("");

    setPhase("checking");


    // Confirm current cart eligibility before submitting.

    const snapshot = await fetchSummary();


    if (!snapshot?.ready) {

      setPhase("idle");

      operation.current = false;

      toast.error(
        "Please resolve your cart issues before checkout."
      );

      return;

    }


    // Ask the customer to review if quantity or prices changed.

    if (

      cartFingerprint(snapshot.items) !==
      cartFingerprint(cartItems)

    ) {

      setPhase("idle");

      operation.current = false;

      toast.info(
        "Your cart has changed. Review the updated total before continuing."
      );

      return;

    }


    try {

      setPhase("placing");


      const response = await api.post(

        "checkout/",

        {

          username: username,

          phone: phone.trim(),

          address: address.trim(),

          payment_method: paymentMethod,

        }

      );


      // CASH ON DELIVERY

      if (paymentMethod === "Cash on Delivery") {

        setSuccessOrder({

          ...response.data,

          online: false,

        });


        setPhase("success");

        operation.current = false;


        toast.success(

          response.data.message ||

          "Order placed successfully"

        );

        return;

      }


      // ONLINE PAYMENT

      try {

        openRazorpayCheckout(response.data);

      } catch {

        requireOrderReview(
          "Unable to open the payment window. Check your order history before trying again."
        );

      }


    } catch (error) {

      const message = getErrorMessage(

        error,

        "Checkout failed. Please try again."

      );


      const status = error.response?.status;


      if (!status || status >= 500 || status === 408) {

        requireOrderReview(

          "The order result could not be confirmed. Check your order history before submitting another order."

        );

      } else {

        setError(message);

        toast.error(message);

        setPhase("idle");

        operation.current = false;

        await fetchSummary();

      }

    }

  };


  // ==================================================
  // TOTAL AMOUNT
  // ==================================================

  const totalAmount = cartItems.reduce(

    (total, item) =>

      total +

      Number(item.medicine?.price || 0) *

      Number(item.quantity || 0),

    0

  );


  const totalQuantity = cartItems.reduce(

    (total, item) =>
      total + Number(item.quantity || 0),

    0

  );


  // ==================================================
  // SUBMIT BUTTON LABEL
  // ==================================================

  const getButtonLabel = () => {

    if (phase === "checking") {

      return "Checking Cart...";

    }

    if (phase === "verifying") {

      return "Verifying Payment...";

    }

    if (phase === "payment") {

      return "Payment in Progress...";

    }

    if (phase === "placing") {

      return "Processing Order...";

    }

    if (phase === "review") {

      return "Check Order History";

    }

    return paymentMethod === "Online Payment"

      ? "Pay Online"

      : "Place Order";

  };


  // ==================================================
  // CHECKOUT PAGE UI
  // ==================================================

  return (

    <div className="mh-checkout">

      <style>{styles}</style>

      <div
        className="mh-checkout-glow"
        aria-hidden="true"
      />


      {/* Navigation */}

      <header className="sticky top-0 z-30 bg-[#082f30]/95 backdrop-blur-xl border-b border-teal-800/50">

        <div className="max-w-7xl mx-auto px-5 lg:px-8 py-4 flex flex-wrap justify-between items-center gap-4">

          <button

            onClick={() => navigate("/user-dashboard")}

            disabled={loading}

            className="flex items-center gap-3 text-left disabled:opacity-50"

          >

            <div className="mh-checkout-logo bg-teal-400 text-teal-950 p-3 rounded-xl">

              <FiActivity size={25} />

            </div>


            <div>

              <h1 className="font-bold text-xl">

                MediHub

              </h1>

              <p className="text-xs text-teal-300">

                Healthcare & Pharmacy

              </p>

            </div>

          </button>


          <button

            onClick={() => navigate("/cart")}

            disabled={loading}

            className="flex items-center gap-2 text-teal-200 hover:text-teal-300 disabled:opacity-50"

          >

            <FiArrowLeft />

            Back to Cart

          </button>

        </div>

      </header>


      {/* Main Content */}

      <main className="max-w-7xl mx-auto px-5 lg:px-8 py-10">


        {/* Success Screen */}

        {successOrder ? (

          <OrderSuccess

            order={successOrder}

            onHome={() =>
              navigate("/user-dashboard")
            }

            onOrders={() =>
              navigate("/order-history")
            }

          />

        ) : (

          <>


            {/* Heading */}

            <motion.div

              initial={
                reduceMotion
                  ? false
                  : { opacity: 0, y: 20 }
              }

              animate={{ opacity: 1, y: 0 }}

              className="mb-8"

            >

              <h1 className="text-3xl md:text-4xl font-bold flex items-center gap-3">

                <FiShoppingBag className="text-teal-300" />

                Checkout

              </h1>

              <p className="text-teal-200 mt-2">

                Complete your delivery and payment details.

              </p>

            </motion.div>


            {/* Checkout Progress */}

            <div className="flex flex-wrap items-center gap-3 text-sm mb-8">

              <span className="flex items-center gap-2 text-teal-300">

                <FiCheckCircle />

                Cart

              </span>

              <div className="w-8 h-px bg-teal-600" />

              <span className="bg-teal-500/15 border border-teal-400/30 text-teal-300 rounded-full px-4 py-2">

                Checkout

              </span>

              <div className="w-8 h-px bg-teal-800" />

              <span className="text-teal-200">

                Order Confirmation

              </span>

            </div>


            {/* Error */}

            {error && (

              <div
                role="alert"
                className="mb-6 p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-red-300"
              >

                <div className="flex gap-3">

                  <FiAlertCircle className="shrink-0 mt-1" />

                  <p>{error}</p>

                </div>


                {phase === "review" && (

                  <button

                    onClick={() =>
                      navigate("/order-history")
                    }

                    className="mt-4 font-semibold text-teal-300 hover:underline"

                  >

                    View Order History

                  </button>

                )}

              </div>

            )}


            <form

              onSubmit={handleCheckout}

              className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_370px] gap-6 items-start"

            >


              {/* LEFT SIDE */}

              <div className="space-y-6">


                {/* Delivery Details */}

                <motion.section

                  initial={
                    reduceMotion
                      ? false
                      : { opacity: 0, y: 25 }
                  }

                  animate={{ opacity: 1, y: 0 }}

                  transition={{
                    duration: reduceMotion ? 0 : 0.4,
                    delay: reduceMotion ? 0 : 0.1,
                  }}

                  className="mh-checkout-card p-6 md:p-8"

                >

                  <div className="flex items-center gap-3 mb-7">

                    <div className="bg-teal-500/15 text-teal-300 p-3 rounded-xl">

                      <FiMapPin size={24} />

                    </div>

                    <h2 className="text-xl font-bold">

                      Delivery Details

                    </h2>

                  </div>


                  {/* Phone Number */}

                  <div className="mb-6">

                    <label
                      htmlFor="checkout-phone"
                      className="block font-medium mb-3 text-teal-100"
                    >

                      Phone Number

                    </label>


                    <div className="relative">

                      <FiPhone className="absolute left-4 top-4 text-teal-300" />

                      <input

                        id="checkout-phone"

                        type="tel"

                        autoComplete="tel"

                        maxLength={15}

                        required

                        value={phone}

                        disabled={phase !== "idle"}

                        onChange={(e) =>
                          setPhone(e.target.value)
                        }

                        placeholder="Enter phone number"

                        className="mh-checkout-input w-full pl-12 pr-4 py-3.5 rounded-xl"

                      />

                    </div>

                  </div>


                  {/* Address */}

                  <div>

                    <label
                      htmlFor="checkout-address"
                      className="block font-medium mb-3 text-teal-100"
                    >

                      Delivery Address

                    </label>


                    <div className="relative">

                      <FiMapPin className="absolute top-4 left-4 text-teal-300" />

                      <textarea

                        id="checkout-address"

                        autoComplete="street-address"

                        value={address}

                        required

                        disabled={phase !== "idle"}

                        onChange={(e) =>
                          setAddress(e.target.value)
                        }

                        rows={5}

                        placeholder="House name, street, city, district and PIN code"

                        className="mh-checkout-input w-full pl-12 pr-4 py-3.5 rounded-xl resize-y"

                      />

                    </div>

                  </div>

                </motion.section>


                {/* Payment Method */}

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

                  className="mh-checkout-card p-6 md:p-8"

                >

                  <div className="flex items-center gap-3 mb-7">

                    <div className="bg-teal-500/15 rounded-xl p-3 text-teal-300">

                      <FiCreditCard size={24} />

                    </div>


                    <h2 className="text-xl font-bold">

                      Payment Method

                    </h2>

                  </div>


                  <fieldset className="space-y-4">

                    <legend className="sr-only">

                      Select payment method

                    </legend>


                    <PaymentOption

                      title="Cash on Delivery"

                      description="Pay when your order is delivered"

                      value="Cash on Delivery"

                      selected={
                        paymentMethod === "Cash on Delivery"
                      }

                      onChange={setPaymentMethod}

                      icon={FiTruck}

                      disabled={phase !== "idle"}

                    />


                    <PaymentOption

                      title="Online Payment"

                      description="Pay using Razorpay"

                      value="Online Payment"

                      selected={
                        paymentMethod === "Online Payment"
                      }

                      onChange={setPaymentMethod}

                      icon={FiCreditCard}

                      disabled={phase !== "idle"}

                    />

                  </fieldset>


                  {paymentMethod === "Online Payment" && (

                    <motion.div

                      initial={
                        reduceMotion
                          ? false
                          : { opacity: 0, y: -5 }
                      }

                      animate={{ opacity: 1, y: 0 }}

                      className="mt-5 rounded-xl bg-teal-500/10 border border-teal-500/20 p-4 text-sm text-teal-200"

                    >

                      <div className="flex items-start gap-3">

                        <FiLock className="shrink-0 mt-0.5" />

                        <p>

                          Payment is handled in the Razorpay
                          checkout window. MediHub verifies
                          the payment through the backend.

                        </p>

                      </div>


                      {!razorpayLoaded && !razorpayError && (

                        <p className="mt-3 text-yellow-300">

                          Loading payment service...

                        </p>

                      )}


                      {razorpayError && (

                        <div className="mt-3">

                          <p className="text-red-300">

                            Unable to load payment service.

                          </p>


                          <button

                            type="button"

                            onClick={() =>
                              setScriptAttempt(
                                (previous) => previous + 1
                              )
                            }

                            className="mt-2 text-teal-300 underline"

                          >

                            Retry Razorpay

                          </button>

                        </div>

                      )}

                    </motion.div>

                  )}

                </motion.section>

              </div>


              {/* RIGHT SIDE: ORDER SUMMARY */}

              <motion.aside

                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, x: 25 }
                }

                animate={{ opacity: 1, x: 0 }}

                transition={{
                  duration: reduceMotion ? 0 : 0.5,
                  delay: reduceMotion ? 0 : 0.25,
                }}

                className="mh-checkout-card p-6 lg:sticky lg:top-28"

              >

                <div className="flex items-center justify-between">

                  <h2 className="text-xl font-bold flex items-center gap-2">

                    <FiPackage className="text-teal-300" />

                    Order Summary

                  </h2>


                  <button

                    type="button"

                    onClick={fetchSummary}

                    disabled={
                      loading ||
                      summaryLoading ||
                      phase === "review"
                    }

                    aria-label="Refresh order summary"

                    className="text-teal-300 p-2 disabled:opacity-50"

                  >

                    <FiRefreshCw
                      className={
                        summaryLoading
                          ? "motion-safe:animate-spin"
                          : ""
                      }
                    />

                  </button>

                </div>


                {/* Cart Products */}

                <div className="mt-6 space-y-5">


                  {summaryLoading && cartItems.length === 0 && (

                    <p className="text-teal-200 text-sm">

                      Loading your order...

                    </p>

                  )}


                  {summaryError && (

                    <p
                      role="alert"
                      className="text-red-300 text-sm"
                    >

                      {summaryError}

                    </p>

                  )}


                  {!summaryLoading &&
                    !summaryError &&
                    cartItems.length === 0 && (

                      <p className="text-teal-200">

                        Your cart is empty.

                      </p>

                    )}


                  {cartItems.map((item) => (

                    <div

                      key={item.id}

                      className="flex items-center gap-3"

                    >


                      {/* Product Image */}

                      <div className="w-14 h-14 rounded-xl overflow-hidden bg-teal-950 flex items-center justify-center shrink-0">

                        {item.medicine?.image ? (

                          <img

                            src={item.medicine.image}

                            alt={item.medicine.name || "Medicine"}

                            className="w-full h-full object-contain bg-white"

                          />

                        ) : (

                          <FiImage
                            className="text-teal-400"
                            size={22}
                          />

                        )}

                      </div>


                      {/* Product Name */}

                      <div className="flex-1 min-w-0">

                        <p className="font-semibold text-sm break-words">

                          {item.medicine?.name || "Medicine"}

                        </p>

                        <p className="text-xs text-teal-300 mt-1">

                          Quantity: {item.quantity}

                        </p>


                        {!summaryLoading &&
                          !item.readiness?.eligible && (

                            <p className="text-xs text-yellow-300 mt-1">

                              Prescription or stock check required

                            </p>

                          )}

                      </div>


                      {/* Product Total */}

                      <p className="font-semibold text-sm text-teal-200">

                        {formatMoney(

                          Number(item.medicine?.price || 0) *

                          Number(item.quantity || 0)

                        )}

                      </p>

                    </div>

                  ))}

                </div>


                {/* Price Details */}

                <div className="mt-6 border-t border-teal-700/40 pt-6 space-y-3">

                  <div className="flex justify-between text-sm">

                    <span className="text-teal-200">

                      Total Quantity

                    </span>

                    <span>{totalQuantity}</span>

                  </div>


                  <div className="flex justify-between text-sm">

                    <span className="text-teal-200">

                      Subtotal

                    </span>

                    <span>

                      {formatMoney(totalAmount)}

                    </span>

                  </div>


                  <div className="border-t border-teal-700/40 pt-5 mt-5">

                    <p className="text-sm text-teal-200 mb-2">

                      {summaryError
                        ? "Last loaded total"
                        : "Estimated Total"}

                    </p>


                    <div aria-live="polite">

                      <motion.h2

                        key={totalAmount}

                        initial={
                          reduceMotion
                            ? false
                            : { opacity: 0.5, y: 5 }
                        }

                        animate={{ opacity: 1, y: 0 }}

                        className="text-3xl font-bold text-teal-300"

                      >

                        {formatMoney(totalAmount)}

                      </motion.h2>

                    </div>

                    <p className="text-xs text-teal-200 mt-2">

                      Final amount is calculated by the server.

                    </p>

                  </div>

                </div>


                {/* Eligibility Status */}

                <div

                  role="status"

                  className={`
                    mt-5 p-4 border rounded-xl text-sm

                    ${
                      canCheckout && !summaryLoading && !summaryError

                        ? "bg-green-500/10 border-green-500/20 text-green-300"

                        : "bg-yellow-500/10 border-yellow-500/20 text-yellow-300"
                    }
                  `}

                >

                  <div className="flex items-start gap-2">

                    {canCheckout && !summaryLoading ? (

                      <FiCheckCircle className="shrink-0 mt-1" />

                    ) : (

                      <FiAlertCircle className="shrink-0 mt-1" />

                    )}


                    <p>

                      {summaryLoading

                        ? "Checking cart availability..."

                        : summaryError

                          ? "Refresh the cart to check availability."

                          : canCheckout

                            ? "Your cart currently passes prescription and stock checks."

                            : "Please resolve cart issues before placing an order."}

                    </p>

                  </div>

                </div>


                {/* Place Order Button */}

                <motion.button

                  type="submit"

                  whileTap={
                    reduceMotion || loading
                      ? undefined
                      : { scale: 0.98 }
                  }

                  disabled={

                    phase !== "idle" ||

                    summaryLoading ||

                    Boolean(summaryError) ||

                    !canCheckout ||

                    (
                      paymentMethod === "Online Payment" &&
                      !razorpayLoaded
                    )

                  }

                  className="mh-place-order mt-6 py-4 w-full rounded-xl font-bold text-teal-950 flex items-center justify-center gap-3"

                >

                  {loading && (

                    <FiRefreshCw
                      className="motion-safe:animate-spin"
                    />

                  )}


                  {getButtonLabel()}


                  {!loading && phase === "idle" && (

                    <FiArrowRight size={20} />

                  )}

                </motion.button>


                {phase === "review" && (

                  <button

                    type="button"

                    onClick={() =>
                      navigate("/order-history")
                    }

                    className="mt-4 w-full rounded-xl border border-teal-500/40 py-3 text-teal-300 hover:bg-teal-500/10"

                  >

                    View Order History

                  </button>

                )}

              </motion.aside>

            </form>

          </>

        )}


        {/* Footer */}

        <footer className="text-center mt-12 py-5 text-sm text-teal-300/70">

          MediHub · Healthcare & Pharmacy Management

          <p className="text-xs mt-2">

            Development demo

          </p>

        </footer>

      </main>

    </div>

  );

}

export default Checkout;