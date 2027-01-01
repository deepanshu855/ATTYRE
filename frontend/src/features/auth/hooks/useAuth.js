import { useCallback } from "react";
import { register, login, getMe, logout } from "../services/auth.api.js";
import { useDispatch } from "react-redux";
import { setUser, setLoading, setError } from "../auth.slice.js";
import { toast } from "react-toastify";
import { notifyRequestError } from "../../shared/notifyRequestError";

export const useAuth = () => {
  const dispatch = useDispatch();

  const handleRegister = async ({
    email,
    fullname,
    contact,
    password,
    isSeller = false,
  }) => {
    try {
      dispatch(setLoading(true));
      const response = await register({
        email,
        fullname,
        contact,
        password,
        isSeller,
      });
      dispatch(setUser(response.user));
      toast.success("Welcome to ATTYRE. Your account is ready.");
      return response.user;
    } catch (error) {
      dispatch(setError(error.message));
      throw error;
    } finally {
      dispatch(setLoading(false));
    }
  };

  const handleLogin = async ({ email, password }) => {
    try {
      dispatch(setLoading(true));
      const response = await login({ email, password });
      dispatch(setUser(response.user));
      toast.success("Welcome back to ATTYRE.");
      return response.user;
    } catch (error) {
      dispatch(setError(error.message));
      throw error;
    } finally {
      dispatch(setLoading(false));
    }
  };

  const handleGetMe = useCallback(async () => {
    dispatch(setError(null));
    try {
      dispatch(setLoading(true));
      const response = await getMe();
      dispatch(setUser(response.user));
    } catch (error) {
      dispatch(setError([401, 403].includes(error.response?.status) ? null : "session-unavailable"));
    } finally {
      dispatch(setLoading(false));
    }
  }, [dispatch]);

  const handleLogout = async () => {
    try {
      const data = await logout();
      dispatch(setUser(null));
      toast.success("You're signed out.");
      return data;
    } catch (error) {
      notifyRequestError(error, "We couldn't sign you out. Please try again.");
    }
  };

  return {
    handleRegister,
    handleLogin,
    handleGetMe,
    handleLogout
  };
};
