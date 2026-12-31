import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { toast } from "react-toastify";
import { motion, useReducedMotion } from "framer-motion";

import api from "../services/api";
import DashboardAnalytics from "../components/DashboardAnalytics";

import {
  FiActivity,
  FiGrid,
  FiLayers,
  FiPackage,
  FiFileText,
  FiCreditCard,
  FiAlertTriangle,
  FiLogOut,
  FiMenu,
  FiX,
  FiPlus,
  FiSearch,
  FiEdit2,
  FiTrash2,
  FiRefreshCw,
  FiUser,
  FiImage,
  FiTrendingUp,
  FiTrendingDown,
  FiArrowRight,
} from "react-icons/fi";


// ==================================================
// DASHBOARD STYLES
// ==================================================

const styles = `
  .mh-admin {
    background: linear-gradient(
      135deg,
      #062d30,
      #052522,
      #071c25
    );
    color: #ecfdf5;
    min-height: 100vh;
    isolation: isolate;
    position: relative;
  }

  .mh-admin::before {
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

  .mh-card {
    background: linear-gradient(
      135deg,
      rgba(13, 75, 75, 0.65),
      rgba(7, 45, 45, 0.85)
    );
    border: 1px solid rgba(45, 212, 191, 0.15);
    border-radius: 18px;
    transition: border-color 0.3s ease, box-shadow 0.3s ease;
  }

  .mh-card:hover {
    border-color: rgba(45, 212, 191, 0.45);
    box-shadow: 0 8px 30px rgba(20, 184, 166, 0.08);
  }

  .mh-sidebar {
    background: linear-gradient(180deg, #0b4546, #042927);
    border-right: 1px solid rgba(45, 212, 191, 0.12);
  }

  .mh-glow {
    animation: mhGlow 3s ease-in-out infinite;
  }

  .mh-background-glow {
    position: fixed;
    width: 450px;
    height: 450px;
    border-radius: 50%;
    background: rgba(13, 148, 136, 0.12);
    filter: blur(110px);
    top: -180px;
    right: -100px;
    pointer-events: none;
    z-index: -1;
    animation: mhFloat 10s ease-in-out infinite alternate;
  }

  .mh-spin {
    animation: mhSpin 1s linear infinite;
  }

  .mh-nav {
    transition: all 0.25s ease;
  }

  .mh-nav:hover {
    background: rgba(45, 212, 191, 0.1);
    color: #5eead4;
  }

  .mh-nav-active {
    color: #042f2e;
    background: linear-gradient(135deg, #2dd4bf, #06b6d4);
    box-shadow: 0 5px 22px rgba(20, 184, 166, 0.22);
  }

  .mh-nav-active:hover {
    color: #042f2e;
    background: #5eead4;
  }

  .mh-table tbody tr {
    transition: background 0.2s ease;
  }

  .mh-table tbody tr:hover {
    background: rgba(45, 212, 191, 0.06);
  }

  /* Dark theme for the existing analytics component */

  .mh-analytics .bg-white,
  .mh-analytics .bg-gray-100,
  .mh-analytics .bg-gray-50 {
    background: #0d3639 !important;
    border: 1px solid rgba(45, 212, 191, 0.12);
  }

  .mh-analytics .text-black,
  .mh-analytics .text-gray-900,
  .mh-analytics .text-gray-800 {
    color: #f0fdfa !important;
  }

  .mh-analytics .text-gray-700,
  .mh-analytics .text-gray-600,
  .mh-analytics .text-gray-500 {
    color: #a7d3cf !important;
  }

  .mh-analytics .text-green-600,
  .mh-analytics .text-green-700 {
    color: #34d399 !important;
  }

  .mh-analytics .text-blue-600,
  .mh-analytics .text-blue-700 {
    color: #67e8f9 !important;
  }

  .mh-analytics .text-purple-600,
  .mh-analytics .text-purple-700 {
    color: #c4b5fd !important;
  }

  .mh-admin ::-webkit-scrollbar {
    width: 7px;
    height: 7px;
  }

  .mh-admin ::-webkit-scrollbar-thumb {
    background: #115e59;
    border-radius: 10px;
  }

  @keyframes mhGlow {
    0%, 100% {
      box-shadow: 0 0 15px rgba(20, 184, 166, 0.25);
    }
    50% {
      box-shadow: 0 0 35px rgba(20, 184, 166, 0.55);
    }
  }

  @keyframes mhFloat {
    from {
      transform: translate(0, 0);
    }
    to {
      transform: translate(-120px, 150px);
    }
  }

  @keyframes mhSpin {
    to {
      transform: rotate(360deg);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .mh-admin *,
    .mh-admin *::before,
    .mh-admin *::after {
      animation: none !important;
      transition: none !important;
      scroll-behavior: auto !important;
    }
  }
`;


