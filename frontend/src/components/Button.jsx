function Button({
  text,
  onClick,
  type = "button",
  loading = false,
  disabled = false,
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={loading || disabled}
      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {loading ? "Please wait..." : text}
    </button>
  );
}

export default Button;