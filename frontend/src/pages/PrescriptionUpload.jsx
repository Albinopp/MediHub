import {
  useEffect,
  useState,
  useCallback,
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
  FiArrowLeft,
  FiUploadCloud,
  FiFileText,
  FiCheckCircle,
  FiClock,
  FiXCircle,
  FiAlertCircle,
  FiRefreshCw,
  FiSearch,
  FiX,
  FiCalendar,
  FiPackage,
  FiImage,
} from "react-icons/fi";

import api from "../services/api";


// ==================================================
// PRESCRIPTION PAGE STYLES
// ==================================================

const styles = `
  .mh-prescription {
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

  .mh-prescription::before {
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

  .mh-rx-card {
    background: linear-gradient(
      135deg,
      rgba(13, 75, 75, 0.65),
      rgba(7, 45, 45, 0.85)
    );
    border: 1px solid rgba(45, 212, 191, 0.18);
    border-radius: 20px;
    transition: border-color 0.3s, box-shadow 0.3s;
  }

  .mh-rx-card:hover {
    border-color: rgba(45, 212, 191, 0.35);
  }

  .mh-rx-glow {
    position: fixed;
    width: 450px;
    height: 450px;
    background: rgba(20, 184, 166, 0.14);
    filter: blur(120px);
    border-radius: 50%;
    top: -120px;
    right: -100px;
    pointer-events: none;
    z-index: -1;
    animation: rxFloat 10s ease-in-out infinite alternate;
  }

  .mh-rx-logo {
    animation: rxPulse 3s ease-in-out infinite;
  }

  .mh-rx-upload-area {
    border: 2px dashed rgba(45, 212, 191, 0.4);
    background: rgba(4, 47, 46, 0.45);
    transition: all 0.3s ease;
  }

  .mh-rx-upload-area:hover,
  .mh-rx-dragging {
    border-color: #2dd4bf;
    background: rgba(20, 184, 166, 0.12);
    box-shadow: 0 0 25px rgba(20, 184, 166, 0.08);
  }

  .mh-rx-medicine {
    transition: all 0.25s ease;
    border: 1px solid rgba(45, 212, 191, 0.2);
    background: rgba(4, 47, 46, 0.5);
  }

  .mh-rx-medicine-selected {
    border-color: #2dd4bf;
    background: rgba(20, 184, 166, 0.12);
  }

  .mh-rx-submit {
    background: linear-gradient(
      110deg,
      #14b8a6,
      #2dd4bf,
      #06b6d4
    );
    background-size: 200% 100%;
    animation: rxShine 3s linear infinite;
  }

  .mh-rx-submit:disabled {
    background: #23494a;
    color: #a7c4c4;
    animation: none;
    cursor: not-allowed;
  }

  @keyframes rxPulse {
    0%, 100% {
      box-shadow: 0 0 15px rgba(20, 184, 166, 0.2);
    }

    50% {
      box-shadow: 0 0 35px rgba(20, 184, 166, 0.5);
    }
  }

  @keyframes rxFloat {
    from {
      transform: translate(0, 0);
    }

    to {
      transform: translate(-180px, 150px);
    }
  }

  @keyframes rxShine {
    from {
      background-position: 0% 50%;
    }

    to {
      background-position: 200% 50%;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .mh-prescription *,
    .mh-prescription *::before {
      animation: none !important;
      transition: none !important;
    }
  }
`;


// ==================================================
// HELPER FUNCTIONS
// ==================================================

const statusStyles = {

  Approved:
    "bg-green-500/10 text-green-300 border-green-500/20",

  Pending:
    "bg-yellow-500/10 text-yellow-300 border-yellow-500/20",

  Rejected:
    "bg-red-500/10 text-red-300 border-red-500/20",

};


function formatDate(value) {

  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {

    return "Not available";

  }

  return date.toLocaleString("en-IN");

}


function formatFileSize(bytes) {

  return bytes >= 1024 * 1024

    ? `${(bytes / (1024 * 1024)).toFixed(2)} MB`

    : `${(bytes / 1024).toFixed(2)} KB`;

}


function validateFile(file) {

  if (!file) {

    return "Select a prescription file.";

  }


  if (!/\.(pdf|jpg|jpeg|png)$/i.test(file.name)) {

    return "Only PDF, JPG, JPEG and PNG files are allowed.";

  }


  if (file.size === 0 || file.size > 5 * 1024 * 1024) {

    return "Select a non-empty file up to 5 MB.";

  }


  return "";

}


// ==================================================
// PRESCRIPTION STATUS BADGE
// ==================================================

