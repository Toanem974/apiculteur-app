import { Navigate } from 'react-router';

// Public sign-up is disabled: this instance is private.
export default function Register() {
  return <Navigate to=\"/login\" replace />;
}

// This page renders its own head tags; drop the site-wide defaults.
export const meta = () => [];
