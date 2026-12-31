import { useEffect, useState, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { motion, useReducedMotion } from "framer-motion";

import {
  FiArrowLeft,
  FiEdit3,
  FiPackage,
  FiImage,
  FiUploadCloud,
  FiCalendar,
  FiShield,
  FiSave,
  FiX,
  FiInfo,
  FiLoader,
  FiAlertCircle,
} from "react-icons/fi";

import api from "../services/api";

// ==========================================
// REUSABLE STYLES
// ==========================================

const inputStyle =
  "w-full rounded-xl border border-teal-800 bg-[#08282d] px-4 py-3.5 text-white placeholder:text-teal-200/30 outline-none transition-colors focus:border-teal-400 focus:ring-2 focus:ring-teal-400/10";

const cardStyle =
  "rounded-2xl border border-teal-800/60 bg-[#0b3639] shadow-xl";

const labelStyle =
  "mb-2 block text-sm font-semibold text-teal-100";

const backgroundStyle = {
  background:
    "radial-gradient(ellipse at top left, #105354 0%, transparent 48%), linear-gradient(145deg, #062e30, #051f25)",
};

// ==========================================
// EDIT MEDICINE
// ==========================================

function EditMedicine() {
  const navigate = useNavigate();
  const { id } = useParams();
  const reduceMotion = useReducedMotion();

  const fileInput = useRef(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [category, setCategory] = useState("");
  const [expiryDate, setExpiryDate] = useState("");

  const [image, setImage] = useState(null);
  const [currentImage, setCurrentImage] = useState("");
  const [preview, setPreview] = useState("");
  const [dragging, setDragging] = useState(false);

  const [requiresPrescription, setRequiresPrescription] =
    useState(true);

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  // ==========================================
  // FETCH EXISTING MEDICINE
  // ==========================================

  useEffect(() => {
    let active = true;

    const fetchMedicine = async () => {
      try {
        setFetching(true);
        setLoadError("");
        setImage(null);

        const response = await api.get(`medicines/${id}/`);

        if (!active) return;

        const medicine = response.data;

        setName(medicine.name ?? "");
        setDescription(medicine.description ?? "");
        setPrice(String(medicine.price ?? ""));
        setStock(String(medicine.stock ?? ""));
        setCategory(medicine.category ?? "");
        setExpiryDate(medicine.expiry_date ?? "");
        setCurrentImage(medicine.image ?? "");

        // Default to requiring a prescription.
        setRequiresPrescription(
          medicine.requires_prescription !== false
        );

      } catch (error) {

        if (active) {
          setLoadError(
            "Failed to load medicine. Please check your login and backend."
          );
        }

      } finally {

        if (active) {
          setFetching(false);
        }

      }
    };

    fetchMedicine();

    return () => {
      active = false;
    };

  }, [id, refreshKey]);

  // ==========================================
  // NEW IMAGE PREVIEW
  // ==========================================

  useEffect(() => {
    if (!image) {
      setPreview("");
      return;
    }

    const url = URL.createObjectURL(image);

    setPreview(url);

    return () => URL.revokeObjectURL(url);

  }, [image]);

  const displayedImage = image ? preview : currentImage;

  // ==========================================
  // SELECT NEW IMAGE
  // ==========================================

  const selectImage = (file) => {
    if (!file || loading) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      toast.error("Please select a JPG, PNG or WEBP image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image size must not exceed 5 MB.");
      return;
    }

    setImage(file);
  };

  // ==========================================
  // UNDO IMAGE REPLACEMENT
  // ==========================================

  const removeNewImage = () => {
    setImage(null);

    if (fileInput.current) {
      fileInput.current.value = "";
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();

    setDragging(false);

    selectImage(e.dataTransfer.files?.[0]);
  };

  // ==========================================
  // UPDATE MEDICINE
  // ==========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (fetching || loadError || loading) return;

    if (
      !name.trim() ||
      !description.trim() ||
      !category.trim() ||
      !expiryDate
    ) {
      toast.error("Please fill all required fields.");
      return;
    }

    if (
      price === "" ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0 ||
      Number(price) > 999999.99
    ) {
      toast.error("Please enter a valid price.");
      return;
    }

    if (
      stock === "" ||
      !Number.isSafeInteger(Number(stock)) ||
      Number(stock) < 0 ||
      Number(stock) > 2147483647
    ) {
      toast.error(
        "Please enter a valid whole-number stock quantity."
      );

      return;
    }

    try {
      setLoading(true);

      const formData = new FormData();

      formData.append("name", name.trim());
      formData.append("description", description.trim());
      formData.append("price", price);
      formData.append("stock", stock);
      formData.append("category", category.trim());
      formData.append("expiry_date", expiryDate);

      formData.append(
        "requires_prescription",
        String(requiresPrescription)
      );

      // Only replace the image if a new image was selected.

      if (image) {
        formData.append("image", image);
      }

      await api.patch(
        `medicines/${id}/`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      toast.success("Medicine Updated Successfully");

      navigate("/dashboard");

    } catch (error) {

      const data = error.response?.data;

      if (data && typeof data === "object") {

        const messages = Object.entries(data).map(
          ([field, value]) =>
            `${field.replaceAll("_", " ")}: ${
              Array.isArray(value)
                ? value.join(", ")
                : String(value)
            }`
        );

        toast.error(
          messages.join("; ") ||
            "Failed to update medicine."
        );

      } else {

        toast.error(
          "Failed to update medicine. Please check the backend."
        );

      }

    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // LOADING AND ERROR SCREEN
  // ==========================================

  if (fetching || loadError) {
    return (
      <div
        className="flex min-h-screen items-center justify-center p-6 text-white"
        style={backgroundStyle}
      >

        <motion.div
          initial={
            reduceMotion
              ? false
              : { opacity: 0, scale: 0.95 }
          }
          animate={{ opacity: 1, scale: 1 }}
          className={`${cardStyle} w-full max-w-md p-10 text-center`}
        >

          {loadError ? (

            <>

              <FiAlertCircle className="mx-auto mb-5 text-5xl text-red-400" />

              <h2 className="text-xl font-bold">
                Unable to Load Medicine
              </h2>

              <p role="alert" className="mt-3 text-sm text-red-300">
                {loadError}
              </p>

              <button
                onClick={() =>
                  setRefreshKey((previous) => previous + 1)
                }
                className="mt-5 w-full rounded-xl bg-teal-400 px-5 py-3 font-semibold text-teal-950 hover:bg-teal-300"
              >
                Try Again
              </button>

            </>

          ) : (

            <>

              <div className="mx-auto mb-6 h-12 w-12 rounded-full border-4 border-teal-800 border-t-teal-400 motion-safe:animate-spin" />

              <h2
                role="status"
                className="text-xl font-semibold"
              >
                Loading Medicine...
              </h2>

              <p className="mt-3 text-sm text-teal-200/60">
                Retrieving existing medicine details
              </p>

            </>

          )}

          <button
            onClick={() => navigate("/dashboard")}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-teal-700 px-5 py-3 text-teal-200 hover:bg-teal-800/30"
          >
            <FiArrowLeft />
            Back to Dashboard
          </button>

        </motion.div>

      </div>
    );
  }

  // ==========================================
  // MAIN UI
  // ==========================================

  return (
    <div
      className="relative min-h-screen overflow-hidden text-teal-50"
      style={backgroundStyle}
    >

      {/* ANIMATED BACKGROUND */}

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

      <div className="relative mx-auto max-w-6xl px-5 py-8 md:px-10">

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
          className="mb-8 flex flex-wrap items-center justify-between gap-5"
        >

          <div className="flex items-center gap-4">

            <div className="rounded-2xl bg-teal-400 p-4 text-3xl text-teal-950 shadow-lg shadow-teal-500/20">

              <FiEdit3 />

            </div>

            <div>

              <h1 className="text-3xl font-bold text-white">
                Edit Medicine
              </h1>

              <p className="mt-2 text-sm text-teal-200/70">
                Update existing medicine and inventory information
              </p>

            </div>

          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => navigate("/dashboard")}
            className="flex items-center gap-2 rounded-xl border border-teal-700 bg-teal-900/30 px-5 py-3 text-teal-100 transition-colors hover:bg-teal-800/50 disabled:opacity-50"
          >

            <FiArrowLeft />

            Back to Dashboard

          </button>

        </motion.header>

        {/* MEDICINE REFERENCE */}

        <div className="mb-6 flex items-center gap-3 rounded-xl border border-teal-700/50 bg-teal-900/30 p-4 text-sm text-teal-200">

          <FiInfo className="shrink-0 text-xl text-teal-400" />

          <p>
            Editing medicine #{id}
          </p>

        </div>

        {/* ================================== */}
        {/* FORM */}
        {/* ================================== */}

        <form onSubmit={handleSubmit}>

          <fieldset disabled={loading} className="min-w-0">

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">

              {/* ================================== */}
              {/* LEFT SIDE - MEDICINE DETAILS */}
              {/* ================================== */}

              <motion.section
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, x: -20 }
                }
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4 }}
                className={`${cardStyle} p-6 md:p-8 lg:col-span-2`}
              >

                <div className="mb-7 flex items-center gap-3">

                  <div className="rounded-xl bg-teal-400/10 p-3 text-2xl text-teal-300">

                    <FiPackage />

                  </div>

                  <div>

                    <h2 className="text-xl font-bold">
                      Medicine Information
                    </h2>

                    <p className="mt-1 text-xs text-teal-200/60">
                      Modify the product and inventory details
                    </p>

                  </div>

                </div>

                <div className="space-y-6">

                  {/* MEDICINE NAME */}

                  <div>

                    <label
                      htmlFor="medicine-name"
                      className={labelStyle}
                    >
                      Medicine Name *
                    </label>

                    <input
                      id="medicine-name"
                      value={name}
                      maxLength={100}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter medicine name"
                      className={inputStyle}
                      required
                    />

                    <p className="mt-2 text-right text-xs text-teal-200/40">
                      {name.length}/100
                    </p>

                  </div>

                  {/* DESCRIPTION */}

                  <div>

                    <label
                      htmlFor="description"
                      className={labelStyle}
                    >
                      Description *
                    </label>

                    <textarea
                      id="description"
                      value={description}
                      onChange={(e) =>
                        setDescription(e.target.value)
                      }
                      rows={4}
                      placeholder="Enter medicine description..."
                      className={`${inputStyle} resize-y`}
                      required
                    />

                  </div>

                  {/* PRICE AND STOCK */}

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                    <div>

                      <label
                        htmlFor="price"
                        className={labelStyle}
                      >
                        Price (₹) *
                      </label>

                      <div className="relative">

                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-teal-400">
                          ₹
                        </span>

                        <input
                          id="price"
                          type="number"
                          min="0"
                          max="999999.99"
                          step="0.01"
                          value={price}
                          onChange={(e) =>
                            setPrice(e.target.value)
                          }
                          placeholder="0.00"
                          className={`${inputStyle} pl-10`}
                          required
                        />

                      </div>

                    </div>

                    <div>

                      <label
                        htmlFor="stock"
                        className={labelStyle}
                      >
                        Stock Quantity *
                      </label>

                      <input
                        id="stock"
                        type="number"
                        min="0"
                        max="2147483647"
                        step="1"
                        value={stock}
                        onChange={(e) =>
                          setStock(e.target.value)
                        }
                        className={inputStyle}
                        required
                      />

                    </div>

                  </div>

                  {/* CATEGORY AND EXPIRY */}

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                    <div>

                      <label
                        htmlFor="category"
                        className={labelStyle}
                      >
                        Category *
                      </label>

                      <input
                        id="category"
                        list="medicine-categories"
                        value={category}
                        maxLength={50}
                        onChange={(e) =>
                          setCategory(e.target.value)
                        }
                        placeholder="Select or enter category"
                        className={inputStyle}
                        required
                      />

                      <datalist id="medicine-categories">
                        <option value="Tablet" />
                        <option value="Capsule" />
                        <option value="Syrup" />
                        <option value="Injection" />
                        <option value="Cream" />
                        <option value="Ointment" />
                        <option value="Drops" />
                        <option value="Other" />
                      </datalist>

                    </div>

                    <div>

                      <label
                        htmlFor="expiry-date"
                        className={labelStyle}
                      >
                        Expiry Date *
                      </label>

                      <input
                        id="expiry-date"
                        type="date"
                        value={expiryDate}
                        onChange={(e) =>
                          setExpiryDate(e.target.value)
                        }
                        className={inputStyle}
                        style={{ colorScheme: "dark" }}
                        required
                      />

                    </div>

                  </div>

                  {/* ================================== */}
                  {/* PRESCRIPTION SETTINGS */}
                  {/* ================================== */}

                  <div className="border-t border-teal-800 pt-6">

                    <h3 className="mb-4 flex items-center gap-2 font-semibold text-teal-100">

                      <FiShield className="text-teal-400" />

                      Prescription Settings

                    </h3>

                    <div
                      className={`rounded-xl border p-5 transition-colors ${
                        requiresPrescription
                          ? "border-amber-500/30 bg-amber-500/10"
                          : "border-teal-700 bg-teal-900/20"
                      }`}
                    >

                      <div className="flex items-center justify-between gap-4">

                        <div>

                          <p className="font-semibold">
                            Prescription Required
                          </p>

                          <p className="mt-2 text-sm leading-relaxed text-teal-200/70">

                            {requiresPrescription
                              ? "Customers must have valid staff approval before checkout."
                              : "No prescription approval will be required for checkout."}

                          </p>

                        </div>

                        <button
                          type="button"
                          role="switch"
                          aria-label="Prescription required"
                          aria-checked={requiresPrescription}
                          onClick={() =>
                            setRequiresPrescription(
                              (previous) => !previous
                            )
                          }
                          className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${
                            requiresPrescription
                              ? "bg-teal-400"
                              : "bg-slate-600"
                          }`}
                        >

                          <motion.span
                            initial={false}
                            animate={{
                              x: requiresPrescription ? 24 : 0,
                            }}
                            transition={
                              reduceMotion
                                ? { duration: 0 }
                                : {
                                    type: "spring",
                                    stiffness: 500,
                                    damping: 30,
                                  }
                            }
                            className="absolute left-1 top-1 h-6 w-6 rounded-full bg-white shadow-md"
                          />

                        </button>

                      </div>

                    </div>

                    <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-teal-200/60">

                      <FiInfo className="mt-0.5 shrink-0" />

                      Keep prescription verification enabled
                      unless the product is verified as
                      non-prescription. Use fictional products
                      for development testing.

                    </p>

                  </div>

                  {/* ================================== */}
                  {/* ACTION BUTTONS */}
                  {/* ================================== */}

                  <div className="flex flex-col gap-3 border-t border-teal-800 pt-6 sm:flex-row">

                    <motion.button
                      type="submit"
                      disabled={loading}
                      whileHover={
                        reduceMotion || loading
                          ? {}
                          : { y: -2 }
                      }
                      whileTap={
                        reduceMotion
                          ? {}
                          : { scale: 0.98 }
                      }
                      className="flex flex-1 items-center justify-center gap-3 rounded-xl bg-teal-400 px-6 py-3.5 font-bold text-teal-950 shadow-lg shadow-teal-500/10 transition-colors hover:bg-teal-300 disabled:cursor-not-allowed disabled:opacity-50"
                    >

                      {loading ? (

                        <FiLoader className="motion-safe:animate-spin" />

                      ) : (

                        <FiSave size={20} />

                      )}

                      {loading
                        ? "Updating Medicine..."
                        : "Update Medicine"}

                    </motion.button>

                    <button
                      type="button"
                      onClick={() => navigate("/dashboard")}
                      className="rounded-xl border border-teal-700 px-7 py-3.5 font-semibold text-teal-100 transition-colors hover:bg-teal-800/30"
                    >
                      Cancel
                    </button>

                  </div>

                </div>

              </motion.section>

              {/* ================================== */}
              {/* RIGHT SIDE */}
              {/* ================================== */}

              <motion.aside
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, x: 20 }
                }
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: 0.4,
                  delay: reduceMotion ? 0 : 0.15,
                }}
                className="space-y-6"
              >

                {/* IMAGE UPLOAD */}

                <div className={`${cardStyle} p-6`}>

                  <h2 className="mb-2 flex items-center gap-3 text-lg font-bold">

                    <FiImage className="text-teal-400" />

                    Medicine Image

                  </h2>

                  <p className="mb-5 text-xs text-teal-200/60">
                    View or replace the existing product image
                  </p>

                  <input
                    ref={fileInput}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    aria-label="Replace medicine image"
                    className="hidden"
                    onChange={(e) => {
                      selectImage(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />

                  {displayedImage ? (

                    <motion.div
                      key={displayedImage}
                      initial={
                        reduceMotion
                          ? false
                          : { opacity: 0, scale: 0.97 }
                      }
                      animate={{ opacity: 1, scale: 1 }}
                      className="relative overflow-hidden rounded-xl bg-white p-3"
                    >

                      <img
                        src={displayedImage}
                        alt={name || "Medicine image"}
                        className="h-52 w-full object-contain"
                      />

                      {image && (

                        <button
                          type="button"
                          onClick={removeNewImage}
                          aria-label="Undo image replacement"
                          className="absolute right-2 top-2 rounded-full bg-red-600 p-2 text-white hover:bg-red-500"
                        >
                          <FiX size={18} />
                        </button>

                      )}

                    </motion.div>

                  ) : (

                    <div className="flex h-48 items-center justify-center rounded-xl bg-[#08282d]">

                      <FiImage
                        size={48}
                        className="text-teal-500/40"
                      />

                    </div>

                  )}

                  {displayedImage && (

                    <div className="mt-3 text-center text-xs">

                      {image ? (

                        <span className="text-emerald-300">
                          New image selected
                        </span>

                      ) : (

                        <span className="text-teal-200/60">
                          Current medicine image
                        </span>

                      )}

                    </div>

                  )}

                  {/* DRAG AND DROP */}

                  <button
                    type="button"
                    onClick={() =>
                      fileInput.current?.click()
                    }
                    onDragOver={(e) => {
                      e.preventDefault();

                      if (!loading) {
                        setDragging(true);
                      }
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={handleDrop}
                    className={`mt-5 flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
                      dragging
                        ? "border-teal-400 bg-teal-500/15"
                        : "border-teal-700 bg-[#08282d] hover:border-teal-400"
                    }`}
                  >

                    <motion.div
                      animate={
                        reduceMotion
                          ? {}
                          : { y: [0, -5, 0] }
                      }
                      transition={{
                        duration: 2.5,
                        repeat: Infinity,
                      }}
                      className="mb-3 text-teal-300"
                    >

                      <FiUploadCloud size={30} />

                    </motion.div>

                    <p className="text-sm font-semibold text-teal-300">

                      {displayedImage
                        ? "Replace Image"
                        : "Upload Image"}

                    </p>

                    <p className="mt-2 text-xs text-teal-200/60">
                      Click or drag and drop
                    </p>

                    <p className="mt-3 text-xs text-teal-200/40">
                      JPG, PNG, WEBP · Max 5 MB
                    </p>

                  </button>

                  {image && (

                    <div className="mt-4">

                      <p className="truncate text-sm text-teal-200">
                        {image.name}
                      </p>

                      <p className="mt-1 text-xs text-teal-200/50">
                        {(image.size / 1024).toFixed(1)} KB
                      </p>

                      <button
                        type="button"
                        onClick={removeNewImage}
                        className="mt-3 text-sm font-semibold text-amber-300 hover:underline"
                      >
                        Undo Image Replacement
                      </button>

                    </div>

                  )}

                  <p className="mt-4 text-xs leading-relaxed text-teal-200/50">
                    Leave the existing image unchanged if
                    you do not want to replace it.
                  </p>

                </div>

                {/* ================================== */}
                {/* LIVE PRODUCT PREVIEW */}
                {/* ================================== */}

                <div className={`${cardStyle} p-6`}>

                  <h2 className="mb-5 text-lg font-bold">
                    Product Preview
                  </h2>

                  <div className="overflow-hidden rounded-xl border border-teal-800 bg-[#08282d]">

                    {displayedImage ? (

                      <div className="bg-white p-4">

                        <img
                          src={displayedImage}
                          alt="Updated product preview"
                          className="h-36 w-full object-contain"
                        />

                      </div>

                    ) : (

                      <div className="flex h-36 items-center justify-center bg-teal-900/30">

                        <FiPackage
                          size={48}
                          className="text-teal-500/40"
                        />

                      </div>

                    )}

                    <div className="space-y-4 p-5">

                      <span className="inline-block rounded-full bg-teal-500/10 px-3 py-1 text-xs font-medium text-teal-300">

                        {category || "Category"}

                      </span>

                      <h3 className="break-words text-xl font-bold text-white">

                        {name || "Medicine Name"}

                      </h3>

                      <p className="line-clamp-3 break-words text-sm leading-relaxed text-teal-200/60">

                        {description ||
                          "Medicine description will appear here."}

                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-3">

                        <p className="text-2xl font-bold text-teal-300">

                          ₹
                          {price !== "" &&
                          Number.isFinite(Number(price))
                            ? Number(price).toFixed(2)
                            : "0.00"}

                        </p>

                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                            stock === ""
                              ? "bg-teal-900 text-teal-200"
                              : Number(stock) > 0
                              ? "bg-emerald-500/10 text-emerald-300"
                              : "bg-red-500/10 text-red-300"
                          }`}
                        >

                          {stock === ""
                            ? "Stock not entered"
                            : Number(stock) > 0
                            ? `${stock} In Stock`
                            : "Out of Stock"}

                        </span>

                      </div>

                      <div className="flex items-center gap-2 text-xs text-teal-200/60">

                        <FiCalendar />

                        Expiry: {expiryDate || "Not selected"}

                      </div>

                      {requiresPrescription && (

                        <div className="flex items-center gap-2 rounded-lg border border-amber-500/20 bg-amber-500/10 p-3 text-xs font-medium text-amber-300">

                          <FiShield />

                          Prescription Required

                        </div>

                      )}

                    </div>

                  </div>

                  <p className="mt-4 text-center text-xs text-teal-200/50">
                    Preview updates as you edit details.
                  </p>

                </div>

              </motion.aside>

            </div>

          </fieldset>

        </form>

      </div>

    </div>
  );
}

export default EditMedicine;