function StatusBadge({ status }) {

  const Icon =

    status === "Approved"

      ? FiCheckCircle

      : status === "Rejected"

        ? FiXCircle

        : FiClock;


  return (

    <span

      className={`
        inline-flex gap-2 items-center
        rounded-full border
        px-3 py-1.5 text-xs font-semibold

        ${
          statusStyles[status] ||

          "bg-gray-500/10 text-gray-300 border-gray-500/20"
        }
      `}

    >

      <Icon size={14} />

      {status || "Unknown"}

    </span>

  );

}


// ==================================================
// PRESCRIPTION USAGE COMPONENT
// ==================================================

function PrescriptionUsage({ item }) {

  const reduceMotion = useReducedMotion();


  // Usage is supplied by Django.

  const usage = item.authorization;

  const approved = item.approved_quantity;


  const valid =

    usage &&

    ["active", "exhausted", "expired"].includes(
      usage.state
    ) &&

    [

      approved,

      usage.used_or_reserved_quantity,

      usage.remaining_quantity,

      usage.unused_allocation,

    ].every(

      (value) =>

        Number.isSafeInteger(value) && value >= 0

    );


  // Missing or invalid usage data

  if (!valid) {

    return (

      <div className="mt-4 rounded-xl border border-yellow-500/20 bg-yellow-500/10 p-4 space-y-2">

        <p className="text-sm text-teal-100">

          Approved quantity: {approved ?? "Unavailable"}

        </p>


        <p className="text-sm text-teal-100">

          Valid until: {item.valid_until || "Not available"}

        </p>


        <p className="text-sm text-yellow-300">

          Usage information is unavailable.
          Refresh or check the backend update.

        </p>

      </div>

    );

  }


  const used = usage.used_or_reserved_quantity;

  const remaining = usage.remaining_quantity;


  const percentage = approved > 0

    ? Math.min(100, Math.round((used / approved) * 100))

    : 0;


  const expired = usage.state === "expired";

  const exhausted = usage.state === "exhausted";


  return (

    <section

      className="mt-5 bg-teal-950/50 border border-teal-700/30 rounded-xl p-4 md:p-5 space-y-4"

      aria-label="Prescription usage"

    >


      {/* Usage Header */}

      <div className="flex flex-wrap items-center justify-between gap-3">

        <h3 className="font-semibold text-teal-100">

          Prescription Usage

        </h3>


        <span

          className={`px-3 py-1 rounded-full text-xs font-semibold ${

            expired

              ? "bg-yellow-500/10 text-yellow-300"

              : exhausted

                ? "bg-red-500/10 text-red-300"

                : "bg-emerald-500/10 text-emerald-300"

          }`}

        >

          {expired

            ? "Expired"

            : exhausted

              ? "Exhausted"

              : "Active approval"}

        </span>

      </div>


      {/* Usage Statistics */}

      <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3">

        {[

          {

            label: "Approved Quantity",

            value: approved,

            color: "text-white",

          },

          {

            label: "Used or Reserved",

            value: used,

            color: "text-cyan-300",

          },

          {

            label: "Remaining Quantity",

            value: remaining,

            color:

              remaining > 0

                ? "text-emerald-300"

                : "text-red-300",

          },

        ].map((stat, index) => (

          <motion.div

            key={stat.label}

            initial={
              reduceMotion
                ? false
                : { opacity: 0, y: 10 }
            }

            animate={{ opacity: 1, y: 0 }}

            transition={{
              duration: reduceMotion ? 0 : 0.3,
              delay: reduceMotion ? 0 : index * 0.08,
            }}

            className="border border-teal-800/40 bg-teal-900/30 rounded-xl p-3"

          >

            <dt className="text-xs text-teal-200">

              {stat.label}

            </dt>


            <dd className={`text-2xl font-bold mt-2 ${stat.color}`}>

              {stat.value}

            </dd>

          </motion.div>

        ))}

      </dl>


      {/* Animated Usage Progress */}

      {approved > 0 && (

        <div>

          <div className="flex justify-between items-center gap-3 text-xs text-teal-200 mb-2">

            <span>

              Allocation used or reserved

            </span>

            <span className="text-teal-300 font-semibold">

              {percentage}%

            </span>

          </div>


          <div

            role="progressbar"

            aria-label="Approved allocation used or reserved"

            aria-valuemin={0}

            aria-valuemax={100}

            aria-valuenow={percentage}

            className="h-2.5 rounded-full bg-teal-900/70 overflow-hidden"

          >

            <motion.div

              initial={
                reduceMotion
                  ? false
                  : { width: 0 }
              }

              animate={{
                width: `${percentage}%`,
              }}

              transition={{
                duration: reduceMotion ? 0 : 1,
              }}

              className={`h-full rounded-full ${
                exhausted

                  ? "bg-red-400"

                  : "bg-gradient-to-r from-teal-500 to-cyan-300"
              }`}

            />

          </div>

        </div>

      )}


      {/* Validity Information */}

      <p className="text-sm text-teal-200 flex items-center gap-2">

        <FiCalendar />

        Valid until: {item.valid_until || "Not available"}

      </p>


      {expired ? (

        <p className="text-sm text-yellow-300">

          This approval is no longer current.

          {usage.unused_allocation > 0

            ? ` Its ${usage.unused_allocation} unused unit(s) are unavailable.`

            : " No units are available."}

        </p>

      ) : exhausted ? (

        <p className="text-sm text-red-300">

          No remaining authorized units on this approval.

        </p>

      ) : (

        <p className="text-sm text-teal-200">

          Remaining units belong to this approval only.
          Checkout checks validity and stock again.

        </p>

      )}


      <p className="text-xs text-teal-200/80">

        Used or reserved includes all linked orders,
        including pending online payments.

      </p>

    </section>

  );

}