// ==================================================
// HELPER FUNCTIONS
// ==================================================

const formatMoney = (value) =>
  Number(value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });


const formatNumber = (value) =>
  Number(value || 0).toLocaleString("en-IN");


const getToday = () => {
  const date = new Date();

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};


const getMedicineStatus = (medicine) => {

  if (
    medicine.expiry_date &&
    medicine.expiry_date < getToday()
  ) {
    return {
      label: "Expired",
      color: "bg-red-500/10 text-red-300",
    };
  }

  if (Number(medicine.stock) === 0) {
    return {
      label: "Out of Stock",
      color: "bg-red-500/10 text-red-300",
    };
  }

  if (Number(medicine.stock) <= 10) {
    return {
      label: "Low Stock",
      color: "bg-yellow-500/10 text-yellow-300",
    };
  }

  return {
    label: "In Stock",
    color: "bg-emerald-500/10 text-emerald-300",
  };
};


// ==================================================
// ANIMATED NUMBER COMPONENT
// ==================================================

function AnimatedNumber({ value, currency = false }) {

  const reduceMotion = useReducedMotion();

  const target = Number(value) || 0;

  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {

    if (reduceMotion) return;

    let animationId;

    const startTime = performance.now();
    const duration = 1200;

    const animate = (currentTime) => {

      const progress = Math.min(
        (currentTime - startTime) / duration,
        1
      );

      const easedProgress =
        1 - Math.pow(1 - progress, 3);

      setDisplayValue(target * easedProgress);

      if (progress < 1) {
        animationId = requestAnimationFrame(animate);
      }
    };

    animationId = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(animationId);

  }, [target, reduceMotion]);

  const currentValue = reduceMotion
    ? target
    : displayValue;

  const format = currency
    ? formatMoney
    : (number) => formatNumber(Math.round(number));

  return (
    <>
      <span aria-hidden="true">
        {format(currentValue)}
      </span>

      <span className="sr-only">
        {format(target)}
      </span>
    </>
  );
}


// ==================================================
// ANIMATED STAT CARD
// ==================================================

function StatCard({
  title,
  value,
  icon: Icon,
  color,
  currency = false,
  delay = 0,
}) {

  const reduceMotion = useReducedMotion();

  return (
    <motion.div

      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: 30 }
      }

      animate={{ opacity: 1, y: 0 }}

      transition={{
        duration: reduceMotion ? 0 : 0.5,
        delay: reduceMotion ? 0 : delay,
      }}

      whileHover={
        reduceMotion ? undefined : { y: -5 }
      }

      className="mh-card p-6"

    >

      <div className="flex items-center justify-between gap-3">

        <p className="text-teal-200 font-medium text-sm">
          {title}
        </p>

        <div className={`p-3 rounded-xl ${color}`}>
          <Icon size={23} />
        </div>

      </div>

      <h2 className="text-3xl font-bold mt-5 break-words">

        <AnimatedNumber
          value={value}
          currency={currency}
        />

      </h2>

    </motion.div>
  );
}


