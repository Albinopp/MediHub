import { useEffect, useState, useCallback } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { toast } from "react-toastify";

import {
  FiActivity,
  FiHeart,
  FiPlus,
  FiShoppingCart,
  FiPackage,
  FiFileText,
  FiSearch,
  FiRefreshCw,
  FiUser,
  FiLogOut,
  FiArrowRight,
  FiImage,
  FiShield,
  FiAlertCircle,
  FiX,
} from "react-icons/fi";

import api from "../services/api";
import NotificationBell from "../components/NotificationBell";


// ==========================================
// FORMAT PRICE
// ==========================================

const formatPrice = (price) =>
  Number(price).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });


// ==========================================
// MEDICINE AVAILABILITY
// ==========================================

function getMedicineStatus(medicine) {

  const now = new Date();

  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

  if (medicine.expiry_date < today) {

    return {
      available: false,
      label: "Expired",
    };

  }

  if (Number(medicine.stock) <= 0) {

    return {
      available: false,
      label: "Out of Stock",
    };

  }

  return {
    available: true,
    label: "In Stock",
  };

}


// ==========================================
// ANIMATED BACKGROUND
// ==========================================

function AnimatedBackground() {

  const reduceMotion = useReducedMotion();

  const floatingIcons = [
    { Icon: FiActivity, top: "10%", left: "7%", delay: 0 },
    { Icon: FiHeart, top: "35%", left: "4%", delay: 1 },
    { Icon: FiPlus, top: "20%", left: "90%", delay: 2 },
    { Icon: FiActivity, top: "65%", left: "93%", delay: 1 },
    { Icon: FiHeart, top: "85%", left: "8%", delay: 3 },
    { Icon: FiPlus, top: "75%", left: "75%", delay: 2 },
  ];

  return (

    <div
      aria-hidden="true"
      className="fixed inset-0 overflow-hidden pointer-events-none z-0"
    >

      {/* DARK GRADIENT */}

      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 5% 10%, #0D737780, transparent 45%), radial-gradient(circle at 95% 85%, #07598570, transparent 45%), #071B26",
        }}
      />


      {/* GRID PATTERN */}

      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(rgba(45,212,191,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(45,212,191,0.06) 1px, transparent 1px)",
          backgroundSize: "55px 55px",
        }}
      />


      {/* FLOATING HEALTHCARE ICONS */}

      {floatingIcons.map(({ Icon, top, left, delay }, index) => (

        <motion.div

          key={index}

          className="absolute text-teal-400/20"

          style={{ top, left }}

          animate={
            reduceMotion
              ? {}
              : {
                  y: [0, -20, 0],
                  rotate: [0, 8, 0],
                  opacity: [0.3, 0.7, 0.3],
                }
          }

          transition={{
            duration: 6,
            delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}

        >

          <Icon size={42} />

        </motion.div>

      ))}


      {/* ANIMATED BACKGROUND GLOW */}

      <motion.div

        className="absolute w-96 h-96 rounded-full bg-teal-500/10 blur-3xl"

        animate={
          reduceMotion
            ? {}
            : {
                x: [0, 90, 0],
                y: [0, 60, 0],
              }
        }

        transition={{
          duration: 12,
          repeat: Infinity,
          ease: "easeInOut",
        }}

      />

    </div>

  );

}


// ==========================================
// MEDICINE CARD COMPONENT
// ==========================================