// ==================================================
// PRESCRIPTION HISTORY CARD
// ==================================================

function PrescriptionCard({ item, index }) {

  const reduceMotion = useReducedMotion();


  return (

    <motion.article

      layout={!reduceMotion}

      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: 20 }
      }

      animate={{ opacity: 1, y: 0 }}

      exit={{ opacity: 0 }}

      transition={{
        duration: reduceMotion ? 0 : 0.4,
        delay: reduceMotion
          ? 0
          : Math.min(index * 0.08, 0.4),
      }}

      className="border border-teal-700/30 bg-teal-950/30 p-5 rounded-2xl"

    >


      {/* Prescription Header */}

      <div className="flex flex-wrap justify-between items-start gap-4">

        <div className="flex items-center gap-3">

          <div className="bg-teal-500/15 text-teal-300 rounded-xl p-3">

            <FiFileText size={23} />

          </div>


          <div>

            <h3 className="text-lg font-bold">

              {item.medicine_name}

            </h3>


            <p className="text-sm text-teal-300 mt-1">

              Prescription #{item.id}

            </p>

          </div>

        </div>


        <StatusBadge status={item.status} />

      </div>


      {/* Upload Date */}

      <p className="mt-4 text-sm text-teal-200 flex items-center gap-2">

        <FiCalendar />

        Uploaded: {formatDate(item.uploaded_at)}

      </p>


      {/* Approved Prescription Usage */}

      {item.status === "Approved" && (

        <PrescriptionUsage item={item} />

      )}


      {/* Pending Message */}

      {item.status === "Pending" && (

        <div className="mt-4 bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-3 flex items-center gap-3 text-sm text-yellow-300">

          <FiClock className="shrink-0" />

          Awaiting staff review.

        </div>

      )}


      {/* Rejected Message */}

      {item.status === "Rejected" && (

        <div className="mt-4 bg-red-500/10 border border-red-500/20 rounded-xl p-3 flex items-center gap-3 text-sm text-red-300">

          <FiAlertCircle className="shrink-0" />

          This prescription was not approved.

        </div>

      )}


      {/* Staff Remarks */}

      {item.admin_remarks && (

        <div className="mt-4 bg-teal-900/30 border border-teal-700/30 rounded-xl p-4">

          <h4 className="text-sm font-semibold text-teal-300 mb-2">

            Staff Remarks

          </h4>


          <p className="text-sm text-teal-100 whitespace-pre-wrap break-words">

            {item.admin_remarks}

          </p>

        </div>

      )}

    </motion.article>

  );

}


// ==================================================
// MAIN PRESCRIPTION UPLOAD COMPONENT
// ==================================================

