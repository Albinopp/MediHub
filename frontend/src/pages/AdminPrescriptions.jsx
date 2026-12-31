import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { motion, useReducedMotion } from "framer-motion";

import {
  FiArrowLeft,
  FiRefreshCw,
  FiSearch,
  FiFileText,
  FiCheckCircle,
  FiXCircle,
  FiClock,
  FiDownload,
  FiEye,
  FiShield,
  FiUser,
  FiCalendar,
  FiAlertTriangle,
} from "react-icons/fi";

import api from "../services/api";

// ==========================================
// STYLES
// ==========================================

const cardStyle =
  "rounded-2xl border border-teal-800/60 bg-[#0b3639] shadow-lg";

const inputStyle =
  "w-full rounded-xl border border-teal-800 bg-[#08282d] p-3 text-teal-50 placeholder:text-teal-200/40 outline-none focus:border-teal-400 transition-colors disabled:opacity-50";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-teal-400 px-5 py-3 font-semibold text-[#042c30] hover:bg-teal-300 transition-colors disabled:opacity-40 disabled:cursor-not-allowed";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-teal-700 bg-teal-900/30 px-5 py-3 font-medium text-teal-100 hover:bg-teal-800/50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed";

const emptyReview = {
  status: "Approved",
  approved_quantity: "",
  valid_until: "",
  admin_remarks: "",
};

// ==========================================
// HELPERS
// ==========================================

function localDate() {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getErrorMessage(error, fallback) {
  const data = error.response?.data;
  const details = data?.details;

  if (details && typeof details === "object") {
    const errors = Object.entries(details).map(
      ([field, messages]) =>
        `${field.replaceAll("_", " ")}: ${
          Array.isArray(messages)
            ? messages.join(", ")
            : String(messages)
        }`
    );

    if (errors.length) return errors.join("; ");
  }

  return typeof data?.error === "string"
    ? data.error
    : typeof data?.detail === "string"
    ? data.detail
    : fallback;
}

function statusColor(status) {
  if (status === "Approved") {
    return "bg-emerald-500/10 text-emerald-300 border-emerald-500/20";
  }

  if (status === "Rejected") {
    return "bg-red-500/10 text-red-300 border-red-500/20";
  }

  return "bg-amber-500/10 text-amber-300 border-amber-500/20";
}

async function fileExtension(blob) {
  const bytes = new Uint8Array(
    await blob.slice(0, 8).arrayBuffer()
  );

  if (
    String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-"
  ) {
    return "pdf";
  }

  if (
    bytes[0] === 137 &&
    bytes[1] === 80 &&
    bytes[2] === 78 &&
    bytes[3] === 71
  ) {
    return "png";
  }

  if (
    bytes[0] === 255 &&
    bytes[1] === 216 &&
    bytes[2] === 255
  ) {
    return "jpg";
  }

  return null;
}

// ==========================================
// OCR ENGINE
// Reading aid only, not automatic approval
// ==========================================

const MAX_SCAN_PAGES = 3;
const MAX_SCAN_PIXELS = 12_000_000;
const MAX_DOCUMENT_SIZE = 5 * 1024 * 1024;

function localOcrPath(folder) {
  return new URL(
    `${import.meta.env.BASE_URL}ocr/${folder}`,
    window.location.origin + "/"
  ).href;
}

function checkCancelled(signal) {
  if (signal.aborted) {
    throw new DOMException("Scan cancelled", "AbortError");
  }
}

function scanCanvas(width, height) {
  const canvas = document.createElement("canvas");

  canvas.width = Math.max(1, Math.floor(width));
  canvas.height = Math.max(1, Math.floor(height));

  return canvas;
}

async function readPrescription(
  blob,
  extension,
  signal,
  onProgress
) {
  let worker = null;
  let loadingTask = null;

  const stop = () => {
    if (worker) {
      const current = worker;
      worker = null;
      void current.terminate().catch(() => {});
    }

    if (loadingTask) {
      const task = loadingTask;
      loadingTask = null;
      void task.destroy().catch(() => {});
    }
  };

  signal.addEventListener("abort", stop, { once: true });

  const recognize = async (canvas, label) => {
    checkCancelled(signal);

    if (!worker) {
      onProgress("Loading English OCR engine...");

      const [
        { createWorker },
        { default: workerPath },
      ] = await Promise.all([
        import("tesseract.js"),
        import("tesseract.js/dist/worker.min.js?url"),
      ]);

      checkCancelled(signal);

      const created = await createWorker("eng", 1, {
        workerPath: new URL(
          workerPath,
          window.location.href
        ).href,

        corePath: localOcrPath("core"),
        langPath: localOcrPath("lang"),
        workerBlobURL: false,

        logger: (message) => {
          if (
            !signal.aborted &&
            message.status === "recognizing text"
          ) {
            onProgress(
              `${label}: ${Math.round(
                (message.progress || 0) * 100
              )}%`
            );
          }
        },
      });

      if (signal.aborted) {
        await created.terminate();
        checkCancelled(signal);
      }

      worker = created;
    }

    onProgress(`${label}: recognizing text...`);

    const result = await worker.recognize(canvas);

    checkCancelled(signal);

    return String(result.data.text || "").trim();
  };

  try {
    checkCancelled(signal);

    // PDF SCANNING

    if (extension === "pdf") {
      onProgress("Opening PDF...");

      const [pdfjs, workerModule] = await Promise.all([
        import("pdfjs-dist"),
        import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
      ]);

      checkCancelled(signal);

      pdfjs.GlobalWorkerOptions.workerSrc =
        workerModule.default;

      const data = new Uint8Array(await blob.arrayBuffer());

      checkCancelled(signal);

      loadingTask = pdfjs.getDocument({
        data,
        isEvalSupported: false,
        enableXfa: false,
        maxImageSize: MAX_SCAN_PIXELS,
        useWasm: false,
      });

      const pdf = await loadingTask.promise;

      const pageCount = Math.min(
        pdf.numPages,
        MAX_SCAN_PAGES
      );

      const sections = [];

      for (let i = 1; i <= pageCount; i += 1) {
        checkCancelled(signal);

        onProgress(
          `Reading PDF page ${i} of ${pageCount}...`
        );

        const page = await pdf.getPage(i);
        const content = await page.getTextContent();

        const layer = content.items
          .filter((item) => typeof item.str === "string")
          .map(
            (item) =>
              item.str + (item.hasEOL ? "\n" : " ")
          )
          .join("")
          .trim();

        let text = layer;
        let method = "PDF text layer";

        if (layer.replace(/\s/g, "").length < 30) {
          const base = page.getViewport({ scale: 1 });

          const scale = Math.min(
            2.5,
            Math.sqrt(
              MAX_SCAN_PIXELS /
                Math.max(1, base.width * base.height)
            )
          );

          const viewport = page.getViewport({ scale });

          const canvas = scanCanvas(
            viewport.width,
            viewport.height
          );

          try {
            const context = canvas.getContext("2d");

            if (!context) {
              throw new Error("Unable to render PDF.");
            }

            await page.render({
              canvas,
              canvasContext: context,
              viewport,
            }).promise;

            checkCancelled(signal);

            text = await recognize(
              canvas,
              `Page ${i} of ${pageCount}`
            );

            if (!text) text = layer;

            method = "Image OCR / text fallback";
          } finally {
            canvas.width = 0;
            canvas.height = 0;
          }
        }

        sections.push(
          `--- Page ${i} (${method}) ---\n${
            text || "[No readable text on this page]"
          }`
        );

        page.cleanup();
      }

      return {
        text: sections.join("\n\n"),

        note:
          `Read ${pageCount} of ${pdf.numPages} page(s). ` +
          "Pages with a text layer use that layer. Embedded image text may be missed." +
          (pdf.numPages > MAX_SCAN_PAGES
            ? " Open the original PDF to inspect the remaining pages."
            : ""),
      };
    }

    // IMAGE SCANNING

    onProgress("Opening image...");

    const imageBlob = new Blob([blob], {
      type:
        extension === "png"
          ? "image/png"
          : "image/jpeg",
    });

    const bitmap = await createImageBitmap(imageBlob);

    let canvas;

    try {
      checkCancelled(signal);

      const scale = Math.min(
        1,
        Math.sqrt(
          MAX_SCAN_PIXELS /
            Math.max(1, bitmap.width * bitmap.height)
        )
      );

      canvas = scanCanvas(
        bitmap.width * scale,
        bitmap.height * scale
      );

      const context = canvas.getContext("2d");

      if (!context) {
        throw new Error("Unable to render the image.");
      }

      context.fillStyle = "#ffffff";

      context.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
      );

      context.drawImage(
        bitmap,
        0,
        0,
        canvas.width,
        canvas.height
      );

      const text = await recognize(canvas, "Image");

      return {
        text: text || "[No readable text found]",

        note:
          "English image OCR. Handwriting, unclear images and other languages may not be read correctly.",
      };
    } finally {
      bitmap.close();

      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
    }
  } finally {
    signal.removeEventListener("abort", stop);

    if (worker) {
      await worker.terminate().catch(() => {});
      worker = null;
    }

    if (loadingTask) {
      await loadingTask.destroy().catch(() => {});
      loadingTask = null;
    }
  }
}

// ==========================================
// MEDICINE NAME COMPARISON
// ==========================================

function normalizeMedicineText(value) {
  return String(value ?? "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function checkMedicineMention(
  medicineName,
  extractedText
) {
  const name = normalizeMedicineText(medicineName);

  const readableText = String(extractedText ?? "")
    .split(/\r?\n/)
    .filter(
      (line) =>
        !/^--- Page \d+ \(.+\) ---$/.test(line.trim())
    )
    .filter(
      (line) =>
        !/^\[No readable text (on this page|found)\]$/i.test(
          line.trim()
        )
    )
    .join("\n");

  const text = normalizeMedicineText(readableText);

  if (
    !/[\p{L}\p{N}]/u.test(name) ||
    !/[\p{L}\p{N}]/u.test(text)
  ) {
    return "unavailable";
  }

  const escapedName = name.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );

  const pattern = new RegExp(
    `(?:^|[^\\p{L}\\p{N}])${escapedName}(?=$|[^\\p{L}\\p{N}])`,
    "u"
  );

  return pattern.test(text) ? "found" : "not-found";
}

function MedicineNameCheck({ medicineName, text }) {
  const status = checkMedicineMention(medicineName, text);

  const found = status === "found";
  const unavailable = status === "unavailable";

  return (
    <div className="rounded-xl border border-teal-800 bg-[#08282d] p-5">
      <h4 className="font-semibold text-teal-100">
        Medicine Name Comparison
      </h4>

      <p className="mt-2 text-sm text-teal-200/70">
        Selected medicine:{" "}
        <strong className="text-white">
          {medicineName || "Unavailable"}
        </strong>
      </p>

      <div
        role="status"
        className={`mt-4 rounded-xl border p-4 text-sm ${
          found
            ? "bg-sky-500/10 border-sky-500/30 text-sky-200"
            : "bg-amber-500/10 border-amber-500/30 text-amber-200"
        }`}
      >
        <p className="font-semibold flex items-center gap-2">
          {found ? <FiSearch /> : <FiAlertTriangle />}

          {found
            ? "Medicine name found in extracted text"
            : unavailable
            ? "Unable to compare medicine name"
            : "Medicine name not found in extracted text"}
        </p>

        <p className="mt-2 leading-relaxed">
          {found
            ? "The selected catalog name appears in the scan. This alone does not establish that it was prescribed."
            : unavailable
            ? "The medicine name or readable document text is unavailable. Inspect the original document."
            : "The exact catalog name was not detected. OCR errors, alternate names or unscanned content may explain this."}
        </p>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-teal-200/70">
        Text comparison only. It does not validate the
        document, identity, formulation, strength,
        quantity, dates or clinical authorization.
        Review the original document manually. No decision
        is changed by this check.
      </p>
    </div>
  );
}

// ==========================================
// PRESCRIPTION SCANNER COMPONENT
// ==========================================

function PrescriptionScanner({ item }) {
  const reduceMotion = useReducedMotion();

  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const activeScan = useRef(null);

  useEffect(() => {
    return () => activeScan.current?.abort();
  }, []);

  const startScan = async () => {
    if (activeScan.current) return;

    const controller = new AbortController();

    activeScan.current = controller;

    const { signal } = controller;

    setBusy(true);
    setProgress("Downloading private document...");
    setResult(null);
    setError("");

    try {
      const response = await api.get(
        `prescriptions/${item.id}/file/`,
        {
          responseType: "blob",
          signal,
        }
      );

      checkCancelled(signal);

      const blob = response.data;

      if (
        !(blob instanceof Blob) ||
        !blob.size ||
        blob.size > MAX_DOCUMENT_SIZE
      ) {
        throw new Error(
          "Choose a non-empty document of at most 5 MB."
        );
      }

      const extension = await fileExtension(blob);

      if (!extension) {
        throw new Error("Unsupported file format.");
      }

      const scanned = await readPrescription(
        blob,
        extension,
        signal,
        (message) => {
          if (!signal.aborted) setProgress(message);
        }
      );

      if (!signal.aborted) {
        setResult(scanned);
      }
    } catch (scanError) {
      if (!signal.aborted) {
        setError(
          scanError.name === "PasswordException"
            ? "Password-protected PDFs are not supported. Open the original document manually."
            : "Could not scan the document. Check the local OCR files, staff login and document format. You can still download and review it manually."
        );
      }
    } finally {
      if (activeScan.current === controller) {
        activeScan.current = null;

        if (!signal.aborted) {
          setBusy(false);
          setProgress("");
        }
      }
    }
  };

  const cancel = () => {
    activeScan.current?.abort();
    activeScan.current = null;

    setBusy(false);
    setProgress("");
    setResult(null);
    setError("");
  };

  return (
    <section className="mt-6 rounded-2xl border border-teal-800 bg-[#092b30] p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="rounded-xl bg-teal-400/10 p-3 text-2xl text-teal-300">
            <FiEye />
          </div>

          <div>
            <h3 className="font-bold text-teal-50">
              Prescription Text Scanner
            </h3>

            <p className="mt-1 text-xs text-teal-200/60">
              English OCR · Up to {MAX_SCAN_PAGES} PDF pages
              · Manual review required
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={startScan}
            disabled={busy}
            className={primaryButton}
          >
            <FiEye />

            {busy
              ? "Scanning..."
              : result
              ? "Scan Again"
              : "Scan Prescription"}
          </button>

          {busy && (
            <button
              type="button"
              onClick={cancel}
              className={secondaryButton}
            >
              Cancel Scan
            </button>
          )}

          {result && (
            <button
              type="button"
              onClick={() => setResult(null)}
              className={secondaryButton}
            >
              Clear Text
            </button>
          )}
        </div>
      </div>

      {busy && (
        <div className="mt-5">
          <p
            role="status"
            className="mb-3 text-sm text-teal-300"
          >
            {progress}
          </p>

          <div className="h-2 overflow-hidden rounded-full bg-teal-950">
            <motion.div
              className="h-full w-1/3 rounded-full bg-teal-400"
              animate={
                reduceMotion
                  ? { x: 0 }
                  : { x: ["-100%", "300%"] }
              }
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : {
                      duration: 1.5,
                      repeat: Infinity,
                      ease: "linear",
                    }
              }
            />
          </div>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300"
        >
          {error}
        </p>
      )}

      {result && (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-5 space-y-4"
        >
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
            OCR output is not a valid prescription or an
            authorization. Compare it with the original
            document before recording any decision.
          </div>

          <p className="text-sm text-teal-200/70">
            {result.note}
          </p>

          <MedicineNameCheck
            medicineName={item.medicine_name}
            text={result.text}
          />

          <label className="block font-medium text-teal-100">
            Extracted Text

            <textarea
              value={result.text}
              readOnly
              spellCheck={false}
              rows={10}
              className={`${inputStyle} mt-3 font-mono text-sm`}
            />
          </label>
        </motion.div>
      )}
    </section>
  );
}

