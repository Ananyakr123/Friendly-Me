
import { Routes, Route, Navigate } from "react-router-dom";
import Auth from "./pages/auth";
import Questionnaire from "./pages/questionnaire";
import Dashboard from "./pages/dashboard";
import Profile from "./pages/profile";
import Recipes from "./pages/Recipes";


export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Auth mode="login" />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/recipes" element={<Recipes />} />
     
      <Route path="/signup" element={<Auth mode="signup" />} />
      <Route path="/questionnaire" element={<Questionnaire />} />
      <Route path="/dashboard" element={<Dashboard />} />
    </Routes>
  );
}
