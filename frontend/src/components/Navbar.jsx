import { useNavigate } from "react-router-dom";
import { FaUserCircle, FaSignOutAlt } from "react-icons/fa";

function Navbar() {
  const navigate = useNavigate();

  const handleLogout = () => {
    navigate("/login");
  };

  return (
    <nav className="bg-blue-600 text-white shadow-md">
      <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">

        <h1 className="text-2xl font-bold">
          MediHub
        </h1>

        <div className="flex items-center gap-6">

          <FaUserCircle className="text-3xl cursor-pointer" />

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 bg-white text-blue-600 px-4 py-2 rounded-lg hover:bg-gray-100 transition"
          >
            <FaSignOutAlt />
            Logout
          </button>

        </div>

      </div>
    </nav>
  );
}

export default Navbar;