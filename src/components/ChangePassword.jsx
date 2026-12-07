import React, { useState } from "react";
import { Formik, Field, Form, ErrorMessage } from "formik";
import * as Yup from "yup";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  FiArrowLeft,
  FiCheckCircle,
  FiEye,
  FiEyeOff,
  FiLock,
  FiShield,
} from "react-icons/fi";
import api from "../../services/AxiosInstance";
import { CHANGE_PASSWORD } from "../../services/Admin/adminEndPoints";
import { logout } from "../store/authSlice";

const validationSchema = Yup.object().shape({
  oldPassword: Yup.string().required("Current password is required"),
  newPassword: Yup.string()
    .min(6, "New password must be at least 6 characters")
    .notOneOf([Yup.ref("oldPassword")], "New password must be different from current password")
    .required("New password is required"),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref("newPassword"), null], "Passwords do not match")
    .required("Please confirm your new password"),
});

const getPasswordStrength = (password = "") => {
  if (!password) return { label: "", score: 0, barClass: "bg-slate-200", textClass: "text-slate-400" };
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { label: "Weak", score: 1, barClass: "bg-rose-500", textClass: "text-rose-600" };
  if (score === 2) return { label: "Fair", score: 2, barClass: "bg-amber-500", textClass: "text-amber-600" };
  if (score === 3) return { label: "Good", score: 3, barClass: "bg-emerald-500", textClass: "text-emerald-600" };
  return { label: "Strong", score: 4, barClass: "bg-brand-600", textClass: "text-brand-700" };
};

const ChangePassword = () => {
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);

  const handleSubmit = async (values, { setSubmitting, resetForm }) => {
    try {
      const response = await api.post(CHANGE_PASSWORD, {
        oldPassword: values.oldPassword,
        newPassword: values.newPassword,
        confirmPassword: values.confirmPassword,
      });

      toast.success(
        response.data?.message
          ? `${response.data.message}. Please sign in again.`
          : "Password changed successfully. Please sign in again."
      );
      resetForm();
      dispatch(logout());
      navigate("/login", { replace: true });
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to change password";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-5 md:p-8 bg-slate-50 min-h-screen animate-fade-in">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-brand-700 transition-colors mb-2 cursor-pointer"
            >
              <FiArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
              Account Security & Password
            </h1>
            <p className="text-slate-500 text-sm font-medium mt-1">
              Update your GauKrishna admin password to keep store operations secure.
            </p>
          </div>

          <div className="inline-flex items-center gap-2.5 bg-white border border-slate-200/80 rounded-xl px-4 py-2.5 shadow-sm">
            <div className="w-9 h-9 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center font-bold text-sm">
              {(user?.name || "A").charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800 leading-tight">{user?.name || "Admin"}</p>
              <p className="text-[11px] text-slate-500">{user?.email || "Administrator"}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-card border border-slate-100 p-6 md:p-8">
            <div className="flex items-center gap-3 pb-5 mb-6 border-b border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">
                <FiLock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-800">Change Admin Password</h2>
                <p className="text-xs text-slate-500">You will be signed out after updating your password.</p>
              </div>
            </div>

            <Formik
              initialValues={{ oldPassword: "", newPassword: "", confirmPassword: "" }}
              validationSchema={validationSchema}
              onSubmit={handleSubmit}
            >
              {({ isSubmitting, values }) => {
                const strength = getPasswordStrength(values.newPassword);
                return (
                  <Form className="space-y-5">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                        Current Password
                      </label>
                      <div className="relative">
                        <Field
                          type={showOld ? "text" : "password"}
                          name="oldPassword"
                          autoComplete="current-password"
                          placeholder="Enter your current password"
                          className="w-full px-4 py-3 pr-11 text-sm font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                        />
                        <button
                          type="button"
                          onClick={() => setShowOld((prev) => !prev)}
                          aria-label={showOld ? "Hide current password" : "Show current password"}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          {showOld ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
                        </button>
                      </div>
                      <ErrorMessage name="oldPassword" component="p" className="text-rose-600 text-xs font-semibold mt-1.5" />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                          New Password
                        </label>
                        {values.newPassword && (
                          <span className={`text-[11px] font-bold ${strength.textClass}`}>
                            Strength: {strength.label}
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <Field
                          type={showNew ? "text" : "password"}
                          name="newPassword"
                          autoComplete="new-password"
                          placeholder="Minimum 6 characters"
                          className="w-full px-4 py-3 pr-11 text-sm font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNew((prev) => !prev)}
                          aria-label={showNew ? "Hide new password" : "Show new password"}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          {showNew ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
                        </button>
                      </div>
                      {values.newPassword && (
                        <div className="grid grid-cols-4 gap-1.5 mt-2">
                          {[1, 2, 3, 4].map((step) => (
                            <div
                              key={step}
                              className={`h-1.5 rounded-full transition-colors ${
                                strength.score >= step ? strength.barClass : "bg-slate-200"
                              }`}
                            />
                          ))}
                        </div>
                      )}
                      <ErrorMessage name="newPassword" component="p" className="text-rose-600 text-xs font-semibold mt-1.5" />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                        Confirm New Password
                      </label>
                      <div className="relative">
                        <Field
                          type={showConfirm ? "text" : "password"}
                          name="confirmPassword"
                          autoComplete="new-password"
                          placeholder="Re-enter your new password"
                          className="w-full px-4 py-3 pr-11 text-sm font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirm((prev) => !prev)}
                          aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          {showConfirm ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
                        </button>
                      </div>
                      <ErrorMessage name="confirmPassword" component="p" className="text-rose-600 text-xs font-semibold mt-1.5" />
                    </div>

                    <div className="pt-2 flex flex-col sm:flex-row gap-3">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white text-sm font-bold shadow-sm transition-all cursor-pointer"
                      >
                        <FiLock className="w-4 h-4" />
                        {isSubmitting ? "Updating Password..." : "Update Password"}
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate("/")}
                        className="inline-flex items-center justify-center px-5 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-sm font-semibold transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </Form>
                );
              }}
            </Formik>
          </div>

          <div className="bg-white rounded-2xl shadow-card border border-slate-100 p-6 h-fit space-y-4">
            <div className="flex items-center gap-2.5 text-brand-700">
              <FiShield className="w-5 h-5" />
              <h3 className="text-sm font-bold text-slate-800">Password Best Practices</h3>
            </div>
            <ul className="space-y-3 text-xs text-slate-600 font-medium">
              <li className="flex items-start gap-2">
                <FiCheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                Use at least 8–12 characters for stronger protection.
              </li>
              <li className="flex items-start gap-2">
                <FiCheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                Combine uppercase, lowercase, numbers, and symbols.
              </li>
              <li className="flex items-start gap-2">
                <FiCheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                Avoid reusing passwords from email or payment dashboards.
              </li>
              <li className="flex items-start gap-2">
                <FiCheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                After changing your password, sign back in with the new credentials.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChangePassword;