// ==========================================
// ADMIN PRESCRIPTIONS PAGE
// ==========================================

function AdminPrescriptions() {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const isAdmin =
    localStorage.getItem("is_admin") === "true";

  const username = localStorage.getItem("username");

  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [filter, setFilter] = useState("Pending");
  const [search, setSearch] = useState("");

  const [reviewId, setReviewId] = useState(null);
  const [review, setReview] = useState(emptyReview);

  const [downloadedIds, setDownloadedIds] = useState([]);
  const [confirmed, setConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);

  const [downloadingId, setDownloadingId] = useState(null);
  const [reviewError, setReviewError] = useState("");

  // ==========================================
  // FETCH PRESCRIPTIONS
  // ==========================================

  const fetchPrescriptions = useCallback(async () => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setLoadError("");

      const response = await api.get("prescriptions/");

      const records =
        response.data.results ?? response.data;

      if (!Array.isArray(records)) {
        throw new Error("Invalid prescription list");
      }

      setPrescriptions(records);
    } catch (error) {
      setLoadError(
        getErrorMessage(
          error,
          "Unable to load prescriptions."
        )
      );
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    fetchPrescriptions();
  }, [fetchPrescriptions]);

  // ==========================================
  // DOWNLOAD PRIVATE DOCUMENT
  // ==========================================

  const downloadDocument = async (item) => {
    try {
      setDownloadingId(item.id);

      const response = await api.get(
        `prescriptions/${item.id}/file/`,
        {
          responseType: "blob",
        }
      );

      const blob = response.data;

      const extension = await fileExtension(blob);

      if (!extension) {
        toast.error(
          "The document is not a supported PDF or image."
        );

        return;
      }

      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;
      link.download = `prescription-${item.id}.${extension}`;

      document.body.appendChild(link);

      link.click();
      link.remove();

      setTimeout(() => URL.revokeObjectURL(url), 1000);

      setDownloadedIds((previous) =>
        previous.includes(item.id)
          ? previous
          : [...previous, item.id]
      );

      toast.success(
        "Document ready to open from your downloads."
      );
    } catch {
      toast.error(
        "Unable to download the prescription. Check your staff login."
      );
    } finally {
      setDownloadingId(null);
    }
  };

  // ==========================================
  // REVIEW CONTROLS
  // ==========================================

  const openReview = (item) => {
    setReviewId(item.id);
    setReview({ ...emptyReview });
    setConfirmed(false);
    setReviewError("");
  };

  const closeReview = () => {
    setReviewId(null);
    setReviewError("");
    setConfirmed(false);
  };

  // ==========================================
  // SUBMIT REVIEW
  // ==========================================

  const submitReview = async (e, item) => {
    e.preventDefault();

    setReviewError("");

    if (saving) return;

    if (item.status !== "Pending") {
      setReviewError(
        "This prescription has already been reviewed."
      );
      return;
    }

    const payload = {
      status: review.status,
      admin_remarks: review.admin_remarks.trim(),
    };

    if (review.status === "Approved") {
      const quantity = Number(review.approved_quantity);

      if (
        !Number.isSafeInteger(quantity) ||
        quantity < 1 ||
        quantity > 2147483647
      ) {
        setReviewError(
          "Enter a valid positive whole-number quantity."
        );

        return;
      }

      if (
        !review.valid_until ||
        review.valid_until < localDate()
      ) {
        setReviewError(
          "Choose a valid expiry date today or later."
        );

        return;
      }

      if (
        !downloadedIds.includes(item.id) ||
        !confirmed
      ) {
        setReviewError(
          "Download and review the document before approval."
        );

        return;
      }

      payload.approved_quantity = quantity;
      payload.valid_until = review.valid_until;
    } else if (!payload.admin_remarks) {
      setReviewError("Enter the reason for rejection.");
      return;
    }

    try {
      setSaving(true);

      const response = await api.patch(
        `prescriptions/${item.id}/review/`,
        payload
      );

      setPrescriptions((previous) =>
        previous.map((record) =>
          record.id === item.id
            ? response.data
            : record
        )
      );

      toast.success(
        `Prescription ${review.status.toLowerCase()} successfully.`
      );

      closeReview();

      setFilter("All");

      await fetchPrescriptions();
    } catch (error) {
      setReviewError(
        getErrorMessage(
          error,
          "Review could not be confirmed. Refresh to check the latest status."
        )
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // ADMIN ACCESS CHECK
  // ==========================================

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#052b30] flex items-center justify-center p-6 text-white">
        <motion.div
          initial={
            reduceMotion
              ? false
              : { opacity: 0, scale: 0.95 }
          }
          animate={{ opacity: 1, scale: 1 }}
          className={`${cardStyle} max-w-md p-10 text-center`}
        >
          <FiShield className="mx-auto mb-5 text-5xl text-teal-400" />

          <h1 className="text-2xl font-bold">
            Staff Access Required
          </h1>

          <p className="mt-4 text-teal-200/70">
            Sign in using an authorized staff account to
            review prescriptions.
          </p>

          <button
            onClick={() =>
              navigate(
                username ? "/user-dashboard" : "/login"
              )
            }
            className={`${primaryButton} mt-6`}
          >
            <FiArrowLeft />
            Go Back
          </button>
        </motion.div>
      </div>
    );
  }

  // ==========================================
  // SEARCH AND FILTER
  // ==========================================

  const filtered = prescriptions.filter((item) => {
    const matchesStatus =
      filter === "All" || item.status === filter;

    const query = search.trim().toLowerCase();

    return (
      matchesStatus &&
      (
        String(item.medicine_name || "")
          .toLowerCase()
          .includes(query) ||
        String(item.username || "")
          .toLowerCase()
          .includes(query) ||
        String(item.id).includes(query)
      )
    );
  });

  const statistics = [
    {
      status: "Pending",
      icon: FiClock,
      color: "text-amber-300 bg-amber-500/10",
    },
    {
      status: "Approved",
      icon: FiCheckCircle,
      color: "text-emerald-300 bg-emerald-500/10",
    },
    {
      status: "Rejected",
      icon: FiXCircle,
      color: "text-red-300 bg-red-500/10",
    },
  ];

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
      {/* Animated background */}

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

      <div className="relative mx-auto max-w-7xl px-5 py-8 md:px-10">

        {/* PAGE HEADER */}

        <motion.header
          initial={
            reduceMotion
              ? false
              : { opacity: 0, y: -15 }
          }
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 flex flex-wrap items-center justify-between gap-5"
        >
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-teal-400 p-4 text-3xl text-[#043036] shadow-lg shadow-teal-500/20">
              <FiFileText />
            </div>

            <div>
              <h1 className="text-2xl font-bold md:text-3xl">
                Prescription Management
              </h1>

              <p className="mt-2 text-sm text-teal-200/70">
                Review and manage customer prescriptions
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

        {/* DEMO NOTICE */}

        <div className="mb-7 flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-200">
          <FiShield className="mt-0.5 shrink-0 text-xl" />

          <p>
            Development demo — review fictional test
            submissions only. Never use this page to
            authorize real medication dispensing.
          </p>
        </div>

        {/* STATISTICS */}

        <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-3">
          {statistics.map((stat, index) => {
            const Icon = stat.icon;

            const count = prescriptions.filter(
              (item) => item.status === stat.status
            ).length;

            return (
              <motion.button
                key={stat.status}
                type="button"
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, y: 20 }
                }
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: reduceMotion ? 0 : index * 0.1,
                }}
                whileHover={
                  reduceMotion ? {} : { y: -4 }
                }
                disabled={saving}
                aria-pressed={filter === stat.status}
                onClick={() => {
                  setFilter(stat.status);
                  closeReview();
                }}
                className={`${cardStyle} p-6 text-left transition-colors ${
                  filter === stat.status
                    ? "ring-1 ring-teal-400"
                    : ""
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="font-medium text-teal-200/80">
                    {stat.status} Prescriptions
                  </p>

                  <div className={`rounded-xl p-3 ${stat.color}`}>
                    <Icon size={24} />
                  </div>
                </div>

                <p className="mt-5 text-4xl font-bold text-white">
                  {loading ? "..." : loadError ? "—" : count}
                </p>
              </motion.button>
            );
          })}
        </div>

        {/* SEARCH AND FILTER */}

        <motion.div
          initial={
            reduceMotion
              ? false
              : { opacity: 0, y: 10 }
          }
          animate={{ opacity: 1, y: 0 }}
          className={`${cardStyle} mb-8 flex flex-wrap items-center gap-4 p-5`}
        >
          <div className="relative min-w-48 flex-1">
            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-teal-400" />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer, medicine or ID..."
              aria-label="Search prescriptions"
              className={`${inputStyle} pl-11`}
            />
          </div>

          <select
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              closeReview();
            }}
            disabled={saving}
            aria-label="Filter by status"
            className={`${inputStyle} sm:w-48`}
            style={{ colorScheme: "dark" }}
          >
            <option>All</option>
            <option>Pending</option>
            <option>Approved</option>
            <option>Rejected</option>
          </select>

          <button
            onClick={fetchPrescriptions}
            disabled={loading || saving}
            className={primaryButton}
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
        </motion.div>

        {/* PRESCRIPTION LIST HEADER */}

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">
            Submitted Prescriptions
          </h2>

          {!loading && !loadError && (
            <p className="text-sm text-teal-200/70">
              Showing {filtered.length} of{" "}
              {prescriptions.length} prescriptions
            </p>
          )}
        </div>

        {/* LOADING */}

        {loading ? (
          <div className={`${cardStyle} p-12 text-center`}>
            <div className="mx-auto mb-5 h-10 w-10 rounded-full border-4 border-teal-800 border-t-teal-400 motion-safe:animate-spin" />

            <p className="text-teal-200">
              Loading prescriptions...
            </p>
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-red-300"
          >
            {loadError}
          </div>
        ) : filtered.length === 0 ? (
          <div className={`${cardStyle} p-12 text-center`}>
            <FiFileText className="mx-auto mb-5 text-5xl text-teal-500/60" />

            <h3 className="text-xl font-semibold">
              No Prescriptions Found
            </h3>

            <p className="mt-2 text-teal-200/60">
              No prescriptions match your current filters.
            </p>

            <button
              onClick={() => {
                setFilter("All");
                setSearch("");
              }}
              disabled={saving}
              className={`${secondaryButton} mt-5`}
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="space-y-5">

            {/* PRESCRIPTION CARDS */}

            {filtered.map((item, index) => (
              <motion.article
                key={item.id}
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, y: 20 }
                }
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: reduceMotion
                    ? 0
                    : Math.min(index * 0.06, 0.4),
                }}
                className={`${cardStyle} p-5 md:p-7`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">

                  <div className="flex items-start gap-4">
                    <div className="rounded-2xl bg-teal-400/10 p-4 text-3xl text-teal-300">
                      <FiFileText />
                    </div>

                    <div>
                      <p className="text-xs text-teal-200/60">
                        Prescription #{item.id}
                      </p>

                      <h2 className="mt-1 text-2xl font-bold text-teal-300">
                        {item.medicine_name}
                      </h2>

                      <p className="mt-3 flex items-center gap-2 text-sm text-teal-100">
                        <FiUser className="text-teal-400" />

                        Customer: {item.username}
                      </p>

                      <p className="mt-2 flex items-center gap-2 text-sm text-teal-200/60">
                        <FiCalendar />

                        {new Date(
                          item.uploaded_at
                        ).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`rounded-full border px-4 py-2 text-sm font-semibold ${statusColor(
                      item.status
                    )}`}
                  >
                    {item.status}
                  </span>
                </div>

                {/* APPROVED INFORMATION */}

                {item.status === "Approved" && (
                  <div className="mt-6 grid gap-4 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-5 sm:grid-cols-2">
                    <div>
                      <p className="text-sm text-emerald-200/70">
                        Authorized Units
                      </p>

                      <p className="mt-2 text-xl font-bold text-emerald-300">
                        {item.approved_quantity}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-emerald-200/70">
                        Valid Until
                      </p>

                      <p className="mt-2 font-bold text-emerald-300">
                        {item.valid_until}
                      </p>
                    </div>
                  </div>
                )}

                {item.admin_remarks && (
                  <div className="mt-5 rounded-xl bg-[#08282d] p-4">
                    <p className="text-xs text-teal-200/60">
                      Admin Remarks
                    </p>

                    <p className="mt-2 whitespace-pre-wrap break-words">
                      {item.admin_remarks}
                    </p>
                  </div>
                )}

                {/* ACTION BUTTONS */}

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => downloadDocument(item)}
                    disabled={downloadingId !== null || saving}
                    className={secondaryButton}
                  >
                    <FiDownload />

                    {downloadingId === item.id
                      ? "Downloading..."
                      : "Download Prescription"}
                  </button>

                  {downloadedIds.includes(item.id) && (
                    <span className="flex items-center gap-2 text-sm text-teal-300">
                      <FiCheckCircle />
                      Download requested
                    </span>
                  )}

                  {item.status === "Pending" &&
                    item.username !== username &&
                    reviewId !== item.id && (
                      <button
                        onClick={() => openReview(item)}
                        disabled={saving}
                        className={primaryButton}
                      >
                        <FiEye />
                        Review Prescription
                      </button>
                    )}

                  {item.status === "Pending" &&
                    item.username === username && (
                      <p className="text-sm text-amber-300">
                        Another staff account must review
                        your own submission.
                      </p>
                    )}
                </div>

                {/* OCR SCANNER */}

                {item.status === "Pending" &&
                  item.username !== username && (
                    <PrescriptionScanner item={item} />
                  )}

                {/* REVIEW FORM */}

                {reviewId === item.id &&
                  item.status === "Pending" &&
                  item.username !== username && (
                    <motion.form
                      initial={
                        reduceMotion
                          ? false
                          : { opacity: 0, y: 15 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      onSubmit={(event) =>
                        submitReview(event, item)
                      }
                      className="mt-6 space-y-5 rounded-2xl border border-teal-700/60 bg-[#08282d] p-5 md:p-6"
                    >
                      <h3 className="flex items-center gap-3 text-xl font-bold">
                        <FiShield className="text-teal-400" />

                        Record Review Decision
                      </h3>

                      <label className="block text-sm font-medium">
                        Review Decision

                        <select
                          value={review.status}
                          disabled={saving}
                          onChange={(e) => {
                            setReview((previous) => ({
                              ...previous,
                              status: e.target.value,
                            }));

                            setConfirmed(false);
                          }}
                          className={`${inputStyle} mt-2`}
                          style={{ colorScheme: "dark" }}
                        >
                          <option value="Approved">
                            Approve
                          </option>

                          <option value="Rejected">
                            Reject
                          </option>
                        </select>
                      </label>

                      {/* APPROVAL FIELDS */}

                      {review.status === "Approved" && (
                        <>
                          <div className="grid gap-5 md:grid-cols-2">
                            <label className="block text-sm font-medium">
                              Approved Quantity (Units)

                              <input
                                type="number"
                                min="1"
                                step="1"
                                max="2147483647"
                                value={review.approved_quantity}
                                disabled={saving}
                                required
                                placeholder="Enter quantity"
                                onChange={(e) =>
                                  setReview((previous) => ({
                                    ...previous,
                                    approved_quantity:
                                      e.target.value,
                                  }))
                                }
                                className={`${inputStyle} mt-2`}
                              />
                            </label>

                            <label className="block text-sm font-medium">
                              Valid Until

                              <input
                                type="date"
                                min={localDate()}
                                value={review.valid_until}
                                disabled={saving}
                                required
                                onChange={(e) =>
                                  setReview((previous) => ({
                                    ...previous,
                                    valid_until: e.target.value,
                                  }))
                                }
                                className={`${inputStyle} mt-2`}
                                style={{ colorScheme: "dark" }}
                              />
                            </label>
                          </div>

                          {!downloadedIds.includes(item.id) && (
                            <div className="flex items-center gap-2 rounded-xl bg-amber-500/10 p-4 text-sm text-amber-300">
                              <FiAlertTriangle className="shrink-0" />

                              Download and inspect the original
                              document before approving.
                            </div>
                          )}

                          <label className="flex items-start gap-3 rounded-xl border border-teal-800 bg-teal-900/20 p-4">
                            <input
                              type="checkbox"
                              checked={confirmed}
                              disabled={
                                saving ||
                                !downloadedIds.includes(item.id)
                              }
                              onChange={(e) =>
                                setConfirmed(e.target.checked)
                              }
                              className="mt-1 h-5 w-5 shrink-0 accent-teal-400"
                            />

                            <span className="text-sm leading-relaxed text-teal-100">
                              I inspected this test document,
                              checked the medicine and authorized
                              quantity, and checked that the same
                              authorization has not already
                              been approved.
                            </span>
                          </label>
                        </>
                      )}

                      {/* REMARKS */}

                      <label className="block text-sm font-medium">
                        {review.status === "Rejected"
                          ? "Rejection Reason (Required)"
                          : "Admin Remarks (Optional)"}

                        <textarea
                          value={review.admin_remarks}
                          maxLength={2000}
                          disabled={saving}
                          required={review.status === "Rejected"}
                          onChange={(e) =>
                            setReview((previous) => ({
                              ...previous,
                              admin_remarks: e.target.value,
                            }))
                          }
                          rows={4}
                          placeholder="Enter your remarks..."
                          className={`${inputStyle} mt-2`}
                        />
                      </label>

                      {reviewError && (
                        <p
                          role="alert"
                          className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300"
                        >
                          {reviewError}
                        </p>
                      )}

                      {/* SUBMIT BUTTONS */}

                      <div className="flex flex-wrap gap-3">
                        <button
                          type="submit"
                          disabled={
                            saving ||
                            (
                              review.status === "Approved" &&
                              !confirmed
                            )
                          }
                          className={`inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                            review.status === "Approved"
                              ? "bg-emerald-400 text-emerald-950 hover:bg-emerald-300"
                              : "bg-red-500 text-white hover:bg-red-400"
                          }`}
                        >
                          {review.status === "Approved"
                            ? <FiCheckCircle />
                            : <FiXCircle />}

                          {saving
                            ? "Saving..."
                            : review.status === "Approved"
                            ? "Approve Prescription"
                            : "Reject Prescription"}
                        </button>

                        <button
                          type="button"
                          onClick={closeReview}
                          disabled={saving}
                          className={secondaryButton}
                        >
                          Cancel
                        </button>
                      </div>
                    </motion.form>
                  )}
              </motion.article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminPrescriptions;