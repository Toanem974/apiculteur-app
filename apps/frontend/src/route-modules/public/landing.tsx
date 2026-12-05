import { Navigate } from 'react-router';

// No public showcase: send visitors to the login page.
export default function Landing() {
  return <Navigate to=\"/login\" replace />;
}

// This page renders its own head tags; drop the site-wide defaults.
export const meta = () => [];