// ==================================================
// SIDEBAR COMPONENT
// ==================================================

function Sidebar({
  activeSection,
  onNavigate,
  onLogout,
  username,
  open,
  onClose,
}) {

  const navigation = [
    {
      name: "Overview",
      icon: FiGrid,
      key: "overview",
    },
    {
      name: "Medicines",
      icon: FiLayers,
      key: "medicines",
    },
    {
      name: "Prescriptions",
      icon: FiFileText,
      key: "prescriptions",
    },
    {
      name: "Orders",
      icon: FiPackage,
      key: "orders",
    },
  ];

  return (
    <>

      {/* Mobile Overlay */}

      {open && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={onClose}
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
        />
      )}


      {/* Sidebar */}

      <aside
        className={`
          mh-sidebar
          fixed top-0 left-0 bottom-0
          w-64 z-50
          flex flex-col
          transition-transform duration-300
          ${open ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0
        `}
      >

        {/* Logo */}

        <div className="flex items-center gap-3 px-6 py-8">

          <div className="mh-glow bg-teal-400 text-teal-950 rounded-2xl p-3">

            <FiActivity size={29} />

          </div>

          <div>

            <h1 className="text-2xl font-bold">
              MediHub
            </h1>

            <p className="text-teal-300 text-xs">
              Administration
            </p>

          </div>

          <button
            onClick={onClose}
            aria-label="Close sidebar"
            className="lg:hidden ml-auto"
          >
            <FiX size={21} />
          </button>

        </div>


        {/* Navigation */}

        <nav className="px-4 mt-6 space-y-3">

          {navigation.map((item) => {

            const Icon = item.icon;

            return (

              <button
                key={item.key}

                onClick={() => {
                  onNavigate(item.key);
                  onClose();
                }}

                aria-current={
                  activeSection === item.key
                    ? "page"
                    : undefined
                }

                className={`
                  mh-nav
                  w-full flex items-center gap-4
                  px-4 py-4 rounded-xl
                  font-medium text-left

                  ${
                    activeSection === item.key
                      ? "mh-nav-active"
                      : "text-teal-200"
                  }
                `}
              >

                <Icon size={21} />

                {item.name}

              </button>

            );
          })}

        </nav>


        {/* Administrator Profile */}

        <div className="mt-auto p-4">

          <div className="border-t border-teal-800/60 pt-5">

            <div className="flex items-center gap-3 mb-5">

              <div className="bg-teal-800 rounded-full p-3">

                <FiUser
                  size={21}
                  className="text-teal-200"
                />

              </div>

              <div className="min-w-0">

                <p className="font-semibold truncate">
                  {username}
                </p>

                <p className="text-teal-300 text-sm">
                  Administrator
                </p>

              </div>

            </div>

            <button
              onClick={onLogout}
              className="mh-nav flex items-center gap-3 text-teal-200 w-full p-3 rounded-xl"
            >

              <FiLogOut size={21} />

              Logout

            </button>

          </div>

        </div>

      </aside>

    </>
  );
}


// ==================================================
// STOCK HIGHLIGHT CARD
// ==================================================

function StockCard({
  title,
  medicine,
  lowest = false,
}) {

  const Icon = lowest
    ? FiTrendingDown
    : FiTrendingUp;

  return (
    <div className="mh-card p-6">

      <div className="flex items-center justify-between">

        <p className="text-teal-200">
          {title}
        </p>

        <Icon
          size={24}
          className={
            lowest
              ? "text-yellow-300"
              : "text-teal-300"
          }
        />

      </div>

      {medicine ? (

        <>

          <h2
            className={`
              text-2xl font-bold mt-4
              ${
                lowest
                  ? "text-yellow-300"
                  : "text-teal-300"
              }
            `}
          >
            {medicine.name}
          </h2>

          <p className="mt-3 text-teal-100">
            Stock: {medicine.stock}
          </p>

          <p className="text-teal-300 text-sm mt-1">
            {medicine.category}
          </p>

        </>

      ) : (

        <p className="mt-6 text-teal-200">
          No medicines available.
        </p>

      )}

    </div>
  );
}