function MedicineCard({
  medicine,
  addingId,
  onAddToCart,
  onUploadPrescription,
  index,
}) {

  const reduceMotion = useReducedMotion();

  const medicineStatus = getMedicineStatus(medicine);

  const available = medicineStatus.available;


  return (

    <motion.article

      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: 22 }
      }

      animate={{ opacity: 1, y: 0 }}

      transition={{
        duration: reduceMotion ? 0 : 0.4,
        delay: reduceMotion
          ? 0
          : Math.min(index * 0.07, 0.35),
      }}

      whileHover={
        reduceMotion
          ? {}
          : { y: -5 }
      }

      className="group bg-[#102735]/95 border border-teal-500/20 rounded-2xl overflow-hidden flex flex-col shadow-lg hover:border-teal-400/50 hover:shadow-teal-500/10 transition-shadow"

    >


      {/* MEDICINE IMAGE */}

      <div className="relative h-52 bg-[#173642] flex items-center justify-center p-5 overflow-hidden">

        {medicine.image ? (

          <motion.img

            src={medicine.image}

            alt={medicine.name}

            loading="lazy"

            whileHover={
              reduceMotion
                ? {}
                : { scale: 1.06 }
            }

            className="w-full h-full object-contain"

          />

        ) : (

          <div className="text-teal-200/50 flex flex-col items-center gap-3">

            <div className="bg-teal-500/10 rounded-2xl p-5">

              <FiImage size={34} />

            </div>

            <p className="text-xs">
              No image available
            </p>

          </div>

        )}


        {/* STOCK STATUS */}

        <div className={`absolute top-4 left-4 rounded-full px-3 py-1.5 text-xs font-semibold border ${
          available
            ? "bg-teal-950/90 border-teal-400/30 text-teal-300"
            : "bg-red-950/90 border-red-500/30 text-red-300"
        }`}>

          {medicineStatus.label}

        </div>

      </div>


      {/* MEDICINE CONTENT */}

      <div className="p-5 flex flex-col flex-1">

        <p className="text-xs uppercase tracking-wider text-teal-400 font-semibold mb-2">

          {medicine.category}

        </p>

        <h3 className="text-xl font-bold text-white">

          {medicine.name}

        </h3>


        {/* PRESCRIPTION REQUIREMENT */}

        {medicine.requires_prescription && (

          <div className="mt-3">

            <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs bg-amber-500/10 border border-amber-500/25 text-amber-300">

              <FiFileText size={13} />

              Prescription required

            </span>

            <button
              onClick={onUploadPrescription}
              className="flex items-center gap-2 mt-3 text-teal-300 hover:text-teal-100 text-sm font-medium"
            >

              Upload Prescription

              <FiArrowRight size={14} />

            </button>

          </div>

        )}


        {/* DESCRIPTION */}

        <p className="text-sm text-slate-300 leading-relaxed mt-4 mb-5">

          {medicine.description}

        </p>


        {/* PRICE AND STOCK */}

        <div className="mt-auto">

          <div className="flex justify-between items-center gap-3 mb-5">

            <div>

              <p className="text-xs text-slate-400">
                Price
              </p>

              <h3 className="text-2xl font-bold text-teal-100">

                ₹{formatPrice(medicine.price)}

              </h3>

            </div>

            <div className="text-right">

              <p className="text-xs text-slate-400">
                Stock
              </p>

              <p className="text-sm font-medium text-slate-200">

                {medicine.stock} units

              </p>

            </div>

          </div>


          {/* ADD TO CART BUTTON */}

          <motion.button

            whileTap={
              reduceMotion || !available || addingId !== null
                ? {}
                : { scale: 0.97 }
            }

            onClick={() => onAddToCart(medicine)}

            disabled={!available || addingId !== null}

            className="w-full bg-gradient-to-r from-teal-600 to-teal-500 hover:from-teal-500 hover:to-teal-400 disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed rounded-xl py-3.5 text-white font-semibold flex justify-center items-center gap-2 shadow-lg shadow-teal-500/10"

          >

            {addingId === medicine.id ? (

              <>

                <FiRefreshCw
                  size={18}
                  className="motion-safe:animate-spin"
                />

                Adding...

              </>

            ) : (

              <>

                <FiShoppingCart size={18} />

                {available
                  ? "Add to Cart"
                  : medicineStatus.label}

              </>

            )}

          </motion.button>

        </div>

      </div>

    </motion.article>

  );

}


// ==========================================
// USER DASHBOARD
// ==========================================

