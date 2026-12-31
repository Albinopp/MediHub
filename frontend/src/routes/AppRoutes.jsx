import { BrowserRouter, Routes, Route } from "react-router-dom";

import Login from "../pages/Login";
import Register from "../pages/Register";
import Dashboard from "../pages/Dashboard";
import AddMedicine from "../pages/AddMedicine";
import EditMedicine from "../pages/EditMedicine";
import UserDashboard from "../pages/UserDashboard";
import Cart from "../pages/Cart";
import Checkout from "../pages/Checkout";
import OrderHistory from "../pages/OrderHistory";
import TrackOrder from "../pages/TrackOrder";
import PrescriptionUpload from "../pages/PrescriptionUpload";
import AdminPrescriptions from "../pages/AdminPrescriptions";
import AdminOrders from "../pages/AdminOrders";

function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/add-medicine" element={<AddMedicine />} />
        <Route path="/edit-medicine/:id" element={<EditMedicine />} />
        <Route path="/user-dashboard" element={<UserDashboard />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/order-history" element={<OrderHistory />} />
        <Route path="/track-order/:id" element={<TrackOrder />} />
        <Route path="/upload-prescription" element={<PrescriptionUpload />} />
        <Route path="/admin-prescriptions" element={<AdminPrescriptions />} />
        <Route path="/admin-orders" element={<AdminOrders />} />
      </Routes>
    </BrowserRouter>
  );
}

export default AppRoutes;