// ==================================================
// CATEGORY STOCK CHART
// ==================================================

function CategoryChart({ medicines }) {

  const reduceMotion = useReducedMotion();

  const categories = useMemo(() => {

    const totals = new Map();

    medicines.forEach((medicine) => {

      const category = medicine.category || "Other";

      totals.set(
        category,
        (totals.get(category) || 0) +
          Number(medicine.stock || 0)
      );

    });

    return Array.from(
      totals,
      ([name, stock]) => ({ name, stock })
    ).sort((a, b) => b.stock - a.stock);

  }, [medicines]);

  const maximum = Math.max(
    1,
    ...categories.map((category) => category.stock)
  );

  return (

    <div className="mh-card p-6">

      <h2 className="text-xl font-semibold mb-6">
        Stock by Category
      </h2>

      {categories.length === 0 ? (

        <p className="text-teal-200">
          No inventory data available.
        </p>

      ) : (

        <div className="space-y-6">

          {categories.map((category, index) => (

            <div key={category.name}>

              <div className="flex justify-between mb-2 text-sm">

                <span className="text-teal-100">
                  {category.name}
                </span>

                <span className="font-semibold text-teal-300">
                  {formatNumber(category.stock)}
                </span>

              </div>

              <div className="h-3 bg-teal-950 rounded-full overflow-hidden">

                <motion.div

                  initial={
                    reduceMotion
                      ? false
                      : { width: 0 }
                  }

                  animate={{
                    width: `${
                      (category.stock / maximum) * 100
                    }%`,
                  }}

                  transition={{
                    duration: reduceMotion ? 0 : 1,
                    delay: reduceMotion ? 0 : index * 0.1,
                  }}

                  className="h-full rounded-full bg-gradient-to-r from-teal-500 to-cyan-300"

                />

              </div>

            </div>

          ))}

        </div>

      )}

    </div>

  );
}


// ==================================================
// MEDICINE TABLE
// ==================================================

