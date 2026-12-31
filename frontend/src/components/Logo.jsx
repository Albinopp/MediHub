import { FaHospital } from "react-icons/fa";

function Logo() {
  return (
    <div className="flex flex-col items-center mb-8">
      <div className="bg-blue-600 p-4 rounded-full shadow-lg">
        <FaHospital className="text-white text-3xl" />
      </div>

      <h1 className="text-3xl font-bold text-blue-600 mt-4">
        MediHub
      </h1>

      <p className="text-gray-500">
        Smart Healthcare Management
      </p>
    </div>
  );
}

export default Logo;