function UserDashboard() {

  const navigate = useNavigate();

  const reduceMotion = useReducedMotion();

  const [medicines, setMedicines] = useState([]);

  const [loading, setLoading] = useState(true);

  const [addingId, setAddingId] = useState(null);

  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");

  const [selectedCategory, setSelectedCategory] = useState("All");


  const token = localStorage.getItem("token");

  const isAdmin =
    localStorage.getItem("is_admin") === "true";

  const username =
    localStorage.getItem("username") || "Customer";


  // ==========================================
  // FETCH MEDICINES
  // ==========================================

  const fetchMedicines = useCallback(async () => {

    try {

      setLoading(true);

      setError("");

      const response = await api.get("medicines/");

      if (!Array.isArray(response.data)) {

        throw new Error("Invalid medicine response");

      }

      setMedicines(response.data);

    } catch {

      setError("Unable to load medicines. Please try again.");

      toast.error("Unable to load medicines");

    } finally {

      setLoading(false);

    }

  }, []);


  useEffect(() => {

    if (token && !isAdmin) {

      fetchMedicines();

    }

  }, [fetchMedicines, token, isAdmin]);


  // ==========================================
  // ADD TO CART
  // ==========================================

  const addToCart = async (medicine) => {

    if (addingId !== null) return;

    if (!getMedicineStatus(medicine).available) {

      toast.error("This medicine is unavailable");

      return;

    }

    if (!localStorage.getItem("token")) {

      toast.error("Please login again");

      navigate("/login");

      return;

    }

    try {

      setAddingId(medicine.id);

      await api.post("cart/", {
        medicine_id: medicine.id,
      });

      toast.success(`${medicine.name} added to cart`);

    } catch (err) {

      const message =
        err.response?.data?.error ||
        err.response?.data?.detail;

      toast.error(
        typeof message === "string"
          ? message
          : "Unable to add medicine to cart."
      );

    } finally {

      setAddingId(null);

    }

  };


  // ==========================================
  // LOGOUT
  // ==========================================

  const handleLogout = () => {

    localStorage.removeItem("token");

    localStorage.removeItem("username");

    localStorage.removeItem("is_admin");

    navigate("/login", { replace: true });

  };


  // ==========================================
  // CATEGORY FILTERS
  // ==========================================

  const categories = [

    "All",

    ...new Set(
      medicines
        .map((medicine) => medicine.category)
        .filter(Boolean)
    ),

  ];


  const filteredMedicines = medicines.filter((medicine) => {

    const matchesSearch = (medicine.name || "")
      .toLowerCase()
      .includes(searchTerm.trim().toLowerCase());

    const matchesCategory =
      selectedCategory === "All" ||
      medicine.category === selectedCategory;

    return matchesSearch && matchesCategory;

  });


  const clearFilters = () => {

    setSearchTerm("");

    setSelectedCategory("All");

  };


  // ==========================================
  // CUSTOMER ACCESS CONTROL
  // ==========================================

  if (!token) {

    return <Navigate to="/login" replace />;

  }

  if (isAdmin) {

    return <Navigate to="/dashboard" replace />;

  }


  // ==========================================
  // USER INTERFACE
  // ==========================================

  return (

    <div className="relative min-h-screen bg-[#071B26] text-slate-100">

      <AnimatedBackground />


      {/* ==================================== */}
      {/* NAVIGATION BAR */}
      {/* ==================================== */}

      <header className="relative z-30 bg-[#0B2230]/95 backdrop-blur-xl border-b border-teal-500/20">

        <div className="max-w-7xl mx-auto px-5 md:px-8 py-5 flex flex-wrap items-center justify-between gap-4">


          {/* LOGO */}

          <button
            onClick={clearFilters}
            className="flex items-center gap-3 text-left"
          >

            <motion.div

              animate={
                reduceMotion
                  ? {}
                  : {
                      boxShadow: [
                        "0 0 10px rgba(20,184,166,0.2)",
                        "0 0 24px rgba(20,184,166,0.5)",
                        "0 0 10px rgba(20,184,166,0.2)",
                      ],
                    }
              }

              transition={{
                duration: 4,
                repeat: Infinity,
                ease: "easeInOut",
              }}

              className="bg-gradient-to-br from-teal-400 to-teal-600 text-white p-3 rounded-xl"

            >

              <FiActivity size={28} />

            </motion.div>

            <div>

              <h1 className="text-2xl font-bold tracking-tight text-white">

                MediHub

              </h1>

              <p className="text-xs text-teal-300">

                Online Pharmacy

              </p>

            </div>

          </button>


          {/* HEADER ACTIONS */}

          <div className="flex flex-wrap items-center gap-3">

            <div className="text-slate-900">

              <NotificationBell />

            </div>


            <button
              onClick={() => navigate("/cart")}
              className="flex items-center gap-2 bg-teal-500/10 border border-teal-400/25 hover:bg-teal-500/20 text-teal-200 px-4 py-3 rounded-xl font-medium transition-colors"
            >

              <FiShoppingCart size={20} />

              My Cart

            </button>


            <div className="hidden sm:flex items-center gap-2">

              <div className="bg-teal-500/15 border border-teal-400/20 text-teal-200 p-3 rounded-full">

                <FiUser size={19} />

              </div>

              <span className="text-sm font-medium text-teal-100 max-w-32 truncate">

                {username}

              </span>

            </div>


            <button
              onClick={handleLogout}
              title="Logout"
              aria-label="Logout"
              className="p-3 rounded-xl text-slate-300 hover:bg-red-500/10 hover:text-red-300 transition-colors"
            >

              <FiLogOut size={21} />

            </button>

          </div>

        </div>

      </header>


      {/* ==================================== */}
      {/* MAIN CONTENT */}
      {/* ==================================== */}

      <main className="relative z-10 max-w-7xl mx-auto px-5 md:px-8 py-8">


        {/* ==================================== */}
        {/* HERO BANNER */}
        {/* ==================================== */}

        <motion.section

          initial={
            reduceMotion
              ? false
              : { opacity: 0, y: 20 }
          }

          animate={{ opacity: 1, y: 0 }}

          transition={{
            duration: reduceMotion ? 0 : 0.6,
          }}

          className="relative overflow-hidden bg-gradient-to-br from-[#105555]/95 via-[#103B43]/95 to-[#0B2534]/95 border border-teal-400/20 rounded-3xl p-7 md:p-12 mb-8 shadow-2xl"

        >


          {/* HERO BACKGROUND ICON */}

          <motion.div

            aria-hidden="true"

            animate={
              reduceMotion
                ? {}
                : {
                    y: [0, -15, 0],
                    rotate: [0, 5, 0],
                  }
            }

            transition={{
              duration: 6,
              repeat: Infinity,
              ease: "easeInOut",
            }}

            className="hidden md:flex absolute right-16 top-1/2 -translate-y-1/2 w-52 h-52 rounded-full border border-teal-400/20 bg-teal-400/5 items-center justify-center pointer-events-none"

          >

            <FiActivity
              size={110}
              className="text-teal-300/25"
            />

          </motion.div>


          {/* HERO CONTENT */}

          <div className="relative max-w-2xl">

            <p className="text-teal-300 text-sm font-medium mb-4">

              Hello, {username}

            </p>

            <h2 className="text-4xl md:text-5xl font-bold text-white leading-tight tracking-tight">

              Your health,

              <span className="block text-teal-300">

                simplified.

              </span>

            </h2>

            <p className="text-slate-300 mt-5 leading-relaxed max-w-lg">

              Explore medicines, manage prescriptions and
              track your orders from one convenient platform.

            </p>


            {/* SEARCH BAR */}

            <div className="relative max-w-xl mt-8">

              <FiSearch
                size={21}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-teal-300"
              />

              <input

                type="text"

                aria-label="Search medicines"

                placeholder="Search medicines..."

                value={searchTerm}

                onChange={(e) => setSearchTerm(e.target.value)}

                className="w-full bg-[#0A2533] border border-teal-400/30 text-white placeholder:text-slate-400 rounded-xl pl-12 pr-12 py-4 outline-none focus:ring-2 focus:ring-teal-400/50"

              />


              {searchTerm && (

                <button
                  onClick={() => setSearchTerm("")}
                  aria-label="Clear search"
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-white"
                >

                  <FiX size={20} />

                </button>

              )}

            </div>

          </div>

        </motion.section>


        {/* ==================================== */}
        {/* QUICK ACTIONS */}
        {/* ==================================== */}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-10">

          {[

            {
              title: "My Prescriptions",
              description: "Upload and review prescriptions",
              icon: FiFileText,
              path: "/upload-prescription",
            },

            {
              title: "My Orders",
              description: "Track your medicine orders",
              icon: FiPackage,
              path: "/order-history",
            },

            {
              title: "Shopping Cart",
              description: "Review your selected items",
              icon: FiShoppingCart,
              path: "/cart",
            },

          ].map((item, index) => {

            const Icon = item.icon;

            return (

              <motion.button

                key={item.title}

                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, y: 15 }
                }

                animate={{ opacity: 1, y: 0 }}

                transition={{
                  duration: reduceMotion ? 0 : 0.4,
                  delay: reduceMotion ? 0 : index * 0.1,
                }}

                whileHover={
                  reduceMotion
                    ? {}
                    : { y: -4 }
                }

                whileTap={
                  reduceMotion
                    ? {}
                    : { scale: 0.98 }
                }

                onClick={() => navigate(item.path)}

                className="flex items-center gap-4 p-5 bg-[#102D39]/95 border border-teal-500/20 hover:border-teal-400/50 rounded-2xl text-left shadow-lg hover:shadow-teal-500/10 transition-shadow"

              >

                <div className="p-4 rounded-xl bg-teal-500/15 text-teal-300 shrink-0">

                  <Icon size={25} />

                </div>

                <div className="flex-1">

                  <h3 className="font-bold text-white">

                    {item.title}

                  </h3>

                  <p className="text-xs text-slate-300 mt-1">

                    {item.description}

                  </p>

                </div>

                <FiArrowRight
                  size={18}
                  className="text-teal-300 shrink-0"
                />

              </motion.button>

            );

          })}

        </div>


        {/* ==================================== */}
        {/* CATEGORY FILTERS */}
        {/* ==================================== */}

        <section className="mb-8">

          <h2 className="text-xl font-bold text-white mb-5">

            Shop by Category

          </h2>

          <div className="flex flex-wrap gap-3">

            {categories.map((category) => (

              <motion.button

                key={category}

                aria-pressed={selectedCategory === category}

                whileTap={
                  reduceMotion
                    ? {}
                    : { scale: 0.95 }
                }

                onClick={() => setSelectedCategory(category)}

                className={`px-5 py-2.5 border rounded-full text-sm font-semibold transition-colors ${
                  selectedCategory === category
                    ? "bg-teal-500 text-teal-950 border-teal-400 shadow-lg shadow-teal-500/20"
                    : "bg-[#102D39] border-teal-500/20 text-teal-100 hover:border-teal-400/50"
                }`}

              >

                {category === "All"
                  ? "All Medicines"
                  : category}

              </motion.button>

            ))}

          </div>

        </section>


        {/* ==================================== */}
        {/* AVAILABLE MEDICINES */}
        {/* ==================================== */}

        <section>

          <div className="flex flex-wrap justify-between items-center gap-4 mb-6">

            <div>

              <h2 className="text-2xl md:text-3xl font-bold text-white">

                Available Medicines

              </h2>

              {!loading && !error && (

                <p className="text-sm text-slate-300 mt-2">

                  Showing {filteredMedicines.length} of{" "}
                  {medicines.length} medicines

                </p>

              )}

            </div>


            <div className="flex items-center gap-3">

              {(searchTerm || selectedCategory !== "All") && (

                <button
                  onClick={clearFilters}
                  className="text-sm text-teal-300 hover:text-white"
                >

                  Clear Filters

                </button>

              )}

              <button

                disabled={loading || addingId !== null}

                onClick={fetchMedicines}

                className="flex items-center gap-2 px-4 py-3 bg-[#102D39] border border-teal-500/25 rounded-xl text-teal-200 hover:bg-teal-500/15 disabled:opacity-50"

              >

                <FiRefreshCw

                  size={17}

                  className={
                    loading ? "motion-safe:animate-spin" : ""
                  }

                />

                Refresh

              </button>

            </div>

          </div>


          {/* ERROR STATE */}

          {error && (

            <div
              role="alert"
              className="flex items-center gap-3 p-5 bg-red-500/10 border border-red-500/25 text-red-300 rounded-xl mb-6"
            >

              <FiAlertCircle size={22} />

              {error}

            </div>

          )}


          {/* LOADING SKELETON */}

          {loading && (

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">

              {[1, 2, 3, 4].map((item) => (

                <div

                  key={item}

                  className="bg-[#102D39] border border-teal-500/20 rounded-2xl overflow-hidden motion-safe:animate-pulse"

                >

                  <div className="h-52 bg-teal-800/30" />

                  <div className="p-5 space-y-4">

                    <div className="h-4 rounded bg-teal-800/40 w-1/3" />

                    <div className="h-6 rounded bg-teal-800/40 w-3/4" />

                    <div className="h-4 rounded bg-teal-800/40" />

                    <div className="h-11 rounded-xl bg-teal-800/40" />

                  </div>

                </div>

              ))}

            </div>

          )}


          {/* EMPTY STATE */}

          {!loading && !error &&
            filteredMedicines.length === 0 && (

              <div className="bg-[#102D39] border border-teal-500/20 rounded-2xl text-center py-16">

                <FiSearch
                  size={45}
                  className="mx-auto text-teal-400/50 mb-5"
                />

                <h3 className="text-xl font-semibold text-white">

                  No medicines found

                </h3>

                <p className="text-slate-300 mt-2">

                  Try another medicine name or category.

                </p>

                <button
                  onClick={clearFilters}
                  className="mt-6 bg-teal-600 hover:bg-teal-500 text-white px-5 py-3 rounded-xl"
                >

                  Clear Filters

                </button>

              </div>

            )}


          {/* MEDICINE CARDS */}

          {!loading && !error &&
            filteredMedicines.length > 0 && (

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">

                {filteredMedicines.map((medicine, index) => (

                  <MedicineCard

                    key={medicine.id}

                    medicine={medicine}

                    index={index}

                    addingId={addingId}

                    onAddToCart={addToCart}

                    onUploadPrescription={() =>
                      navigate("/upload-prescription")
                    }

                  />

                ))}

              </div>

            )}

        </section>


        {/* ==================================== */}
        {/* PRESCRIPTION NOTICE */}
        {/* ==================================== */}

        <div className="mt-10 bg-teal-500/10 border border-teal-500/20 rounded-2xl p-5 flex items-start gap-3">

          <FiShield
            size={23}
            className="text-teal-300 shrink-0"
          />

          <p className="text-sm text-teal-100 leading-relaxed">

            Prescription-required medicines remain subject
            to manual review and authorization before
            checkout.

          </p>

        </div>

      </main>


      {/* ==================================== */}
      {/* FOOTER */}
      {/* ==================================== */}

      <footer className="relative z-10 bg-[#0B2230]/90 border-t border-teal-500/20 mt-10">

        <div className="max-w-7xl mx-auto px-5 md:px-8 py-6 flex flex-wrap justify-between items-center gap-4">

          <div className="flex items-center gap-2 text-teal-300">

            <FiActivity size={23} />

            <span className="font-bold">

              MediHub

            </span>

          </div>

          <p className="text-xs text-slate-400">

            Development demo — fictional test data only.

          </p>

          <p className="text-xs text-slate-400">

            © {new Date().getFullYear()} MediHub

          </p>

        </div>

      </footer>

    </div>

  );

}

export default UserDashboard;