function MedicineTable({
  medicines,
  search,
  setSearch,
  onAdd,
  onEdit,
  onDelete,
  deletingId,
}) {

  const filteredMedicines = useMemo(() => {

    const term = search.toLowerCase().trim();

    return medicines.filter((medicine) => {

      return (
        String(medicine.name || "")
          .toLowerCase()
          .includes(term) ||

        String(medicine.category || "")
          .toLowerCase()
          .includes(term)
      );

    });

  }, [medicines, search]);

  return (

    <div className="mh-card overflow-hidden">

      {/* Table Header */}

      <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">

        <div>

          <h2 className="text-xl font-bold">
            Medicine Inventory
          </h2>

          <p className="text-teal-300 text-sm mt-1">
            {filteredMedicines.length} medicines
          </p>

        </div>

        <div className="flex flex-col sm:flex-row gap-3">

          <div className="relative">

            <FiSearch className="absolute left-3 top-3.5 text-teal-400" />

            <input
              type="search"
              aria-label="Search medicines"
              placeholder="Search medicine..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-teal-950/60 border border-teal-800 rounded-xl py-3 pl-10 pr-4 outline-none focus:border-teal-400 text-white placeholder:text-teal-500 w-full"
            />

          </div>

          <button
            onClick={onAdd}
            className="bg-teal-400 hover:bg-teal-300 text-teal-950 font-semibold px-5 py-3 rounded-xl flex items-center justify-center gap-2 transition"
          >

            <FiPlus />

            Add Medicine

          </button>

        </div>

      </div>


      {/* Table */}

      <div className="overflow-x-auto">

        <table className="mh-table w-full text-sm text-left min-w-[1050px]">

          <thead className="bg-teal-950/70 text-teal-300">

            <tr>

              {[
                "Image",
                "Medicine",
                "Description",
                "Price",
                "Stock",
                "Category",
                "Expiry Date",
                "Status",
                "Action",
              ].map((heading) => (

                <th
                  key={heading}
                  scope="col"
                  className="px-5 py-4 font-semibold whitespace-nowrap"
                >
                  {heading}
                </th>

              ))}

            </tr>

          </thead>

          <tbody>

            {filteredMedicines.length === 0 ? (

              <tr>

                <td
                  colSpan={9}
                  className="text-center py-14 text-teal-300"
                >
                  No medicines found.
                </td>

              </tr>

            ) : (

              filteredMedicines.map((medicine) => {

                const status = getMedicineStatus(medicine);

                return (

                  <tr
                    key={medicine.id}
                    className="border-b border-teal-800/30"
                  >

                    {/* Image */}

                    <td className="px-5 py-4">

                      <div className="w-14 h-14 rounded-xl bg-teal-950 flex items-center justify-center overflow-hidden">

                        {medicine.image ? (

                          <img
                            src={medicine.image}
                            alt={medicine.name}
                            className="w-full h-full object-contain"
                            loading="lazy"
                          />

                        ) : (

                          <FiImage
                            size={24}
                            className="text-teal-500"
                          />

                        )}

                      </div>

                    </td>


                    {/* Name */}

                    <td className="px-5 py-4">

                      <p className="font-semibold text-white">
                        {medicine.name}
                      </p>

                      {medicine.requires_prescription && (

                        <span className="text-xs text-yellow-300">
                          Prescription required
                        </span>

                      )}

                    </td>


                    {/* Description */}

                    <td className="px-5 py-4 text-teal-100 max-w-52">

                      <p className="line-clamp-2">
                        {medicine.description}
                      </p>

                    </td>


                    {/* Price */}

                    <td className="px-5 py-4 whitespace-nowrap font-medium text-teal-200">

                      {formatMoney(medicine.price)}

                    </td>


                    {/* Stock */}

                    <td className="px-5 py-4">

                      {medicine.stock}

                    </td>


                    {/* Category */}

                    <td className="px-5 py-4 text-teal-200">

                      {medicine.category}

                    </td>


                    {/* Expiry Date */}

                    <td className="px-5 py-4 whitespace-nowrap">

                      {medicine.expiry_date}

                    </td>


                    {/* Status */}

                    <td className="px-5 py-4">

                      <span
                        className={`
                          px-3 py-1.5
                          rounded-full text-xs
                          whitespace-nowrap
                          ${status.color}
                        `}
                      >

                        {status.label}

                      </span>

                    </td>


                    {/* Actions */}

                    <td className="px-5 py-4">

                      <div className="flex gap-2">

                        <button
                          onClick={() => onEdit(medicine.id)}
                          title="Edit medicine"
                          aria-label={`Edit ${medicine.name}`}
                          disabled={deletingId !== null}
                          className="p-2.5 bg-yellow-500/10 text-yellow-300 rounded-lg hover:bg-yellow-500/20 transition disabled:opacity-50"
                        >

                          <FiEdit2 size={17} />

                        </button>

                        <button
                          onClick={() => onDelete(medicine)}
                          title="Delete medicine"
                          aria-label={`Delete ${medicine.name}`}
                          disabled={deletingId !== null}
                          className="p-2.5 bg-red-500/10 text-red-300 rounded-lg hover:bg-red-500/20 transition disabled:opacity-50"
                        >

                          {deletingId === medicine.id ? (

                            <FiRefreshCw
                              size={17}
                              className="mh-spin"
                            />

                          ) : (

                            <FiTrash2 size={17} />

                          )}

                        </button>

                      </div>

                    </td>

                  </tr>

                );

              })

            )}

          </tbody>

        </table>

      </div>

    </div>

  );
}