function PrescriptionUpload() {

  const navigate = useNavigate();

  const reduceMotion = useReducedMotion();


  const fileInput = useRef(null);

  const uploadLock = useRef(false);

  const requestSeq = useRef(0);


  const token = localStorage.getItem("token");


  const [medicines, setMedicines] = useState([]);

  const [prescriptions, setPrescriptions] = useState([]);

  const [medicineIds, setMedicineIds] = useState([]);

  const [uploadResults, setUploadResults] = useState([]);

  const [progress, setProgress] = useState(null);

  const [file, setFile] = useState(null);

  const [previewUrl, setPreviewUrl] = useState("");

  const [loading, setLoading] = useState(true);

  const [uploading, setUploading] = useState(false);

  const [loadError, setLoadError] = useState("");

  const [dragging, setDragging] = useState(false);

  const [medicineSearch, setMedicineSearch] = useState("");

  const [statusFilter, setStatusFilter] = useState("All");


  // ==================================================
  // FETCH MEDICINES AND PRESCRIPTIONS
  // ==================================================

  const fetchData = useCallback(async () => {

    const requestId = ++requestSeq.current;


    try {

      setLoading(true);

      setLoadError("");


      const [medicineResponse, prescriptionResponse] =

        await Promise.all([

          api.get("medicines/"),

          api.get("prescriptions/"),

        ]);


      const available =

        medicineResponse.data.results ??

        medicineResponse.data;


      const records =

        prescriptionResponse.data.results ??

        prescriptionResponse.data;


      if (

        !Array.isArray(available) ||

        !Array.isArray(records)

      ) {

        throw new Error("Unexpected API response.");

      }


      if (requestSeq.current !== requestId) return;


      const eligible = available.filter(

        (item) => item.requires_prescription

      );


      setMedicines(eligible);


      setMedicineIds((previous) =>

        previous.filter((id) =>

          eligible.some(

            (medicine) => String(medicine.id) === id

          )

        )

      );


      setPrescriptions(records);


    } catch (error) {

      if (requestSeq.current === requestId) {

        setLoadError(

          "Unable to load prescriptions. Please check your login and backend."

        );

      }


    } finally {

      if (requestSeq.current === requestId) {

        setLoading(false);

      }

    }

  }, []);


  useEffect(() => {

    if (!token) {

      navigate("/login", { replace: true });

      return;

    }


    void fetchData();


    return () => {

      requestSeq.current += 1;

    };

  }, [fetchData, navigate, token]);


  // ==================================================
  // LOCAL IMAGE PREVIEW
  // ==================================================

  useEffect(() => {

    if (

      !file ||

      !["image/jpeg", "image/png"].includes(file.type)

    ) {

      setPreviewUrl("");

      return;

    }


    const objectUrl = URL.createObjectURL(file);


    setPreviewUrl(objectUrl);


    return () => {

      URL.revokeObjectURL(objectUrl);

    };

  }, [file]);


  // ==================================================
  // SELECT MEDICINES
  // ==================================================

  const toggleMedicine = (id) => {

    if (uploadLock.current || loading) return;


    const value = String(id);


    setMedicineIds((previous) =>

      previous.includes(value)

        ? previous.filter((item) => item !== value)

        : [...previous, value]

    );

  };


  // ==================================================
  // SELECT FILE
  // ==================================================

  const handleFile = (selectedFile) => {

    if (uploadLock.current || uploading) return;


    const message = validateFile(selectedFile);


    if (message) {

      toast.error(message);

      setFile(null);


      if (fileInput.current) {

        fileInput.current.value = "";

      }

      return;

    }


    setFile(selectedFile);

  };


  // ==================================================
  // REMOVE SELECTED FILE
  // ==================================================

  const removeFile = () => {

    if (uploadLock.current) return;


    setFile(null);


    if (fileInput.current) {

      fileInput.current.value = "";

    }

  };


  // ==================================================
  // DRAG AND DROP
  // ==================================================

  const handleDrop = (e) => {

    e.preventDefault();

    setDragging(false);


    if (uploadLock.current || uploading) return;


    if (e.dataTransfer.files.length !== 1) {

      toast.error("Select one prescription file at a time.");

      return;

    }


    handleFile(e.dataTransfer.files[0]);

  };


  // ==================================================
  // UPLOAD PRESCRIPTION
  // ==================================================

  const handleUpload = async (e) => {

    e.preventDefault();


    if (

      uploadLock.current ||

      loading ||

      uploading ||

      loadError ||

      !token

    ) {

      return;

    }


    if (medicineIds.length === 0 || !file) {

      toast.error(

        "Select at least one medicine and a prescription file."

      );

      return;

    }


    const validationError = validateFile(file);


    if (validationError) {

      toast.error(validationError);

      return;

    }


    const selected = medicines.filter(

      (medicine) =>

        medicineIds.includes(String(medicine.id))

    );


    if (selected.length === 0) {

      toast.error("Select at least one available medicine.");

      return;

    }


    const results = [];

    const retryIds = [];


    uploadLock.current = true;

    setUploading(true);

    setUploadResults([]);

    setProgress({
      current: 0,
      total: selected.length,
    });


    try {

      for (

        let index = 0;

        index < selected.length;

        index += 1

      ) {

        const medicine = selected[index];


        setProgress({

          current: index + 1,

          total: selected.length,

        });


        try {

          // Existing backend accepts one medicine
          // per prescription record.

          const formData = new FormData();


          formData.append(

            "medicine",

            String(medicine.id)

          );


          formData.append(

            "prescription_file",

            file

          );


          await api.post(

            "prescriptions/",

            formData,

            {

              headers: {

                "Content-Type": "multipart/form-data",

              },

            }

          );


          results.push({

            id: medicine.id,

            name: medicine.name,

            kind: "success",

            message: "Submitted for review",

          });


        } catch (error) {

          const data = error.response?.data;

          const status = error.response?.status;


          const fileError = Array.isArray(
            data?.prescription_file
          )

            ? data.prescription_file[0]

            : data?.prescription_file;


          const medicineError = Array.isArray(
            data?.medicine
          )

            ? data.medicine[0]

            : data?.medicine;


          const message =

            fileError ||

            medicineError ||

            data?.error ||

            data?.detail ||

            "Unable to confirm upload.";


          const rejected =

            [400, 401, 403, 404, 413, 415, 422]

              .includes(status);


          // Retry only explicitly rejected submissions.
          // Network failures may already have saved the record.

          if (rejected) {

            retryIds.push(String(medicine.id));

          }


          results.push({

            id: medicine.id,

            name: medicine.name,

            kind: rejected ? "error" : "unknown",

            message: rejected

              ? (

                typeof message === "string"

                  ? message

                  : "Upload failed."

              )

              : "Upload not confirmed. Check My Prescriptions before submitting again.",

          });

        }


        setUploadResults([...results]);

      }


      // Keep only rejected entries selected for retry.

      setMedicineIds(retryIds);


      const successCount = results.filter(

        (item) => item.kind === "success"

      ).length;


      if (successCount === selected.length) {

        toast.success(

          `Prescription submitted for ${successCount} medicine(s)!`

        );

      } else {

        toast.warn(

          `${successCount} of ${selected.length} submitted. Check the upload results.`

        );

      }


      if (retryIds.length === 0) {

        setFile(null);


        if (fileInput.current) {

          fileInput.current.value = "";

        }

      }


      await fetchData();


    } finally {

      setUploading(false);

      setProgress(null);

      uploadLock.current = false;

    }

  };


  // ==================================================
  // FILTER MEDICINES
  // ==================================================

  const filteredMedicines = medicines.filter(

    (medicine) =>

      String(medicine.name || "")

        .toLowerCase()

        .includes(medicineSearch.toLowerCase().trim())

  );


  // ==================================================
  // FILTER PRESCRIPTIONS
  // ==================================================

  const filteredPrescriptions = prescriptions.filter(

    (item) =>

      statusFilter === "All" ||

      item.status === statusFilter

  );


  const uploadPercentage =

    progress && progress.total > 0

      ? Math.round(

          (uploadResults.length / progress.total) * 100

        )

      : 0;


  if (!token) return null;


  // ==================================================
  // PRESCRIPTION PAGE UI
  // ==================================================

  return (

    <div className="mh-prescription">

      <style>{styles}</style>


      <div

        className="mh-rx-glow"

        aria-hidden="true"

      />


      {/* NAVIGATION BAR */}

      <header className="sticky top-0 z-30 bg-[#082f30]/95 backdrop-blur-xl border-b border-teal-800/50">

        <div className="max-w-7xl mx-auto px-5 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4">


          {/* MEDIHUB LOGO */}

          <button

            onClick={() => navigate("/user-dashboard")}

            disabled={uploading}

            className="flex items-center gap-3 text-left disabled:opacity-50"

          >

            <div className="mh-rx-logo bg-teal-400 text-teal-950 p-3 rounded-xl">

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


          {/* BACK TO DASHBOARD */}

          <button

            onClick={() => navigate("/user-dashboard")}

            disabled={uploading}

            className="flex items-center gap-2 text-teal-200 hover:text-teal-300 disabled:opacity-50"

          >

            <FiArrowLeft size={20} />

            Back to Dashboard

          </button>

        </div>

      </header>


      {/* MAIN CONTENT */}

      <main className="max-w-6xl mx-auto px-5 lg:px-8 py-10 space-y-8">


        {/* PAGE HEADING */}

        <motion.div

          initial={
            reduceMotion
              ? false
              : { opacity: 0, y: 20 }
          }

          animate={{ opacity: 1, y: 0 }}

        >

          <h1 className="text-3xl md:text-4xl font-bold flex items-center gap-3">

            <FiFileText className="text-teal-300" />

            Upload Prescription

          </h1>


          <p className="text-teal-200 mt-2">

            Submit your prescription and track its review status.

          </p>


          <p className="text-sm text-yellow-200 mt-3">

            Development demo — use fictional prescription documents only.

          </p>

        </motion.div>


        {/* LOAD ERROR */}

        {loadError && (

          <div

            role="alert"

            className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 flex flex-wrap items-center gap-3"

          >

            <FiAlertCircle size={20} />

            <p className="flex-1">{loadError}</p>


            <button

              onClick={fetchData}

              disabled={loading || uploading}

              className="font-semibold text-teal-300"

            >

              Retry

            </button>

          </div>

        )}


        {/* PRESCRIPTION UPLOAD FORM */}

        <motion.form

          onSubmit={handleUpload}

          initial={
            reduceMotion
              ? false
              : { opacity: 0, y: 25 }
          }

          animate={{ opacity: 1, y: 0 }}

          transition={{
            duration: reduceMotion ? 0 : 0.5,
          }}

          className="mh-rx-card p-6 md:p-8 space-y-7"

        >


          {/* SELECT MEDICINES */}

          <fieldset

            disabled={loading || uploading || Boolean(loadError)}

          >

            <legend className="text-xl font-bold mb-3">

              Select Medicines

            </legend>


            <p className="text-sm text-teal-200 mb-4">

              Select the medicines listed on the same prescription.

            </p>


            {/* SEARCH MEDICINES */}

            <div className="relative mb-5">

              <FiSearch className="absolute top-4 left-4 text-teal-400" />


              <input

                type="search"

                aria-label="Search prescription medicines"

                placeholder="Search medicine..."

                value={medicineSearch}

                onChange={(e) =>
                  setMedicineSearch(e.target.value)
                }

                className="w-full bg-teal-950/60 border border-teal-700/50 pl-11 pr-4 py-3.5 rounded-xl text-white outline-none focus:border-teal-400 placeholder:text-teal-300/60"

              />

            </div>


            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">


              {filteredMedicines.map((medicine, index) => {

                const selected = medicineIds.includes(

                  String(medicine.id)

                );


                return (

                  <motion.label

                    key={medicine.id}

                    initial={
                      reduceMotion
                        ? false
                        : { opacity: 0, y: 10 }
                    }

                    animate={{ opacity: 1, y: 0 }}

                    transition={{
                      duration: reduceMotion ? 0 : 0.3,
                      delay: reduceMotion
                        ? 0
                        : Math.min(index * 0.05, 0.3),
                    }}

                    className={`
                      mh-rx-medicine
                      flex items-center gap-3
                      p-4 rounded-xl cursor-pointer

                      ${selected
                        ? "mh-rx-medicine-selected"
                        : ""}
                    `}

                  >

                    <input

                      type="checkbox"

                      checked={selected}

                      onChange={() =>
                        toggleMedicine(medicine.id)
                      }

                      className="w-5 h-5 accent-teal-400 shrink-0"

                    />


                    <div className="p-2.5 rounded-lg bg-teal-500/10 text-teal-300">

                      <FiPackage size={20} />

                    </div>


                    <span className="font-medium flex-1">

                      {medicine.name}

                    </span>


                    {selected && (

                      <FiCheckCircle className="text-teal-300 shrink-0" />

                    )}

                  </motion.label>

                );

              })}

            </div>


            {loading ? (

              <p className="text-teal-200 mt-4 flex items-center gap-2">

                <FiRefreshCw className="motion-safe:animate-spin" />

                Loading medicines...

              </p>

            ) : !loadError && medicines.length === 0 ? (

              <p className="text-teal-200 mt-4">

                No medicines requiring a prescription are available.

              </p>

            ) : (

              <>

                {filteredMedicines.length === 0 && (

                  <p className="text-teal-200 mt-4">

                    No matching medicines.

                  </p>

                )}


                <p className="text-sm text-teal-300 font-semibold mt-4">

                  {medicineIds.length} medicine(s) selected

                </p>

              </>

            )}

          </fieldset>


          {/* FILE UPLOAD SECTION */}

          <div>

            <h2 className="text-xl font-bold mb-4">

              Prescription Document

            </h2>


            <input

              ref={fileInput}

              type="file"

              accept=".pdf,.jpg,.jpeg,.png"

              disabled={uploading}

              onChange={(e) => {

                handleFile(e.target.files?.[0] || null);

              }}

              className="hidden"

              aria-label="Prescription document"

            />


            {!file ? (

              <div

                onDragOver={(e) => {

                  e.preventDefault();

                  if (!uploading) setDragging(true);

                }}

                onDragLeave={() => setDragging(false)}

                onDrop={handleDrop}

                className={`
                  mh-rx-upload-area
                  text-center rounded-2xl p-10

                  ${dragging ? "mh-rx-dragging" : ""}
                `}

              >


                {/* FLOATING UPLOAD ICON */}

                <motion.div

                  animate={
                    reduceMotion
                      ? { y: 0 }
                      : { y: [0, -8, 0] }
                  }

                  transition={{
                    duration: 3,
                    repeat: reduceMotion ? 0 : Infinity,
                  }}

                  className="w-20 h-20 mx-auto flex items-center justify-center bg-teal-500/10 border border-teal-400/20 rounded-2xl text-teal-300"

                >

                  <FiUploadCloud size={40} />

                </motion.div>


                <h3 className="font-semibold text-lg mt-5">

                  Drag & Drop Prescription

                </h3>


                <p className="text-sm text-teal-200 mt-2">

                  Or browse files from your device.

                </p>


                <button

                  type="button"

                  onClick={() => fileInput.current?.click()}

                  disabled={uploading}

                  className="mt-5 bg-teal-400 text-teal-950 px-6 py-3 font-semibold rounded-xl hover:bg-teal-300"

                >

                  Browse Files

                </button>


                <p className="text-xs text-teal-200 mt-4">

                  PDF, JPG, JPEG or PNG · Maximum 5 MB

                </p>

              </div>

            ) : (

              <motion.div

                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, scale: 0.97 }
                }

                animate={{ opacity: 1, scale: 1 }}

                className="bg-teal-500/10 border border-teal-500/30 rounded-xl p-5 flex items-center gap-4"

              >


                {/* FILE PREVIEW */}

                <div className="w-20 h-20 shrink-0 bg-teal-950/60 rounded-xl overflow-hidden flex items-center justify-center">

                  {previewUrl ? (

                    <img

                      src={previewUrl}

                      alt="Selected prescription preview"

                      className="w-full h-full object-contain"

                    />

                  ) : (

                    <FiFileText

                      size={32}

                      className="text-teal-300"

                    />

                  )}

                </div>


                <div className="flex-1 min-w-0">

                  <p className="font-semibold break-all">

                    {file.name}

                  </p>


                  <p className="text-sm text-teal-200 mt-1">

                    {formatFileSize(file.size)}

                  </p>


                  <p className="flex items-center gap-2 text-emerald-300 text-sm mt-2">

                    <FiCheckCircle />

                    File selected

                  </p>

                </div>


                <button

                  type="button"

                  aria-label="Remove selected file"

                  disabled={uploading}

                  onClick={removeFile}

                  className="p-2 rounded-lg bg-red-500/10 text-red-300 hover:bg-red-500/20 disabled:opacity-50"

                >

                  <FiX size={20} />

                </button>

              </motion.div>

            )}

          </div>


          {/* UPLOAD PROGRESS */}

          {uploading && progress && (

            <div className="bg-teal-950/50 rounded-xl border border-teal-800/50 p-4">

              <div className="flex justify-between text-sm text-teal-200 mb-3">

                <span>

                  Processing submission {progress.current} of {progress.total}

                </span>


                <span className="font-semibold text-teal-300">

                  {uploadPercentage}%

                </span>

              </div>


              <div

                role="progressbar"

                aria-label="Prescription submissions processed"

                aria-valuemin={0}

                aria-valuemax={100}

                aria-valuenow={uploadPercentage}

                className="h-2.5 rounded-full bg-teal-900/60 overflow-hidden"

              >

                <motion.div

                  animate={{

                    width: `${uploadPercentage}%`,

                  }}

                  className="h-full rounded-full bg-gradient-to-r from-teal-500 to-cyan-300"

                />

              </div>

            </div>

          )}


          {/* SUBMIT BUTTON */}

          <motion.button

            type="submit"

            whileTap={
              reduceMotion || uploading
                ? undefined
                : { scale: 0.98 }
            }

            disabled={

              loading ||

              uploading ||

              Boolean(loadError) ||

              medicineIds.length === 0 ||

              !file

            }

            className="mh-rx-submit w-full rounded-xl py-4 text-teal-950 font-bold flex items-center justify-center gap-3"

          >

            {uploading ? (

              <>

                <FiRefreshCw className="motion-safe:animate-spin" />

                Uploading...

              </>

            ) : (

              <>

                <FiUploadCloud size={21} />

                Submit Prescription

              </>

            )}

          </motion.button>


          {/* UPLOAD RESULTS */}

          {uploadResults.length > 0 && (

            <div

              aria-live="polite"

              className="border-t border-teal-700/40 pt-6 space-y-3"

            >

              <h3 className="font-semibold text-lg">

                Upload Results

              </h3>


              {uploadResults.map((result) => (

                <div

                  key={result.id}

                  className={`p-4 rounded-xl border flex gap-3 items-start text-sm ${

                    result.kind === "success"

                      ? "text-green-300 bg-green-500/10 border-green-500/20"

                      : result.kind === "error"

                        ? "text-red-300 bg-red-500/10 border-red-500/20"

                        : "text-yellow-300 bg-yellow-500/10 border-yellow-500/20"

                  }`}

                >

                  {result.kind === "success" ? (

                    <FiCheckCircle className="shrink-0 mt-1" />

                  ) : (

                    <FiAlertCircle className="shrink-0 mt-1" />

                  )}


                  <p>

                    <strong>{result.name}:</strong>

                    {" "}

                    {result.message}

                  </p>

                </div>

              ))}

            </div>

          )}

        </motion.form>


        {/* MY PRESCRIPTIONS SECTION */}

        <motion.section

          initial={
            reduceMotion
              ? false
              : { opacity: 0, y: 20 }
          }

          animate={{ opacity: 1, y: 0 }}

          transition={{
            duration: reduceMotion ? 0 : 0.5,
            delay: reduceMotion ? 0 : 0.2,
          }}

          className="mh-rx-card p-5 md:p-8"

        >


          <div className="flex flex-wrap justify-between items-center gap-4 mb-6">

            <h2 className="text-2xl font-bold flex items-center gap-3">

              <FiFileText className="text-teal-300" />

              My Prescriptions

            </h2>


            <button

              onClick={fetchData}

              disabled={loading || uploading}

              className="flex items-center gap-2 text-teal-300 border border-teal-700/50 px-4 py-2.5 rounded-xl hover:bg-teal-900 disabled:opacity-50"

            >

              <FiRefreshCw

                className={
                  loading
                    ? "motion-safe:animate-spin"
                    : ""
                }

              />

              Refresh

            </button>

          </div>


          {/* PRESCRIPTION STATUS FILTER */}

          {!loadError && prescriptions.length > 0 && (

            <div className="flex flex-wrap gap-2 mb-6">

              {["All", "Pending", "Approved", "Rejected"].map(

                (status) => (

                  <button

                    key={status}

                    onClick={() => setStatusFilter(status)}

                    aria-pressed={statusFilter === status}

                    className={`px-4 py-2 rounded-xl text-sm font-medium transition ${

                      statusFilter === status

                        ? "bg-teal-400 text-teal-950"

                        : "bg-teal-950/60 text-teal-200 border border-teal-800/40 hover:bg-teal-900"

                    }`}

                  >

                    {status}

                  </button>

                )

              )}

            </div>

          )}


          {/* LOADING STATE */}

          {loading ? (

            <div className="text-center py-12" role="status">

              <FiRefreshCw

                size={30}

                className="mx-auto text-teal-300 motion-safe:animate-spin"

              />


              <p className="text-teal-200 mt-4">

                Loading prescriptions...

              </p>

            </div>

          ) : loadError ? (

            <p role="alert" className="text-red-300">

              {loadError}

            </p>

          ) : prescriptions.length === 0 ? (

            <div className="text-center py-12">

              <div className="w-20 h-20 mx-auto rounded-2xl bg-teal-500/10 flex items-center justify-center text-teal-300">

                <FiFileText size={38} />

              </div>


              <h3 className="font-bold text-xl mt-5">

                No Prescriptions Yet

              </h3>


              <p className="text-teal-200 mt-2">

                Uploaded prescriptions will appear here.

              </p>

            </div>

          ) : filteredPrescriptions.length === 0 ? (

            <div className="text-center py-10 text-teal-200">

              No prescriptions with this status.

            </div>

          ) : (

            <div className="space-y-5">

              <AnimatePresence>

                {filteredPrescriptions.map((item, index) => (

                  <PrescriptionCard

                    key={item.id}

                    item={item}

                    index={index}

                  />

                ))}

              </AnimatePresence>

            </div>

          )}

        </motion.section>


        {/* FOOTER */}

        <footer className="text-center py-5 text-sm text-teal-300/70">

          MediHub · Healthcare & Pharmacy Management

          <p className="text-xs mt-2">

            Development demo

          </p>

        </footer>

      </main>

    </div>

  );

}

export default PrescriptionUpload;