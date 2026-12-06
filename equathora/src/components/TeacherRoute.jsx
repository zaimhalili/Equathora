import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import LoadingSpinner from "./LoadingSpinner";

const TeacherRoute = ({ children }) => {
    const { loading: authLoading, isAuth } = useAuth();

    if (authLoading) return <LoadingSpinner />;
    if (!isAuth) return <Navigate to="/login" replace />;

    return children;
};

export default TeacherRoute;