// ==================================================
// MAIN ADMIN DASHBOARD
// ==================================================

function Dashboard() {

  const navigate = useNavigate();

  const reduceMotion = useReducedMotion();

  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [activeSection, setActiveSection] =
    useState("overview");

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [analyticsKey, setAnalyticsKey] = useState(0);

  const [deletingId, setDeletingId] = useState(null);


  const username =
    localStorage.getItem("username") || "Admin";

  const token = localStorage.getItem("token");

  const isAdmin =
    localStorage.getItem("is_admin") === "true";


  // ==================================================
  // FETCH MEDICINES
  // ==================================================

  const fetchMedicines = useCallback(async () => {

    try {

      setLoading(true);
      setError("");

      const response = await api.get("medicines/");

      let data = response.data;

      if (Array.isArray(data)) {

        setMedicines(data);

      } else if (Array.isArray(data.results)) {

        const allMedicines = [...data.results];

        let page = 1;

        while (data.next) {

          page += 1;

          const nextResponse = await api.get(
            "medicines/",
            { params: { page } }
          );

          data = nextResponse.data;

          allMedicines.push(...data.results);

        }

        setMedicines(allMedicines);

      } else {

        throw new Error("Unexpected medicine response.");

      }

    } catch (error) {

      console.error(error);

      setError("Unable to load medicines. Please try again.");

    } finally {

      setLoading(false);

    }

  }, []);


  useEffect(() => {

    if (token && isAdmin) {

      fetchMedicines();

    }

  }, [fetchMedicines, token, isAdmin]);


  // ==================================================
  // INVENTORY CALCULATIONS
  // ==================================================

  const stats = useMemo(() => {

    const totalStock = medicines.reduce(
      (total, medicine) =>
        total + Number(medicine.stock || 0),
      0
    );

    const inventoryValue = medicines.reduce(
      (total, medicine) =>
        total +
        Number(medicine.price || 0) *
        Number(medicine.stock || 0),
      0
    );

    const lowStock = medicines.filter(
      (medicine) => Number(medicine.stock) <= 10
    ).length;

    const highestStockMedicine =
      medicines.length > 0
        ? medicines.reduce((highest, current) =>
            Number(current.stock) > Number(highest.stock)
              ? current
              : highest
          )
        : null;

    const lowestStockMedicine =
      medicines.length > 0
        ? medicines.reduce((lowest, current) =>
            Number(current.stock) < Number(lowest.stock)
              ? current
              : lowest
          )
        : null;

    return {
      totalStock,
      inventoryValue,
      lowStock,
      totalMedicines: medicines.length,
      highestStockMedicine,
      lowestStockMedicine,
    };

  }, [medicines]);


  // ==================================================
  // DELETE MEDICINE
  // ==================================================

  const handleDelete = async (medicine) => {

    if (deletingId !== null) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete ${medicine.name}?`
    );

    if (!confirmed) return;

    try {

      setDeletingId(medicine.id);

      await api.delete(`medicines/${medicine.id}/`);

      setMedicines((previous) =>
        previous.filter(
          (item) => item.id !== medicine.id
        )
      );

      setAnalyticsKey((previous) => previous + 1);

      toast.success("Medicine deleted successfully");

    } catch (error) {

      console.error(error);

      toast.error(
        "Unable to delete medicine. It may be linked to existing records."
      );

    } finally {

      setDeletingId(null);

    }

  };


  // ==================================================
  // NAVIGATION
  // ==================================================

  const handleNavigation = (section) => {

    if (section === "prescriptions") {

      navigate("/admin-prescriptions");

    } else if (section === "orders") {

      navigate("/admin-orders");

    } else {

      setActiveSection(section);

      window.scrollTo({
        top: 0,
        behavior: reduceMotion ? "auto" : "smooth",
      });

    }

  };


  // ==================================================
  // REFRESH DASHBOARD
  // ==================================================

  const handleRefresh = async () => {

    await fetchMedicines();

    setAnalyticsKey((previous) => previous + 1);

  };


  // ==================================================
  // LOGOUT
  // ==================================================

  const handleLogout = () => {

    localStorage.removeItem("token");
    localStorage.removeItem("username");
    localStorage.removeItem("is_admin");

    toast.success("Logged out successfully");

    navigate("/login", { replace: true });

  };


  // ==================================================
  // ACCESS CONTROL
  // ==================================================

  if (!token) {

    return <Navigate to="/login" replace />;

  }

  if (!isAdmin) {

    return <Navigate to="/user-dashboard" replace />;

  }


  // ==================================================
  // DASHBOARD UI
  // ==================================================

  return (

    <div className="mh-admin">

      <style>{styles}</style>

      <div
        className="mh-background-glow"
        aria-hidden="true"
      />


      {/* Sidebar */}

      <Sidebar
        activeSection={activeSection}
        onNavigate={handleNavigation}
        onLogout={handleLogout}
        username={username}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />


      {/* Main Content */}

      <main className="lg:ml-64 min-h-screen">


        {/* Header */}

        <header className="sticky top-0 z-30 bg-[#082f30]/95 backdrop-blur-xl border-b border-teal-800/40 px-5 lg:px-8 py-5">

          <div className="flex flex-wrap items-center justify-between gap-4">

            <div className="flex items-center gap-4">

              <button
                aria-label="Open sidebar"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden text-teal-300"
              >

                <FiMenu size={26} />

              </button>

              <div>

                <h1 className="text-2xl font-bold">

                  {activeSection === "overview"
                    ? "Dashboard"
                    : "Medicines"}

                </h1>

                <p className="text-teal-300 text-sm mt-1">
                  Welcome back, {username}
                </p>

              </div>

            </div>


            {/* Header Buttons */}

            <div className="flex items-center gap-3">

              <button
                onClick={handleRefresh}
                disabled={loading || deletingId !== null}
                className="flex items-center gap-2 bg-teal-900/70 border border-teal-700/60 hover:bg-teal-800 px-4 py-3 rounded-xl text-teal-100 transition disabled:opacity-50"
              >

                <FiRefreshCw
                  className={loading ? "mh-spin" : ""}
                />

                Refresh

              </button>


              <motion.button
                whileHover={
                  reduceMotion ? undefined : { scale: 1.03 }
                }

                whileTap={
                  reduceMotion ? undefined : { scale: 0.97 }
                }

                onClick={() => navigate("/add-medicine")}

                className="bg-teal-400 hover:bg-teal-300 text-teal-950 font-semibold rounded-xl px-5 py-3 flex items-center gap-2 shadow-lg shadow-teal-500/10"

              >

                <FiPlus size={19} />

                Add Medicine

              </motion.button>

            </div>

          </div>

        </header>


        {/* Dashboard Content */}

        <div className="p-5 lg:p-8 space-y-8">


          {/* Error Message */}

          {error && (

            <div
              role="alert"
              className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-300 flex items-center gap-3"
            >

              <FiAlertTriangle size={20} />

              {error}

            </div>

          )}


          {/* Loading Animation */}

          {loading ? (

            <div
              className="flex flex-col items-center justify-center min-h-[60vh]"
              role="status"
            >

              <div className="mh-glow rounded-2xl bg-teal-400 text-teal-950 p-5">

                <FiRefreshCw
                  size={30}
                  className="mh-spin"
                />

              </div>

              <p className="text-teal-200 mt-5">
                Loading dashboard...
              </p>

            </div>

          ) : error && medicines.length === 0 ? (

            <div className="mh-card p-12 text-center">

              <button
                onClick={handleRefresh}
                className="bg-teal-400 text-teal-950 px-5 py-3 rounded-xl font-semibold"
              >
                Try Again
              </button>

            </div>

          ) : (

            <>

              {/* OVERVIEW SECTION */}

              {activeSection === "overview" && (

                <>

                  {/* Inventory Statistics */}

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">

                    <StatCard
                      title="Inventory Value"
                      value={stats.inventoryValue}
                      currency
                      icon={FiCreditCard}
                      color="bg-teal-500/20 text-teal-200"
                      delay={0.1}
                    />

                    <StatCard
                      title="Total Stock"
                      value={stats.totalStock}
                      icon={FiPackage}
                      color="bg-emerald-500/20 text-emerald-300"
                      delay={0.2}
                    />

                    <StatCard
                      title="Total Medicines"
                      value={stats.totalMedicines}
                      icon={FiLayers}
                      color="bg-cyan-500/20 text-cyan-300"
                      delay={0.3}
                    />

                    <StatCard
                      title="Low Stock"
                      value={stats.lowStock}
                      icon={FiAlertTriangle}
                      color="bg-yellow-500/15 text-yellow-300"
                      delay={0.4}
                    />

                  </div>


                  {/* Highest and Lowest Stock */}

                  <motion.div

                    initial={
                      reduceMotion
                        ? false
                        : { opacity: 0, y: 25 }
                    }

                    animate={{ opacity: 1, y: 0 }}

                    transition={{
                      duration: reduceMotion ? 0 : 0.5,
                      delay: reduceMotion ? 0 : 0.4,
                    }}

                    className="grid grid-cols-1 md:grid-cols-2 gap-5"

                  >

                    <StockCard
                      title="Highest Stock Medicine"
                      medicine={stats.highestStockMedicine}
                    />

                    <StockCard
                      title="Lowest Stock Medicine"
                      medicine={stats.lowestStockMedicine}
                      lowest
                    />

                  </motion.div>


                  {/* Existing Business Analytics */}

                  <motion.section

                    initial={
                      reduceMotion
                        ? false
                        : { opacity: 0, y: 25 }
                    }

                    animate={{ opacity: 1, y: 0 }}

                    transition={{
                      duration: reduceMotion ? 0 : 0.6,
                      delay: reduceMotion ? 0 : 0.5,
                    }}

                    className="mh-analytics"

                  >

                    <DashboardAnalytics key={analyticsKey} />

                  </motion.section>


                  {/* Category Chart */}

                  <CategoryChart medicines={medicines} />


                  {/* Medicine Inventory Shortcut */}

                  <div className="mh-card p-6 flex flex-wrap items-center justify-between gap-4">

                    <div>

                      <h2 className="text-xl font-semibold">
                        Medicine Inventory
                      </h2>

                      <p className="text-teal-300 mt-2 text-sm">
                        View medicines, update stock and manage inventory.
                      </p>

                    </div>

                    <button
                      onClick={() =>
                        handleNavigation("medicines")
                      }
                      className="flex items-center gap-2 bg-teal-400 text-teal-950 font-semibold px-5 py-3 rounded-xl hover:bg-teal-300 transition"
                    >

                      View Medicines

                      <FiArrowRight />

                    </button>

                  </div>

                </>

              )}


              {/* MEDICINES SECTION */}

              {activeSection === "medicines" && (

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

                >

                  <MedicineTable
                    medicines={medicines}
                    search={search}
                    setSearch={setSearch}
                    onAdd={() => navigate("/add-medicine")}
                    onEdit={(id) =>
                      navigate(`/edit-medicine/${id}`)
                    }
                    onDelete={handleDelete}
                    deletingId={deletingId}
                  />

                </motion.div>

              )}

            </>

          )}


          {/* Footer */}

          <footer className="text-center text-teal-300/70 text-sm py-5">

            MediHub · Healthcare & Pharmacy Management

            <p className="text-xs mt-2">
              Development demo
            </p>

          </footer>

        </div>

      </main>

    </div>

  );

}

export default Dashboard;